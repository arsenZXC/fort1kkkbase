// node render.mjs <film> <outDir> [--w 1920] [--fps 60] [--n 10]  (n is doubled in fast passages) [--times 0.5,1,2] [--from 0 --to 630]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright')); }
const [film, dir, ...a] = process.argv.slice(2), o = k => { const i = a.indexOf('--' + k); return i < 0 ? null : a[i + 1]; };
const w = +(o('w') || 1920), fps = +(o('fps') || 60), n = +(o('n') || 10), root = path.dirname(new URL(import.meta.url).pathname);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r)); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('console', m => { if (m.type() !== 'log' && !/GPU stall/.test(m.text())) console.log('[page]', m.text().slice(0, 1500)); }); p.on('pageerror', e => console.log('[err]', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?render=1&film=${film}&w=${w}`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
const info = await p.evaluate('window.info'), total = Math.round(info.duration * fps);
const list = o('times') ? o('times').split(',').map(t => Math.round(t * fps)) : Array.from({ length: total }, (_, i) => i).slice(+(o('from') || 0), o('to') ? +o('to') : total).filter((_, i) => i % +(o('step') || 1) === 0);
const t0 = Date.now(); let done = 0;
for (const f of list) { const out = path.join(dir, String(f).padStart(5, '0') + '.jpg'); if (!o('times') && fs.existsSync(out) && fs.statSync(out).size) continue;
  const s = await p.evaluate(([f, fps, n]) => window.shoot(f, fps, n), [f, fps, info.fast.some(([a, b]) => f / fps >= a && f / fps <= b) ? n * 2 : n]); fs.writeFileSync(out + '.t', Buffer.from(s, 'base64')); fs.renameSync(out + '.t', out); if (++done % 60 === 0) console.log(f, ((Date.now() - t0) / done / 1000).toFixed(2) + ' s/frame'); }
console.log('done', done, ((Date.now() - t0) / Math.max(1, done) / 1000).toFixed(2), 's/frame'); await b.close(); srv.close();
