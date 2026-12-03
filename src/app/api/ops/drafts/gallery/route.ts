import type { NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase";

/**
 * 운영용: 비공개 버킷(drafts)에 모은 시안 사진을 한 화면에서 보는 페이지.
 * GET /api/ops/drafts/gallery?s=handle:라벨,handle:라벨
 * 서명 URL은 1시간만 유효. gateausalon.com 도메인에서는 막혀요.
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });

  const items = (req.nextUrl.searchParams.get("s") ?? "")
    .split(",")
    .map((x) => {
      const [u, ...rest] = x.split(":");
      return { u: (u ?? "").trim(), label: rest.join(":").trim() };
    })
    .filter((x) => /^[A-Za-z0-9._]{1,30}$/.test(x.u))
    .slice(0, 40);

  const db = adminClient();
  const sections: string[] = [];
  for (const [i, it] of items.entries()) {
    const list = await db.storage.from("drafts").list(it.u);
    const paths = (list.data ?? []).map((f) => `${it.u}/${f.name}`);
    const signed = paths.length ? await db.storage.from("drafts").createSignedUrls(paths, 3600) : { data: [] };
    const imgs = (signed.data ?? [])
      .filter((s) => s.signedUrl)
      .map((s) => `<img loading="lazy" src="${esc(s.signedUrl!)}" alt="">`)
      .join("");
    sections.push(`<section><h2><span>${i + 1}</span>${esc(it.label || it.u)} <small>@${esc(it.u)}</small></h2>
      <div class="row">${imgs || '<p class="none">사진 없음</p>'}</div></section>`);
  }

  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>노엘 26 후보 사진 (비공개)</title>
<style>
body{margin:0;padding:24px 16px 64px;background:#f6f1ea;color:#2b211b;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}
header{max-width:1100px;margin:0 auto 20px}h1{font-size:22px;margin:0 0 6px}header p{margin:0;color:#7a6a5d;font-size:13px}
section{max-width:1100px;margin:0 auto 22px;background:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 1px 2px rgba(0,0,0,.05)}
h2{font-size:16px;margin:0 0 10px;display:flex;align-items:center;gap:8px}h2 span{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#7a1f2b;color:#fff;font-size:12px}
h2 small{color:#9a8a7d;font-weight:400;font-size:12px}
.row{display:flex;gap:8px;overflow-x:auto}.row img{height:260px;border-radius:10px;object-fit:cover;flex:none}
.none{color:#b0a296;font-size:13px;margin:6px 0}
</style></head><body><header><h1>노엘 26 후보 사진</h1>
<p>비공개 저장소의 시안·DM용 사진이에요. 사장님 허락 전에는 공개 게시에 쓰지 않아요. 링크는 1시간 뒤 만료돼요.</p></header>
${sections.join("\n")}</body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
