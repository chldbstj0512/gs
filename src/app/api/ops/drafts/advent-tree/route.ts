import type { NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase";
import { DOORS, type Door } from "@/lib/advent-doors";

/**
 * 운영용 목업 v2: 트리 모양 어드벤트 캘린더 (종이 뜯기 + 오너먼트 케이크). 확정 아님.
 * 사진은 비공개 버킷(drafts)의 시안용 사진이라 gateausalon.com에서는 막혀요.
 * GET /api/ops/drafts/advent-tree?today=12
 */
const PUBLIC_HOSTS = new Set(["gateausalon.com", "www.gateausalon.com"]);

// 위(별)에서 아래로. 크리스마스에 가까울수록 트리 꼭대기로 올라가요. 7·8일은 트리 아래 선물.
const ROWS = [[23], [21, 22], [18, 19, 20], [14, 15, 16, 17], [9, 10, 11, 12, 13]];
const GIFTS = [7, 8];

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0];
  if (PUBLIC_HOSTS.has(host)) return new Response("Not found", { status: 404 });
  const today = Math.min(Math.max(Number(req.nextUrl.searchParams.get("today") ?? 12), 7), 24);

  const db = adminClient();
  const signed = await db.storage.from("drafts").createSignedUrls(DOORS.map((d) => d.photo), 3600);
  const url = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));
  const byDay = new Map(DOORS.map((d) => [d.day, d]));

  const label = (d: Door) =>
    d.state === "soldout" ? (d.note.includes("내년") ? "내년 알림 받기" : "갸또살롱 자리 신청") : d.state === "soon" ? "오픈 알림 받기" : "예약 신청";

  const cell = (day: number, gift = false) => {
    const d = byDay.get(day)!;
    const img = url.get(d.photo) ?? "";
    const st = day < today ? "torn" : day === today ? "today" : "shut";
    const data = esc(JSON.stringify({ ...d, img, cta: label(d) }));
    const tone = ["c", "w", "g"][day % 3];
    return `<button class="cell ${st} ${gift ? "gift" : ""} t-${tone}" data-day="${day}" ${st === "shut" ? "" : `data-d="${data}"`} aria-label="12월 ${day}일">
      <span class="string"></span>
      <span class="orn"><span class="cap"></span><span class="ball" style="background-image:url('${esc(img)}')"></span></span>
      ${st === "torn" ? '<span class="stub"></span>' : `<span class="paper"><span class="half l"><b>${day}</b></span><span class="half r"><b>${day}</b></span>${gift ? '<span class="bow"></span>' : ""}</span>`}
      ${st === "today" ? '<span class="hint">뜯어보기</span>' : ""}
    </button>`;
  };

  const rows = ROWS.map((r) => `<div class="row">${r.map((d) => cell(d)).join("")}</div>`).join("");
  const gifts = `<div class="row base">${cell(GIFTS[0], true)}<span class="trunk"></span>${cell(GIFTS[1], true)}</div>`;

  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>노엘 26 트리 캘린더 · 목업</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Noto+Serif+KR:wght@400;600&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css" rel="stylesheet">
