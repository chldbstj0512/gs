import type { NextRequest } from "next/server";

/**
 * 운영용: 인스타 아이디 후보 여러 개가 실제 프로페셔널 계정인지 한 번에 확인.
 * GET /api/ops/instagram/check?u=a,b,c  (최대 25개)
 * gateausalon.com 도메인에서는 막혀요.
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const me = process.env.INSTAGRAM_USER_ID;
  if (!token || !me) return Response.json({ error: "토큰 또는 계정 ID가 없어요" }, { status: 500 });

  const names = (req.nextUrl.searchParams.get("u") ?? "")
    .split(",")
    .map((s) => s.trim().replace(/^@/, ""))
    .filter((s) => /^[A-Za-z0-9._]{1,30}$/.test(s))
    .slice(0, 25);

  const results = await Promise.all(
    names.map(async (u) => {
      const fields = `business_discovery.username(${u}){username,name,biography,website,followers_count,media_count}`;
      const res = await fetch(
        `https://graph.facebook.com/${me}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`,
        { cache: "no-store" },
      );
      const body = await res.json().catch(() => null);
      const bd = body?.business_discovery;
      return bd
        ? { u, ok: true, name: bd.name, bio: String(bd.biography ?? "").slice(0, 160), website: bd.website, followers: bd.followers_count }
        : { u, ok: false, error: body?.error?.error_user_title ?? body?.error?.message };
    }),
  );
  return Response.json({ found: results.filter((r) => r.ok), missing: results.filter((r) => !r.ok).map((r) => r.u) });
}
