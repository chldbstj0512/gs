import type { NextRequest } from "next/server";

/**
 * 운영용: 여러 계정의 소개글 + 최근 게시물 캡션을 짧게 모아 보기.
 * GET /api/ops/instagram/digest?u=a,b,c&n=10&len=400  (최대 8개 계정)
 * gateausalon.com 도메인에서는 막혀요.
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const me = process.env.INSTAGRAM_USER_ID;
  if (!token || !me) return Response.json({ error: "토큰 또는 계정 ID가 없어요" }, { status: 500 });

  const sp = req.nextUrl.searchParams;
  const n = Math.min(Math.max(Number(sp.get("n") ?? 10), 1), 25);
  const len = Math.min(Math.max(Number(sp.get("len") ?? 400), 50), 2000);
  const names = (sp.get("u") ?? "")
    .split(",")
    .map((s) => s.trim().replace(/^@/, ""))
    .filter((s) => /^[A-Za-z0-9._]{1,30}$/.test(s))
    .slice(0, 8);

  const results = await Promise.all(
    names.map(async (u) => {
      const fields = `business_discovery.username(${u}){username,name,biography,website,followers_count,media.limit(${n}){caption,timestamp,permalink,media_type}}`;
      const res = await fetch(
        `https://graph.facebook.com/${me}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`,
        { cache: "no-store" },
      );
      const body = await res.json().catch(() => null);
      const bd = body?.business_discovery;
      if (!bd) return { u, ok: false, error: body?.error?.message };
      return {
        u,
        ok: true,
        name: bd.name,
        bio: bd.biography,
        website: bd.website,
        followers: bd.followers_count,
        posts: (bd.media?.data ?? []).map((m: { caption?: string; timestamp: string; permalink: string }) => ({
          d: m.timestamp?.slice(0, 10),
          url: m.permalink,
          c: String(m.caption ?? "").replace(/\s+/g, " ").slice(0, len),
        })),
      };
    }),
  );
  return Response.json(results);
}
