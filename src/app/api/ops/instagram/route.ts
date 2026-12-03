import type { NextRequest } from "next/server";

/**
 * 운영용: 파티세리 인스타 공개 게시물 읽기 (Business Discovery).
 * gateausalon.com 도메인에서는 막고, Vercel 로그인 보호가 걸린 배포 주소에서만 열려요.
 * GET /api/ops/instagram?u=<인스타 아이디>&limit=30
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);

type Attempt = { host: string; ok: boolean; status?: number; error?: unknown };

async function getJson(url: string) {
  const res = await fetch(url, { cache: "no-store" });
  const body = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, body };
}

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return Response.json({ error: "INSTAGRAM_ACCESS_TOKEN is not set" }, { status: 500 });

  if (req.nextUrl.searchParams.get("perms")) {
    const r = await getJson(`https://graph.facebook.com/me/permissions?access_token=${encodeURIComponent(token)}`);
    return Response.json(r.body);
  }

  const username = (req.nextUrl.searchParams.get("u") ?? "").replace(/^@/, "").trim();
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 30) || 30, 50);
  const t = encodeURIComponent(token);

  // 1) 내 인스타 계정 ID 찾기. 토큰 종류마다 다른 곳에 있어서 차례로 시도해요.
  const attempts: Attempt[] = [];
  let me: { id: string; username?: string; base: string } | null = null;
  const IG = "https://graph.instagram.com";
  const FB = "https://graph.facebook.com";
  const probes: { base: string; path: string; pick: (b: Record<string, unknown>) => { id?: string; username?: string } | null }[] = [
    { base: IG, path: "/me?fields=user_id,username", pick: (b) => ({ id: b.user_id as string, username: b.username as string }) },
    {
      // 토큰에 연결된 인스타 계정 ID는 debug_token의 instagram_basic 대상에 들어 있어요.
      base: FB,
      path: `/debug_token?input_token=${t}`,
      pick: (b) => {
        const scopes = ((b.data as { granular_scopes?: { scope: string; target_ids?: string[] }[] } | undefined)?.granular_scopes) ?? [];
        const id = scopes.find((g) => g.scope === "instagram_basic")?.target_ids?.[0];
        return id ? { id } : null;
      },
    },
    {
      base: FB,
      path: "/me/accounts?fields=instagram_business_account{id,username}",
      pick: (b) => {
        const rows = (b.data as { instagram_business_account?: { id: string; username: string } }[] | undefined) ?? [];
        const ig = rows.find((r) => r.instagram_business_account)?.instagram_business_account;
        return ig ? { id: ig.id, username: ig.username } : null;
      },
    },
    {
      base: FB,
      path: "/me/businesses?fields=id,instagram_accounts{id,username},owned_instagram_accounts{id,username}",
      pick: (b) => {
        type Acc = { data?: { id: string; username: string }[] };
        const biz = (b.data as { instagram_accounts?: Acc; owned_instagram_accounts?: Acc }[] | undefined) ?? [];
        const row = biz.flatMap((x) => [...(x.owned_instagram_accounts?.data ?? []), ...(x.instagram_accounts?.data ?? [])])[0];
        return row ? { id: row.id, username: row.username } : null;
      },
    },
  ];
  const igUserParam = req.nextUrl.searchParams.get("me") || process.env.INSTAGRAM_USER_ID;
  if (igUserParam) me = { id: igUserParam, base: FB };
  for (const p of me ? [] : probes) {
    const r = await getJson(`${p.base}${p.path}${p.path.includes("?") ? "&" : "?"}access_token=${t}`);
    const picked = r.ok && r.body ? p.pick(r.body) : null;
    attempts.push({ host: p.base + p.path.split("?")[0], ok: !!picked, status: r.status, error: r.ok ? (picked ? undefined : r.body) : r.body?.error?.message });
    if (picked?.id) {
      me = { id: String(picked.id), username: picked.username, base: p.base };
      break;
    }
  }
  if (!me) return Response.json({ error: "토큰으로 내 계정을 찾지 못했어요", attempts }, { status: 502 });
  if (!username) {
    // 내 계정 기본 정보가 읽히는지(토큰·instagram_basic 확인용)
    const r = await getJson(`${me.base}/${me.id}?fields=username,media_count&access_token=${t}`);
    return Response.json({ me, self: r.ok ? r.body : r.body?.error });
  }

  // 2) 다른 프로페셔널 계정 공개 정보·게시물
  const fields =
    `business_discovery.username(${username}){username,name,biography,website,followers_count,media_count,profile_picture_url,` +
    `media.limit(${limit}){id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_type,media_url}}}`;
  const bases = [me.base, me.base.includes("instagram") ? "https://graph.facebook.com" : "https://graph.instagram.com"];
  for (const base of bases) {
    const r = await getJson(`${base}/${me.id}?fields=${encodeURIComponent(fields)}&access_token=${t}`);
    attempts.push({ host: base, ok: r.ok, status: r.status, error: r.ok ? undefined : r.body?.error });
    if (r.ok && r.body?.business_discovery) {
      return Response.json({ me: { id: me.id, username: me.username }, via: base, account: r.body.business_discovery });
    }
  }
  return Response.json({ error: "게시물을 불러오지 못했어요", me: { id: me.id, username: me.username }, attempts }, { status: 502 });
}
