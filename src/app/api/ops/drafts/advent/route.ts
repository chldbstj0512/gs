import type { NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase";
import { DOORS, type Door } from "@/lib/advent-doors";

/**
 * 운영용 목업: 노엘 26 어드벤트 캘린더 (확정 아님).
 * 사진은 비공개 버킷(drafts)의 시안용 사진이라 gateausalon.com에서는 막혀요.
 * GET /api/ops/drafts/advent?today=12  (오늘로 가정할 12월 날짜, 기본 12)
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });
  const today = Math.min(Math.max(Number(req.nextUrl.searchParams.get("today") ?? 12), 7), 24);

  const db = adminClient();
  const signed = await db.storage.from("drafts").createSignedUrls(DOORS.map((d) => d.photo), 3600);
  const url = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));

  const label = (d: Door) =>
    d.state === "soldout" ? (d.note.includes("내년") ? "내년 알림 받기" : "갸또살롱 자리 신청") : d.state === "soon" ? "오픈 알림 받기" : "예약 신청";

  const doors = DOORS.map((d) => {
    const opened = d.day <= today;
    const isToday = d.day === today;
    const data = esc(JSON.stringify({ ...d, img: url.get(d.photo) ?? "", cta: label(d) }));
    if (!opened)
      return `<button class="door shut" disabled aria-label="12월 ${d.day}일, 아직 열리지 않음"><span class="num">${d.day}</span><span class="ribbon"></span></button>`;
    return `<button class="door open${isToday ? " today" : ""}" data-d="${data}">
      <img src="${esc(url.get(d.photo) ?? "")}" alt="">
      <span class="num">${d.day}</span>
      ${isToday ? '<span class="tag">오늘</span>' : d.state === "soldout" ? '<span class="tag dim">마감</span>' : ""}
      <span class="cap">${esc(d.shop)}</span></button>`;
  }).join("");

  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>노엘 26 어드벤트 캘린더 · 목업</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Noto+Serif+KR:wght@400;600&family=Pretendard:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--cream:#f5eee3;--paper:#fbf7f0;--ink:#2a1d17;--muted:#8a7565;--wine:#6e1b26;--wine2:#8f2a35;--gold:#b8955a;--pine:#24382e}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--cream);color:var(--ink);font-family:Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif;
  background-image:radial-gradient(rgba(110,27,38,.05) 1px,transparent 1px);background-size:14px 14px}
.wrap{max-width:440px;margin:0 auto;padding:0 18px 120px}
.draft{background:var(--ink);color:#e9dccb;font-size:11px;text-align:center;padding:6px 10px;letter-spacing:.02em}
header{padding:34px 0 18px;text-align:center}
.eyebrow{font-family:"Cormorant Garamond",serif;font-style:italic;color:var(--gold);font-size:17px;letter-spacing:.06em}
h1{font-family:"Cormorant Garamond",serif;font-weight:600;font-size:50px;line-height:.95;margin:6px 0 4px;color:var(--wine)}
h1 small{display:block;font-family:"Noto Serif KR",serif;font-size:15px;font-weight:600;color:var(--ink);letter-spacing:.08em;margin-top:10px}
.lede{font-family:"Noto Serif KR",serif;font-size:13.5px;line-height:1.75;color:var(--muted);margin:14px auto 0;max-width:330px}
.rule{display:flex;align-items:center;gap:10px;color:var(--gold);margin:22px 0 16px;font-family:"Cormorant Garamond",serif;font-size:15px}
.rule:before,.rule:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--gold),transparent)}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.door{position:relative;aspect-ratio:3/4;border:0;padding:0;border-radius:10px;overflow:hidden;cursor:pointer;font:inherit;background:var(--paper)}
.door img{width:100%;height:100%;object-fit:cover;display:block;filter:saturate(.92)}
.door.open:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(30,12,10,.72))}
.door .num{position:absolute;top:7px;left:9px;z-index:2;font-family:"Cormorant Garamond",serif;font-weight:600;font-size:24px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.35)}
.door .cap{position:absolute;left:9px;right:8px;bottom:8px;z-index:2;color:#fff;font-size:11.5px;font-weight:600;text-align:left;line-height:1.3}
.door .tag{position:absolute;top:9px;right:8px;z-index:2;background:var(--wine);color:#fff;font-size:10px;font-weight:600;padding:3px 7px;border-radius:99px}
.door .tag.dim{background:rgba(42,29,23,.75)}
.door.today{outline:2px solid var(--gold);outline-offset:2px;box-shadow:0 8px 22px rgba(110,27,38,.25)}
.door.shut{background:linear-gradient(160deg,var(--wine2),var(--wine));cursor:default;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.door.shut:nth-child(3n+2){background:linear-gradient(160deg,#2f4a3c,var(--pine))}
.door.shut:nth-child(4n+3){background:linear-gradient(160deg,#f3e9da,#e6d6bf)}
.door.shut:nth-child(4n+3) .num{color:var(--wine);text-shadow:none}
.door.shut .num{top:50%;left:50%;transform:translate(-50%,-50%);font-size:34px}
.door.shut .ribbon{position:absolute;inset:0;background:linear-gradient(90deg,transparent 46%,rgba(184,149,90,.55) 46%,rgba(184,149,90,.55) 54%,transparent 54%)}
.party{margin:26px 0 0;border-radius:14px;background:var(--ink);color:#f1e6d6;padding:20px 18px;position:relative;overflow:hidden}
.party .k{font-family:"Cormorant Garamond",serif;font-style:italic;color:var(--gold);font-size:15px}
.party h2{font-family:"Noto Serif KR",serif;font-size:18px;margin:4px 0 8px;line-height:1.45}
.party p{font-size:12.5px;line-height:1.7;margin:0;color:#cbbba8}
.party .btn{margin-top:14px;display:inline-block;background:var(--gold);color:var(--ink);font-weight:600;font-size:13px;padding:10px 14px;border-radius:99px;border:0}
.how{margin:22px 0 0;font-size:12.5px;color:var(--muted);line-height:1.8}
.how b{color:var(--ink);font-weight:600}
.sheet{position:fixed;inset:0;background:rgba(30,18,14,.5);display:none;align-items:flex-end;justify-content:center;z-index:9}
.sheet.on{display:flex}
.card{width:100%;max-width:440px;background:var(--paper);border-radius:20px 20px 0 0;overflow:hidden;animation:up .28s ease}
@keyframes up{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}
.card img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
.card .body{padding:18px 20px 26px}
.card .d{font-family:"Cormorant Garamond",serif;color:var(--gold);font-size:16px;font-style:italic}
.card h3{font-family:"Noto Serif KR",serif;font-size:21px;margin:2px 0 2px}
.card .meta{font-size:12.5px;color:var(--muted)}
.card .cake{margin:14px 0 4px;font-family:"Noto Serif KR",serif;font-size:15px;font-weight:600}
.card .note{font-size:13px;color:var(--ink);opacity:.8}
.card .row{display:flex;gap:8px;margin-top:18px}
.card .cta{flex:1;border:0;border-radius:12px;padding:14px;font-weight:600;font-size:14px;background:var(--wine);color:#fff}
.card .ghost{border:1px solid #d8c8b4;background:transparent;border-radius:12px;padding:14px 16px;font-size:14px;color:var(--ink)}
.card .fine{font-size:11px;color:var(--muted);margin-top:12px;line-height:1.6}
</style></head><body>
<div class="draft">목업 · 확정 아님 · 사진은 사장님 허락 전 시안용 (오늘을 12월 ${today}일로 가정)</div>
<div class="wrap">
<header>
  <div class="eyebrow">Gâteau Salon presents</div>
  <h1>Noël 26<small>파티시에의 크리스마스, 하루 한 곳</small></h1>
  <p class="lede">12월 7일부터 24일 전날까지, 매일 한 칸씩 열려요. 갸또살롱이 고른 파티시에와 그의 노엘 케이크를 만나 보세요.</p>
</header>
<div class="rule">Décembre</div>
<div class="grid">${doors}</div>
<section class="party">
  <div class="k">After Noël · 12.27</div>
  <h2>예약하면, 애프터 노엘 살롱에<br>초대받을 수 있어요</h2>
  <p>셀렉션 파티시에와 함께하는 12인의 작은 살롱. 갸또살롱으로 예약하거나 회원가입·인스타 팔로우를 하면 초대권 응모에 참여돼요.</p>
  <button class="btn">카카오로 가입하고 응모하기</button>
</section>
<p class="how"><b>어떻게 고르나요?</b> 오너 파티시에가 직접 만들고, 자기 시그니처가 있고, 재료와 기술이 단단하며, 1년 내내 꾸준한 곳. 노엘 26 셀렉션은 갸또살롱 살롱 가이드가 골랐어요.</p>
</div>
<div class="sheet" id="sheet"><div class="card" id="card"></div></div>
<script>
const sheet=document.getElementById('sheet'),card=document.getElementById('card');
const e=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
document.querySelectorAll('.door.open').forEach(b=>b.addEventListener('click',()=>{
  const d=JSON.parse(b.dataset.d);
  card.innerHTML='<img src="'+e(d.img)+'" alt=""><div class="body"><div class="d">Décembre '+d.day+'</div><h3>'+e(d.shop)+'</h3><div class="meta">'+e(d.area)+'</div><div class="cake">'+e(d.cake)+(d.price?' · '+e(d.price):'')+'</div><div class="note">'+e(d.note)+'</div><div class="row"><button class="cta">'+e(d.cta)+'</button><button class="ghost" onclick="sheet.classList.remove(\\'on\\')">닫기</button></div><div class="fine">결제는 매장에서 직접 해요. 갸또살롱으로 예약하면 애프터 노엘 살롱 응모에 자동으로 참여돼요.</div></div>';
  sheet.classList.add('on');
}));
sheet.addEventListener('click',ev=>{if(ev.target===sheet)sheet.classList.remove('on')});
</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