<style>
:root{--cream:#f5eee3;--paper:#fbf6ec;--ink:#2a1d17;--muted:#8a7565;--wine:#6e1b26;--wine2:#8f2a35;--gold:#b8955a;--gold2:#d9bd84;--pine:#1f3a2c;--pine2:#2c5240}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0}
body{background:var(--cream);color:var(--ink);font-family:Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif;overflow-x:hidden;
  background-image:radial-gradient(rgba(110,27,38,.05) 1px,transparent 1px);background-size:14px 14px}
.draft{background:var(--ink);color:#e9dccb;font-size:11px;text-align:center;padding:6px 10px}
.wrap{max-width:440px;margin:0 auto;padding:0 12px 110px}
header{padding:30px 6px 6px;text-align:center}
.eyebrow{font-family:"Cormorant Garamond",serif;font-style:italic;color:var(--gold);font-size:17px;letter-spacing:.06em}
h1{font-family:"Cormorant Garamond",serif;font-weight:600;font-size:50px;line-height:.95;margin:6px 0 4px;color:var(--wine)}
h1 small{display:block;font-family:"Noto Serif KR",serif;font-size:15px;font-weight:600;color:var(--ink);letter-spacing:.08em;margin-top:10px}
.lede{font-family:"Noto Serif KR",serif;font-size:13px;line-height:1.75;color:var(--muted);margin:12px auto 0;max-width:320px}

/* 트리 */
.tree{position:relative;margin:18px auto 0;padding:58px 0 8px}
.tree:before{content:"";position:absolute;left:50%;top:52px;transform:translateX(-50%);width:392px;max-width:100%;height:calc(100% - 128px);
  background:linear-gradient(180deg,var(--pine2),var(--pine));clip-path:polygon(50% 0,58% 15%,54% 15%,68% 36%,62% 36%,80% 60%,73% 60%,96% 100%,4% 100%,27% 60%,20% 60%,38% 36%,32% 36%,46% 15%,42% 15%);
  filter:drop-shadow(0 10px 18px rgba(31,58,44,.25))}
.star{position:absolute;left:50%;top:4px;transform:translateX(-50%);width:46px;height:46px;z-index:3;filter:drop-shadow(0 0 10px rgba(217,189,132,.8));animation:twinkle 2.6s ease-in-out infinite}
@keyframes twinkle{50%{filter:drop-shadow(0 0 2px rgba(217,189,132,.3));transform:translateX(-50%) scale(.94)}}
.lights{position:absolute;inset:52px 0 70px;pointer-events:none}
.lights i{position:absolute;width:5px;height:5px;border-radius:50%;background:#ffe7a6;box-shadow:0 0 8px 2px rgba(255,220,140,.7);animation:blink 2s infinite}
@keyframes blink{50%{opacity:.25}}
.row{position:relative;z-index:2;display:flex;justify-content:center;gap:7px;margin-bottom:9px}
.row.base{align-items:flex-end;gap:14px;margin-top:2px}
.trunk{width:40px;height:44px;background:linear-gradient(90deg,#5b3a28,#7a5038,#5b3a28);border-radius:3px}

/* 칸: 종이 태그 */
.cell{position:relative;width:64px;height:72px;border:0;padding:0;background:none;cursor:pointer;font:inherit;perspective:400px}
.cell .string{position:absolute;left:50%;top:-6px;width:1px;height:16px;background:var(--gold);opacity:.8}
.paper{position:absolute;inset:0;z-index:2}
.half{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:var(--paper);
  box-shadow:inset 0 0 0 1px rgba(184,149,90,.35);border-radius:6px;transition:transform .75s cubic-bezier(.3,.6,.4,1),opacity .75s}
.half b{font-family:"Cormorant Garamond",serif;font-weight:600;font-size:27px;color:var(--wine)}
/* 지그재그로 찢어지는 선: 왼쪽/오른쪽 반쪽이 같은 톱니를 나눠 가져요 */
.half.l{clip-path:polygon(0 0,52% 0,46% 12%,54% 24%,45% 36%,55% 48%,46% 60%,54% 72%,45% 84%,53% 100%,0 100%)}
.half.r{clip-path:polygon(52% 0,100% 0,100% 100%,53% 100%,45% 84%,54% 72%,46% 60%,55% 48%,45% 36%,54% 24%,46% 12%)}
.paper:before{content:"";position:absolute;inset:4px;border:1.5px dashed rgba(184,149,90,.55);border-radius:4px;z-index:3;pointer-events:none;transition:opacity .2s}
.t-w .half{background:linear-gradient(160deg,var(--wine2),var(--wine))}.t-w .half b{color:#f6e8d4}
.t-g .half{background:linear-gradient(160deg,#efe2c8,#dcc59d)}.t-g .half b{color:var(--pine)}
.gift .half{background:linear-gradient(160deg,var(--wine2),var(--wine))}.gift .half b{color:#f6e8d4}
.gift .paper:after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(90deg,transparent 44%,var(--gold2) 44%,var(--gold2) 56%,transparent 56%),linear-gradient(0deg,transparent 44%,var(--gold2) 44%,var(--gold2) 56%,transparent 56%);opacity:.75;border-radius:6px;pointer-events:none;transition:opacity .2s}
.bow{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:26px;height:12px;z-index:3;
  background:radial-gradient(ellipse at 25% 50%,var(--gold2) 45%,transparent 47%),radial-gradient(ellipse at 75% 50%,var(--gold2) 45%,transparent 47%)}
.cell.tearing .paper:before,.cell.tearing .paper:after,.cell.tearing .bow{opacity:0}
.cell.tearing .half.l{transform:translate(-26px,40px) rotate(-28deg);opacity:0}
.cell.tearing .half.r{transform:translate(24px,46px) rotate(24deg);opacity:0}

/* 오늘 칸 */
.cell.today .half{box-shadow:inset 0 0 0 1px rgba(184,149,90,.6),0 0 0 2px var(--gold),0 6px 18px rgba(110,27,38,.35)}
.cell.today .paper{animation:nudge 2.4s ease-in-out infinite}
@keyframes nudge{0%,80%,100%{transform:none}85%{transform:rotate(-4deg)}90%{transform:rotate(4deg)}95%{transform:rotate(-2deg)}}
.hint{position:absolute;left:50%;bottom:-17px;transform:translateX(-50%);white-space:nowrap;font-size:10px;font-weight:600;color:var(--wine);background:var(--cream);padding:1px 7px;border-radius:99px;z-index:4}
.cell.done .hint{display:none}
.cell.shake{animation:shake .4s}
@keyframes shake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}

/* 오너먼트 */
.orn{position:absolute;left:50%;top:4px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;transform-origin:50% -4px}
.cell.torn .orn,.cell.done .orn{animation:sway 3.6s ease-in-out infinite}
.cell.done .orn{animation:drop .9s cubic-bezier(.3,1.6,.5,1),sway 3.6s 1s ease-in-out infinite}
@keyframes sway{0%,100%{transform:translateX(-50%) rotate(-4deg)}50%{transform:translateX(-50%) rotate(4deg)}}
@keyframes drop{from{transform:translateX(-50%) translateY(-14px) scale(.6) rotate(-14deg)}}
.cap{width:14px;height:8px;border-radius:2px 2px 1px 1px;background:linear-gradient(90deg,#9c7a44,var(--gold2),#9c7a44);position:relative;z-index:2}
.cap:before{content:"";position:absolute;left:50%;top:-6px;transform:translateX(-50%);width:7px;height:7px;border:1.5px solid var(--gold2);border-radius:50%}
.ball{width:56px;height:56px;margin-top:-2px;border-radius:50%;background:#eee center/cover no-repeat;position:relative;
  box-shadow:0 0 0 2px rgba(217,189,132,.9),0 6px 12px rgba(20,10,8,.35),inset 0 -8px 14px rgba(0,0,0,.28)}
.ball:after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.75) 0 7%,rgba(255,255,255,.18) 18%,transparent 42%)}
.stub{position:absolute;left:4px;right:4px;top:-1px;height:9px;background:var(--paper);z-index:1;border-radius:3px 3px 0 0;
  clip-path:polygon(0 0,100% 0,100% 55%,90% 100%,80% 50%,70% 95%,60% 45%,50% 100%,40% 50%,30% 95%,20% 45%,10% 100%,0 55%)}
.cell.torn .string,.cell.done .string{top:-6px}

/* 바텀시트 */
.sheet{position:fixed;inset:0;background:rgba(30,18,14,.55);display:none;align-items:flex-end;justify-content:center;z-index:9}
.sheet.on{display:flex}
.card{width:100%;max-width:440px;background:var(--paper);border-radius:22px 22px 0 0;overflow:hidden;animation:up .3s ease;text-align:center}
@keyframes up{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}
.hero{position:relative;padding:30px 0 14px;background:radial-gradient(circle at 50% 60%,#fff8ec,var(--cream) 70%)}
.hero .line{position:absolute;left:50%;top:0;width:1px;height:34px;background:var(--gold)}
.hero .big{display:inline-flex;flex-direction:column;align-items:center;transform-origin:50% -30px;animation:sway2 4s ease-in-out infinite}
@keyframes sway2{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.hero .cap{width:34px;height:16px}.hero .cap:before{width:14px;height:14px;top:-12px}
.hero .ball{width:228px;height:228px;box-shadow:0 0 0 4px rgba(217,189,132,.95),0 18px 34px rgba(60,20,16,.3),inset 0 -22px 36px rgba(0,0,0,.25)}
.body{padding:8px 22px 26px}
.body .d{font-family:"Cormorant Garamond",serif;color:var(--gold);font-size:16px;font-style:italic}
.body h3{font-family:"Noto Serif KR",serif;font-size:21px;margin:2px 0}
.body .meta{font-size:12.5px;color:var(--muted)}
.body .cake{margin:12px 0 3px;font-family:"Noto Serif KR",serif;font-size:15px;font-weight:600}
.body .note{font-size:13px;opacity:.8}
.body .act{display:flex;gap:8px;margin-top:18px}
.body .cta{flex:1;border:0;border-radius:12px;padding:14px;font-weight:600;font-size:14px;background:var(--wine);color:#fff}
.body .ghost{border:1px solid #d8c8b4;background:transparent;border-radius:12px;padding:14px 16px;font-size:14px;color:var(--ink)}
.body .fine{font-size:11px;color:var(--muted);margin-top:12px;line-height:1.6}
.toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%) translateY(20px);opacity:0;background:var(--ink);color:#f1e6d6;font-size:13px;padding:10px 16px;border-radius:99px;transition:.25s;z-index:10}
.toast.on{opacity:1;transform:translateX(-50%)}

.party{margin:30px 0 0;border-radius:14px;background:var(--ink);color:#f1e6d6;padding:20px 18px}
.party .k{font-family:"Cormorant Garamond",serif;font-style:italic;color:var(--gold);font-size:15px}
.party h2{font-family:"Noto Serif KR",serif;font-size:18px;margin:4px 0 8px;line-height:1.45}
.party p{font-size:12.5px;line-height:1.7;margin:0;color:#cbbba8}
.party .btn{margin-top:14px;display:inline-block;background:var(--gold);color:var(--ink);font-weight:600;font-size:13px;padding:10px 14px;border-radius:99px;border:0}
.how{margin:22px 4px 0;font-size:12.5px;color:var(--muted);line-height:1.8}.how b{color:var(--ink)}
</style></head><body>
<div class="draft">목업 v2 · 확정 아님 · 사진은 사장님 허락 전 시안용 (오늘을 12월 ${today}일로 가정)</div>
<div class="wrap">
<header>
  <div class="eyebrow">Gâteau Salon presents</div>
  <h1>Noël 26<small>파티시에의 크리스마스, 하루 한 곳</small></h1>
  <p class="lede">매일 한 칸씩 뜯어 보세요. 트리 꼭대기 별에 닿으면 크리스마스예요.</p>
</header>
<div class="tree">
  <svg class="star" viewBox="0 0 24 24"><path fill="#d9bd84" stroke="#b8955a" stroke-width=".6" d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.8-6.2 3.8 1.6-7L2 9l7.1-.6z"/></svg>
  <div class="lights">${[[46, 6], [54, 14], [40, 22], [60, 30], [34, 40], [66, 47], [30, 58], [72, 64], [24, 76], [78, 80], [50, 52], [44, 70]]
    .map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${(i * 0.37) % 2}s"></i>`).join("")}</div>
  ${rows}
  ${gifts}
</div>
<section class="party">
  <div class="k">After Noël · 12.27</div>
  <h2>예약하면, 애프터 노엘 살롱에<br>초대받을 수 있어요</h2>
  <p>셀렉션 파티시에와 함께하는 작은 살롱. 갸또살롱으로 예약하거나 가입·팔로우하면 초대권 응모에 참여돼요. (일정·장소 확정 전)</p>
  <button class="btn">카카오로 가입하고 응모하기</button>
</section>
<p class="how"><b>어떻게 고르나요?</b> 오너 파티시에가 직접 만들고, 자기 시그니처가 있고, 재료와 기술이 단단하며, 1년 내내 꾸준한 곳. 노엘 26 셀렉션은 갸또살롱 살롱 가이드가 골랐어요.</p>
</div>
<div class="sheet" id="sheet"><div class="card" id="card"></div></div>
<div class="toast" id="toast"></div>
<script>
const today=${today},sheet=document.getElementById('sheet'),card=document.getElementById('card'),toast=document.getElementById('toast');
const e=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function show(d){
  card.innerHTML='<div class="hero"><span class="line"></span><span class="big"><span class="cap"></span><span class="ball" style="background-image:url(\\''+e(d.img)+'\\')"></span></span></div>'
   +'<div class="body"><div class="d">Décembre '+d.day+'</div><h3>'+e(d.shop)+'</h3><div class="meta">'+e(d.area)+'</div><div class="cake">'+e(d.cake)+(d.price?' · '+e(d.price):'')+'</div><div class="note">'+e(d.note)+'</div>'
   +'<div class="act"><button class="cta">'+e(d.cta)+'</button><button class="ghost" id="x">닫기</button></div><div class="fine">결제는 매장에서 직접 해요. 갸또살롱으로 예약하면 애프터 노엘 살롱 응모에 자동으로 참여돼요.</div></div>';
  sheet.classList.add('on');document.getElementById('x').onclick=()=>sheet.classList.remove('on');
}
let tt;function say(m){toast.textContent=m;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),1600)}
document.querySelectorAll('.cell').forEach(c=>c.addEventListener('click',()=>{
  if(c.classList.contains('shut')){c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');say('12월 '+c.dataset.day+'일에 열려요');return}
  const d=JSON.parse(c.dataset.d);
  if(c.classList.contains('today')&&!c.classList.contains('done')){
    c.classList.add('tearing');if(navigator.vibrate)navigator.vibrate(18);
    setTimeout(()=>{c.classList.add('done');c.querySelector('.paper').remove();c.insertAdjacentHTML('beforeend','<span class="stub"></span>')},760);
    setTimeout(()=>show(d),1500);return}
  show(d);
}));
sheet.addEventListener('click',ev=>{if(ev.target===sheet)sheet.classList.remove('on')});
</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
