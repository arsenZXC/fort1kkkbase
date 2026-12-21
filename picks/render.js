// Renders pick cards in the fort1kkk "pm teams" style.
// Tall strips like the reference (229x1200 ratio).
// Usage: node picks/render.js  ->  picks/out/pick-01-cle.png ... (920x4821) + picks/out/all-picks.png
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const dir = __dirname;
const picks = JSON.parse(fs.readFileSync(path.join(dir, 'picks.json'), 'utf8'));
const fontUrl = (f) => 'file://' + path.join(dir, 'fonts', f);
const logoUrl = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'mobx-white.png')).toString('base64');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const soccer = (l) => !/NBA|NFL|NHL|MLB/.test(l);

const W = 370, H = Math.round((370 * 1200) / 229); // reference ratio 229x1200
const SCALE = 920 / W; // -> 920 px wide PNG

function html(p, i, n) {
  const num = `#${String(i + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`;
  const ret = Math.round(100 * p.pays);
  const profit = ret - 100;
  const shares = Math.floor(10000 / p.cents);
  const ball = soccer(p.league);
  const start = ball ? 'kick-off' : 'tip-off';
  const end = ball ? 'full time' : 'final buzzer';
  const lose = ball ? 'draw or loss' : 'loss';
  const light = p.theme === 'light';
  const T = esc(p.team), O = esc(p.opp), L = esc(p.league), when = esc(p.when.toLowerCase()), time = esc(p.time);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:IT;font-weight:500;src:url(${fontUrl('inter-tight-latin-500-normal.woff2')})}
