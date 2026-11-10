const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [,, query, outDir, from, to, step, fmt] = process.argv;
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const q = new URLSearchParams(query); const w = +(q.get('w') || 960), h = +(q.get('h') || 1080);
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text()); });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8765/index.html?' + query);
  await p.waitForFunction(() => window.ready && window.ready(), null, { timeout: 120000 });
  await p.waitForTimeout(1500);
  const t0 = Date.now();
  for (let f = +from; f <= +to; f += +(step || 1)) { if (fs.existsSync(`${outDir}/f${String(f).padStart(4, "0")}.png`)) continue;
    const data = await p.evaluate(async (f) => { await window.renderAt(f); return document.querySelector('canvas').toDataURL('image/' + (window.__fmt || 'png')); }, f);
    fs.writeFileSync(`${outDir}/f${String(f).padStart(4, '0')}.png`, Buffer.from(data.split(',')[1], 'base64'));
    if (f % 30 === 0) console.log('frame', f, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  await b.close();
})();
