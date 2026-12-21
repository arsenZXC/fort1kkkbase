// Renders pick cards in the fort1kkk "pm teams" style.
// Usage: node picks/render.js  ->  picks/out/pick-01-cle.png ... (1600x2000)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const dir = __dirname;
const picks = JSON.parse(fs.readFileSync(path.join(dir, 'picks.json'), 'utf8'));
const fontUrl = (f) => 'file://' + path.join(dir, 'fonts', f);
const logoUrl = 'data:image/png;base64,' + fs.readFileSync(path.join(dir, 'mobx-white.png')).toString('base64');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const soccer = (l) => !/NBA|NFL|NHL|MLB/.test(l);

function html(p, i, n) {
  const num = `#${String(i + 1).padStart(2, '0')}/${String(n).padStart(2, '0')}`;
  const ret = Math.round(100 * p.pays);
  const profit = ret - 100;
  const start = soccer(p.league) ? 'kick-off' : 'tip-off';
  const light = p.theme === 'light';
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
  --mut:${light ? 'rgba(255,255,255,.72)' : 'rgba(20,22,28,.66)'};
  --lab:${light ? 'rgba(255,255,255,.62)' : 'rgba(20,22,28,.58)'};
  --card:${light ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.42)'};
  --cardb:${light ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.65)'};
  --dark:${light ? 'rgba(0,0,0,.30)' : '#14161C'};
  --pillbg:${light ? '#fff' : '#14161C'};
  --pillfg:${light ? p.base : '#fff'};
  --line:${light ? 'rgba(255,255,255,.22)' : 'rgba(20,22,28,.18)'};
  --green:#21CE99;
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:800px;height:1000px}
body{font-family:IT;color:var(--fg);position:relative;overflow:hidden;
  background:
    radial-gradient(120% 80% at 0% 0%, color-mix(in oklab, var(--base), white ${light ? 22 : 30}%) 0%, transparent 60%),
    radial-gradient(90% 70% at 100% 100%, color-mix(in oklab, var(--base), black ${light ? 30 : 12}%) 0%, transparent 70%),
    linear-gradient(165deg, color-mix(in oklab, var(--base), white 8%), var(--base) 45%, color-mix(in oklab, var(--base), black ${light ? 18 : 8}%));
}
.grain{position:absolute;inset:0;pointer-events:none;opacity:${light ? .16 : .12};mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.2 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");}
.wm{position:absolute;right:-18px;top:150px;font:900 330px/1 IT;letter-spacing:-.06em;
  color:${light ? 'rgba(0,0,0,.10)' : 'rgba(20,22,28,.07)'};pointer-events:none}
.wrap{position:relative;padding:34px 44px 0;height:100%;display:flex;flex-direction:column}
.mono{font-family:JB;letter-spacing:.14em;text-transform:lowercase}
.top{display:flex;justify-content:space-between;align-items:center}
.top .n{font:500 14px JB;letter-spacing:.04em;color:var(--mut)}
.pill{font:500 12px JB;letter-spacing:.12em;border:1.5px solid var(--line);border-radius:999px;padding:6px 14px;color:var(--mut)}
.head{display:flex;align-items:center;gap:18px;margin-top:22px}
.badge{width:68px;height:68px;border-radius:18px;border:2px solid ${light ? 'rgba(255,255,255,.85)' : 'rgba(20,22,28,.85)'};
  display:flex;align-items:center;justify-content:center;font:700 19px JB;letter-spacing:.02em;
  background:${light ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.25)'}}
.team{font:800 46px/1 IT;letter-spacing:-.025em}
.lab{font:500 12.5px JB;letter-spacing:.22em;color:var(--lab);text-transform:lowercase}
.hero-lab{margin-top:24px}
.hero{font:900 164px/.86 IT;letter-spacing:-.065em;margin-top:10px;margin-left:-8px;display:flex;align-items:flex-start}
.hero small{font-size:92px;letter-spacing:-.02em;margin-top:10px;margin-left:6px}
.sub{font:500 14px JB;color:var(--mut);margin-top:14px;letter-spacing:.02em}
.row{display:flex;gap:14px;margin-top:20px}
.card{flex:1;border-radius:18px;background:var(--card);border:1.5px solid var(--cardb);padding:14px 20px 16px}
.card .v{font:800 40px/1 IT;letter-spacing:-.035em;margin-top:10px}
.card .d{font:500 15px/1.3 IT;color:var(--mut);margin-top:8px}
.chips{display:flex;gap:10px;margin-top:14px}
.chip{font:500 12.5px JB;letter-spacing:.06em;border-radius:999px;padding:7px 14px;display:flex;align-items:center;gap:8px}
.chip.s{background:var(--pillbg);color:var(--pillfg)}
.chip.s::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
.chip.o{border:1.5px dashed var(--line);color:var(--mut)}
.sec{margin-top:22px}
.nums{display:flex;gap:12px;margin-top:10px}
.num{flex:1;border-radius:16px;background:var(--dark);color:#fff;padding:14px 18px}
.num .v{font:800 31px/1 IT;letter-spacing:-.03em}
.num .d{font:500 14px/1.3 IT;color:rgba(255,255,255,.68);margin-top:8px}
.rule{height:1.5px;background:var(--line);margin-top:20px}
.what{font:700 25px/1.25 IT;letter-spacing:-.015em;margin-top:10px}
.panel{margin-top:auto;margin-bottom:14px;background:#050506;border-radius:24px;padding:24px 28px;display:flex;justify-content:space-between;align-items:center;color:#fff;
  box-shadow:0 0 0 1.5px rgba(255,255,255,.06) inset}
.logo{width:184px;height:46px;background:var(--green);-webkit-mask:url(${logoUrl}) left center/contain no-repeat;mask:url(${logoUrl}) left center/contain no-repeat}
.join{text-align:right}
.join .lab{color:rgba(255,255,255,.55)}
.code{font:800 38px/1 IT;letter-spacing:-.01em;color:var(--green);margin-top:8px}
.foot{display:flex;justify-content:space-between;align-items:center;padding:0 2px 24px}
.foot b{font:800 19px IT;letter-spacing:-.01em}
.foot span{font:500 12.5px JB;color:var(--mut);letter-spacing:.06em}
</style></head><body>
<div class="grain"></div>
<div class="wrap">
  <div class="top"><div class="n">${num}</div><div class="pill">my pick</div></div>
  <div class="head"><div class="badge">${esc(p.tick)}</div><div class="team">${esc(p.team)}</div></div>
  <div class="lab hero-lab">bought at</div>
  <div class="hero">${p.cents}<small>¢</small></div>
  <div class="sub">per share · pays $1 if ${esc(p.team)} win</div>
  <div class="row">
    <div class="card"><div class="lab">pays</div><div class="v">${p.pays.toFixed(2)}×</div><div class="d">$100 → $${ret} if it hits</div></div>
    <div class="card"><div class="lab">${start}</div><div class="v">${esc(p.time)}</div><div class="d">${esc(p.when.toLowerCase())} · ${esc(p.league)}</div></div>
  </div>
  <div class="chips"><div class="chip s">vs ${esc(p.opp)}</div><div class="chip o">price at entry</div></div>
  <div class="sec lab">by the numbers</div>
  <div class="nums">
    <div class="num"><div class="v">${p.cents}%</div><div class="d">implied chance</div></div>
    <div class="num"><div class="v">$${ret}</div><div class="d">back on $100</div></div>
    <div class="num"><div class="v">+$${profit}</div><div class="d">profit on $100</div></div>
  </div>
  <div class="rule"></div>
  <div class="sec lab" style="margin-top:18px">the pick</div>
  <div class="what">${esc(p.team)} to beat ${esc(p.opp)}. <span style="color:var(--mut)">${p.cents}¢ in, ${p.pays.toFixed(2)}× out.</span></div>
  <div class="panel"><div class="logo"></div><div class="join"><div class="lab">join with code</div><div class="code">FORT1KKK</div></div></div>
  <div class="foot"><b>@fort1kkk</b><span>${num} · my picks</span></div>
</div></body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 1000 }, deviceScaleFactor: 2 });
  fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
  for (let i = 0; i < picks.length; i++) {
    const p = picks[i];
    const file = path.join(dir, 'out', `tmp.html`);
    fs.writeFileSync(file, html(p, i, picks.length));
    await page.goto('file://' + file);
    await page.evaluate(() => document.fonts.ready);
    const out = path.join(dir, 'out', `pick-${String(i + 1).padStart(2, '0')}-${p.tick.toLowerCase()}.png`);
    await page.screenshot({ path: out });
    console.log(out);
  }
  fs.unlinkSync(path.join(dir, 'out', 'tmp.html'));
  await browser.close();
})();