@font-face{font-family:IT;font-weight:600;src:url(${fontUrl('inter-tight-latin-600-normal.woff2')})}
@font-face{font-family:IT;font-weight:700;src:url(${fontUrl('inter-tight-latin-700-normal.woff2')})}
@font-face{font-family:IT;font-weight:800;src:url(${fontUrl('inter-tight-latin-800-normal.woff2')})}
@font-face{font-family:IT;font-weight:900;src:url(${fontUrl('inter-tight-latin-900-normal.woff2')})}
@font-face{font-family:JB;font-weight:400;src:url(${fontUrl('jetbrains-mono-latin-400-normal.woff2')})}
@font-face{font-family:JB;font-weight:500;src:url(${fontUrl('jetbrains-mono-latin-500-normal.woff2')})}
@font-face{font-family:JB;font-weight:700;src:url(${fontUrl('jetbrains-mono-latin-700-normal.woff2')})}
:root{
  --base:${p.base};
  --fg:${light ? '#fff' : '#14161C'};
  --mut:${light ? 'rgba(255,255,255,.74)' : 'rgba(20,22,28,.68)'};
  --lab:${light ? 'rgba(255,255,255,.62)' : 'rgba(20,22,28,.58)'};
  --card:${light ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.42)'};
  --cardb:${light ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.65)'};
  --dark:${light ? 'rgba(0,0,0,.30)' : '#14161C'};
  --pillbg:${light ? '#fff' : '#14161C'};
  --pillfg:${light ? p.base : '#fff'};
  --line:${light ? 'rgba(255,255,255,.24)' : 'rgba(20,22,28,.2)'};
  --dot:${light ? '#fff' : '#14161C'};
  --green:#21CE99;
  --gap:30px;
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px}
body{font-family:IT;color:var(--fg);position:relative;overflow:hidden;
  background:
    radial-gradient(140% 35% at 0% 0%, color-mix(in oklab, var(--base), white ${light ? 22 : 30}%) 0%, transparent 70%),
    radial-gradient(120% 40% at 100% 100%, color-mix(in oklab, var(--base), black ${light ? 30 : 12}%) 0%, transparent 75%),
    linear-gradient(175deg, color-mix(in oklab, var(--base), white 8%), var(--base) 40%, color-mix(in oklab, var(--base), black ${light ? 18 : 8}%));
}
.grain{position:absolute;inset:0;pointer-events:none;opacity:${light ? .16 : .12};mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.2 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");}
.wrap{position:relative;padding:28px 26px 0;height:100%;display:flex;flex-direction:column}
.s+.s{margin-top:var(--gap)}
.lab{font:500 10px JB;letter-spacing:.24em;color:var(--lab);text-transform:lowercase;margin-bottom:12px}
.top{display:flex;justify-content:space-between;align-items:center}
.top .n{font:500 11px JB;color:var(--mut)}
.pill{font:500 9.5px JB;letter-spacing:.1em;border:1.2px solid var(--line);border-radius:999px;padding:5px 11px;color:var(--mut)}
.head{display:flex;align-items:center;gap:14px}
.badge{width:50px;height:50px;border-radius:13px;border:1.8px solid ${light ? 'rgba(255,255,255,.85)' : 'rgba(20,22,28,.85)'};
  display:flex;align-items:center;justify-content:center;font:700 14px JB;
  background:${light ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.25)'}}
.team{font:800 31px/1.02 IT;letter-spacing:-.025em}
.hero{font:900 150px/.86 IT;letter-spacing:-.065em;margin-left:-5px;display:flex;align-items:flex-start}
.hero small{font-size:84px;letter-spacing:-.02em;margin-top:8px;margin-left:4px}
.sub{font:500 11px JB;color:var(--mut);margin-top:14px}
.row{display:flex;gap:10px}
.card{flex:1;border-radius:14px;background:var(--card);border:1.2px solid var(--cardb);padding:12px 14px 14px}
.card .lab{margin-bottom:0;font-size:9px}
.card .v{font:800 29px/1 IT;letter-spacing:-.035em;margin-top:10px}
.card .d{font:500 12px/1.3 IT;color:var(--mut);margin-top:6px}
.chips{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.chip{font:500 9.5px JB;letter-spacing:.06em;border-radius:999px;padding:6px 11px;display:flex;align-items:center;gap:7px}
.chip.s{background:var(--pillbg);color:var(--pillfg)}
.chip.s::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.chip.o{border:1.2px dashed var(--line);color:var(--mut)}
.nums{display:flex;gap:8px}
.num{flex:1;border-radius:12px;background:var(--dark);color:#fff;padding:12px 12px 13px}
.num .v{font:800 23px/1 IT;letter-spacing:-.03em}
.num .d{font:500 10.5px/1.3 IT;color:rgba(255,255,255,.68);margin-top:6px}
.rule{height:1.2px;background:var(--line)}
.what{font:700 19px/1.3 IT;letter-spacing:-.01em}
.ppl .p{display:flex;align-items:center;gap:12px}
.ppl .p+.p{margin-top:12px}
.av{width:34px;height:34px;border-radius:50%;background:${light ? 'rgba(255,255,255,.92)' : '#14161C'};color:${light ? p.base : '#fff'};
  display:flex;align-items:center;justify-content:center;font:700 9.5px JB}
.av.o{background:transparent;border:1.2px solid var(--line);color:var(--mut)}
.ppl b{font:700 14px IT;display:block}
.ppl i{font:500 11px IT;color:var(--mut);font-style:normal}
.tl{position:relative;padding-left:20px}
.tl::before{content:"";position:absolute;left:4px;top:6px;bottom:8px;width:1.2px;background:var(--line)}
.ev{position:relative}
.ev+.ev{margin-top:14px}
.ev::before{content:"";position:absolute;left:-20px;top:2px;width:7px;height:7px;border-radius:50%;border:1.4px solid var(--dot);background:var(--base)}
.ev.f::before{background:var(--dot)}
.ev .t{font:500 9.5px JB;letter-spacing:.06em;color:var(--mut)}
.ev .x{font:500 13px/1.35 IT;margin-top:3px}
.ev.f .x{font-weight:700}
.bul .b{display:flex;gap:11px;font:500 13px/1.4 IT}
.bul .b+.b{margin-top:9px}
.bul .b::before{content:"";flex:none;width:6px;height:6px;margin-top:6px;background:var(--dot);border-radius:1px}
.panel{background:#050506;border-radius:16px;padding:18px 18px 20px;color:#fff;box-shadow:0 0 0 1.2px rgba(255,255,255,.06) inset}
.panel .lab{color:rgba(255,255,255,.5)}
.logo{width:150px;height:38px;background:var(--green);-webkit-mask:url(${logoUrl}) left center/contain no-repeat;mask:url(${logoUrl}) left center/contain no-repeat}
.code{font:800 40px/1 IT;letter-spacing:-.01em;color:var(--green);margin-top:8px}
.panel .q{font:600 14px/1.35 IT;color:rgba(255,255,255,.82);margin-top:16px}
.fine{border:1.2px dashed var(--line);border-radius:14px;padding:14px 16px 16px}
.fine .b{display:flex;gap:8px;font:500 11px/1.4 IT;color:var(--mut)}
.fine .b+.b{margin-top:6px}
.fine .b::before{content:"–"}
.fine .m{font:500 9.5px/1.6 JB;color:var(--mut);margin-top:12px}
.fine .m b{color:var(--fg);font-weight:700}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding:0 0 22px}
.foot b{font:800 15px IT;letter-spacing:-.01em}
.foot span{font:500 9.5px JB;color:var(--mut);letter-spacing:.04em}
</style></head><body>
<div class="grain"></div>
<div class="wrap">
  <div class="s top"><div class="n">${num}</div><div class="pill">my picks · mobx</div></div>
  <div class="s head"><div class="badge">${esc(p.tick)}</div><div class="team">${T}</div></div>
  <div class="s"><div class="lab">bought at</div>
    <div class="hero">${p.cents}<small>¢</small></div>
    <div class="sub">per share · pays $1 if ${T} win</div></div>
  <div class="s"><div class="row">
    <div class="card"><div class="lab">pays</div><div class="v">${p.pays.toFixed(2)}×</div><div class="d">$100 → $${ret}</div></div>
    <div class="card"><div class="lab">${start}</div><div class="v">${time}</div><div class="d">${when} · ${L}</div></div>
  </div>
  <div class="chips"><div class="chip s">vs ${O}</div><div class="chip o">price at entry</div></div></div>
  <div class="s"><div class="lab">by the numbers</div><div class="nums">
    <div class="num"><div class="v">${p.cents}%</div><div class="d">implied chance</div></div>
    <div class="num"><div class="v">$${ret}</div><div class="d">back on $100</div></div>
    <div class="num"><div class="v">+$${profit}</div><div class="d">profit on $100</div></div>
  </div></div>
  <div class="s rule"></div>
  <div class="s"><div class="lab">the pick</div><div class="what">${T} to beat ${O}. ${L}, ${when} at ${time}.</div></div>
  <div class="s ppl"><div class="lab">the matchup</div>
    <div class="p"><div class="av">${esc(p.tick)}</div><div><b>${T}</b><i>my side · bought at ${p.cents}¢</i></div></div>
    <div class="p"><div class="av o">${esc(p.oppTick)}</div><div><b>${O}</b><i>the other side</i></div></div></div>
  <div class="s"><div class="lab">how it plays out</div><div class="tl">
    <div class="ev"><div class="t">now</div><div class="x">bought ${T} at ${p.cents}¢ a share</div></div>
    <div class="ev"><div class="t">${when} ${time.toLowerCase()}</div><div class="x">${start} vs ${O}</div></div>
    <div class="ev f"><div class="t">${end}</div><div class="x">${T} win → every share pays $1</div></div>
    <div class="ev"><div class="t">otherwise</div><div class="x">${lose} → shares pay $0</div></div>
  </div></div>
  <div class="s bul"><div class="lab">the math</div>
    <div class="b">$100 buys ${shares} shares at ${p.cents}¢</div>
    <div class="b">$1 ÷ ${p.cents}¢ ≈ ${p.pays.toFixed(2)}×, that's the payout</div>
    <div class="b">worth it if ${T} win more than ${p.cents}% of the time</div></div>
  <div class="s panel"><div class="lab">play it with me</div><div class="logo"></div>
    <div class="code">FORT1KKK</div>
    <div class="q">join MOBX with my code and trade the same markets.</div></div>
  <div class="s fine"><div class="lab">fine print</div>
    <div class="b">price and payout are from my MOBX position at entry; the price moves after</div>
    <div class="b">times as shown in the MOBX app</div>
    <div class="b">not financial advice</div>
    <div class="m"><b>data:</b> mobx · pick ${num.slice(1)}</div></div>
  <div class="foot"><b>@fort1kkk</b><span>${num} · my picks</span></div>
</div></body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
  const outDir = path.join(dir, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  const files = [];
  for (let i = 0; i < picks.length; i++) {
    const p = picks[i];
    const file = path.join(outDir, 'tmp.html');
    fs.writeFileSync(file, html(p, i, picks.length));
    await page.goto('file://' + file);
    await page.evaluate(() => document.fonts.ready);
    // Spread the leftover height evenly between sections so every strip fills the frame.
    const gap = await page.evaluate((H) => {
      const root = document.documentElement;
      root.style.setProperty('--gap', '0px');
      const foot = document.querySelector('.foot');
      const wrap = document.querySelector('.wrap');
      foot.style.marginTop = '0px';
      wrap.style.height = 'auto';
      const used = wrap.getBoundingClientRect().height;
      wrap.style.height = '';
      const gaps = document.querySelectorAll('.wrap > .s').length - 1;
      const g = Math.max(14, Math.floor((H - used - 24) / gaps));
      root.style.setProperty('--gap', g + 'px');
      foot.style.marginTop = '';
      return { g, used: Math.round(used) };
    }, H);
    const out = path.join(outDir, `pick-${String(i + 1).padStart(2, '0')}-${p.tick.toLowerCase()}.png`);
    await page.screenshot({ path: out });
    files.push(out);
    console.log(out, JSON.stringify(gap));
  }
  fs.unlinkSync(path.join(outDir, 'tmp.html'));
  // All strips side by side, like the reference post.
  const imgs = files.map((f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
  await page.setViewportSize({ width: W * files.length, height: H });
  await page.setContent(`<body style="margin:0;display:flex">${imgs.map((s) => `<img src="${s}" style="width:${W}px;height:${H}px">`).join('')}</body>`);
  await page.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
  await page.screenshot({ path: path.join(outDir, 'all-picks.png') });
  console.log(path.join(outDir, 'all-picks.png'));
  await browser.close();
})();
