import type { NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase";

/**
 * 운영용: 매장 인스타에서 크리스마스 관련 게시물 사진을 모아 비공개 버킷(drafts)에 저장.
 * DM으로 보여 드릴 시안 제작에만 써요. 사이트·공개 게시에는 사장님 허락 후에만 써요.
 * GET /api/ops/instagram/collect?u=a,b,c&max=3   (최대 5개 계정, 계정당 최대 6장)
 * gateausalon.com 도메인에서는 막혀요.
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);
const XMAS = /크리스마스|노엘|부쉬|뷔슈|브쉬|산타|루돌프|홀리데이|눈사람|christmas|no[eë]l|b[uû]che|holiday|festive|santa/i;
const SINCE = "2026-10-15"; // 올해 시즌 게시물만
const CAKE = /케이크|부쉬|뷔슈|브쉬|타르트|cake|b[uû]che|g[âa]teau|entremet|슈톨렌|stollen/i;

type Media = {
  id: string;
  caption?: string;
  media_type: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
  timestamp: string;
  children?: { data: { media_type: string; media_url?: string; thumbnail_url?: string }[] };
};

function imageOf(m: Media): string | undefined {
  if (m.media_type === "IMAGE") return m.media_url;
  if (m.media_type === "VIDEO") return m.thumbnail_url;
  const first = m.children?.data?.find((c) => c.media_type === "IMAGE") ?? m.children?.data?.[0];
  return first?.media_type === "IMAGE" ? first.media_url : first?.thumbnail_url;
}

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const me = process.env.INSTAGRAM_USER_ID;
  if (!token || !me) return Response.json({ error: "토큰 또는 계정 ID가 없어요" }, { status: 500 });

  const sp = req.nextUrl.searchParams;
  const max = Math.min(Math.max(Number(sp.get("max") ?? 3), 1), 6);
  // any=1: 크리스마스 게시물이 없는 곳은 최근 디저트 사진으로 (케이크 우선)
  const anyPost = sp.get("any") === "1";
  const names = (sp.get("u") ?? "")
    .split(",")
    .map((s) => s.trim().replace(/^@/, ""))
    .filter((s) => /^[A-Za-z0-9._]{1,30}$/.test(s))
    .slice(0, 5);
  const db = adminClient();

  const results = [];
  for (const u of names) {
    const fields = `business_discovery.username(${u}){media.limit(25){id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_type,media_url,thumbnail_url}}}`;
    const res = await fetch(
      `https://graph.facebook.com/${me}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`,
      { cache: "no-store" },
    );
    const body = await res.json().catch(() => null);
    const media: Media[] = body?.business_discovery?.media?.data ?? [];
    if (!body?.business_discovery) {
      results.push({ u, ok: false, error: body?.error?.message });
      continue;
    }
    const picked = media
      .filter((m) => m.timestamp >= SINCE && (anyPost || XMAS.test(m.caption ?? "")) && imageOf(m))
      // 케이크 이야기가 있는 게시물을 먼저 (호텔은 다이닝·객실 홍보가 섞여 있어서)
      .sort((a, b) => Number(CAKE.test(b.caption ?? "")) - Number(CAKE.test(a.caption ?? "")))
      .slice(0, max);
    const saved = [];
    for (const m of picked) {
      try {
        const img = await fetch(imageOf(m)!, { cache: "no-store" });
        if (!img.ok) continue;
        const type = img.headers.get("content-type") ?? "image/jpeg";
        const path = `${u}/${m.id}.${type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg"}`;
        const up = await db.storage.from("drafts").upload(path, await img.arrayBuffer(), { contentType: type, upsert: true });
        if (up.error) continue;
        saved.push({ cake: CAKE.test(m.caption ?? ""), path, post: m.permalink, date: m.timestamp.slice(0, 10), caption: (m.caption ?? "").replace(/\s+/g, " ").slice(0, 50) });
      } catch {
        // 한 장 실패해도 나머지는 계속
      }
    }
    // 지난 시즌·오탐으로 예전에 저장된 사진은 지운다 (이번에 고른 것만 남김)
    const keep = new Set(saved.map((x) => x.path));
    const old = await db.storage.from("drafts").list(u);
    const stale = (old.data ?? []).map((f) => `${u}/${f.name}`).filter((p) => !keep.has(p));
    if (stale.length) await db.storage.from("drafts").remove(stale);
    results.push({ u, ok: true, matched: picked.length, saved, removed: stale.length });
  }
  return Response.json(results);
}
