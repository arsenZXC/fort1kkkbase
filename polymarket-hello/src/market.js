// MARKET: a question, a Yes, a No, a price. The price line is the Polymarket mark, turned 90 degrees.
import { THREE, V, lin, clamp, seg, smooth, out, inn, mix, spring, ring, pulse, track, extrude, glassMaterial, wordmark, lowest } from './engine.js';
export const duration = 12.5;
export const E = { base: .5, yes: 2.5, no: 4.5, up: 6.0, down: 6.5, pulse: 6.75, cap: 7.5, turn: 7.75, ignite: 8.5, name: 8.65 };
const GREEN = 0x1fd37a, RED = 0xff3b52, ICE = 0x2e63ff, BLUE = 0x2a56ff;
const CAP = [ // in, out, words
  [.62, 2.12, [['First, a ', 0], ['question', 'q']]], [2.5, 4.12, [['Then a ', 0], ['Yes', 'y']]], [4.5, 5.72, [['Then a ', 0], ['No', 'n']]], [6.5, 8.0, [['Then a ', 0], ['price', 'p']]]];
const TINT = { 0: '#ffffff', q: '#9db9ff', y: '#4be39a', n: '#ff6476', p: '#7ea2ff' };
export default function market(stage, geo) {
  const root = new THREE.Group(), yaw = new THREE.Group(), roll = new THREE.Group(); root.add(yaw); yaw.add(roll); stage.scene.add(root);
  const spec = { base: [ICE, 0x6f9bff], d4: [GREEN, 0x8dffc4], d3: [RED, 0xff9aa6], d2: [ICE, 0x86adff], d1: [ICE, 0x86adff], cap: [ICE, 0x86adff] };
  const B = {}; for (const k in spec) {
    const m = glassMaterial({ base: 0x060a18, rough: .22, a: spec[k][0], b: spec[k][1], edge: 0xe4edff, dir: k === 'base' || k === 'cap' ? [0, 1, 0] : [-1, 0, 0], k: .8 });
    const o = new THREE.Mesh(extrude(geo.bars[k], { depth: .46, bevel: .035, center: true }), m); o.c = geo.bars[k].c; o.a0 = m.u.uA.value.clone(); o.b0 = m.u.uB.value.clone(); roll.add(o); B[k] = o; }
  const mIcon = glassMaterial({ base: 0x04060d, rough: .3, a: 0x2450ff, b: 0x3f74ff, edge: 0xa9c4ff, dir: [.3, 1, 0], k: .45 }); const icon = new THREE.Mesh(extrude(geo.icon, { depth: .46, bevel: .04, seg: 5 }), mIcon); roll.add(icon);
  const word = wordmark(stage, geo), lock = new THREE.Group(); lock.add(word); root.add(lock);
  const back = stage.rect(5, .8, lin(0xa9c2ff)), side = stage.rect(.7, 3, lin(0x6f92ff)), key = stage.rect(2.2, 2.2, lin(0xffffff));
  // travel directions in logo space (logo -x is up while the chart is standing)
  const D = { d4: [-.966, .259], d3: [.966, .259], d2: [-.966, .259], d1: [.966, .259] };
  const blueA = lin(0x2450ff), blueB = lin(0x3f74ff);
  const cam = track([
    [0, -3.3, .55, 3.6, -.5, .55, 0], [.9, -2.4, .42, 4.0, -.12, .42, 0], [2.0, -1.3, .5, 4.6, 0, .62, 0], [2.7, .5, .75, 5.0, 0, .85, 0], [4.0, 1.9, 1.35, 4.9, 0, .85, 0],
    [4.7, 1.6, 1.5, 5.0, .05, .85, 0], [5.8, -.4, 1.0, 5.4, .05, .85, 0], [6.8, -1.7, .7, 5.5, 0, .9, 0], [7.6, -1.6, .75, 5.7, 0, .95, 0], [8.5, -.2, .95, 5.6, 0, 1.4, 0], [9.9, .5, 1.25, 8.3, 0, 1.28, 0], [12.5, .95, 1.5, 9.0, 0, 1.27, 0]]);
  const fly = (t, at, d) => { const k = seg(t, at - d, at); return 1 - k ** 2.2; }; // accelerates into contact
  return {
    duration, E,
    update(st, t) {
      const turn = smooth(seg(t, E.turn, 8.55)), dip = Math.sin(Math.PI * smooth(seg(t, 7.58, 7.86)));
      const rl = -Math.PI / 2 + turn * Math.PI * 2.5 + .09 * ring(t - 8.5, 1.5, 4.5);
      const lay = smooth(seg(t, 8.62, 9.65)), sc = mix(1, .5, lay), cx = -4.84;
      const hold = out(seg(t, E.turn, 8.9), 3), base = -lowest(geo.icon.outer, rl);
      const drift = .035 * Math.sin((t - 9) * 1.9) * smooth(seg(t, 9.1, 9.9));
      const cyy = mix(mix(base, 1.5, hold), 1.27 / sc, lay) + drift / sc;
      root.scale.setScalar(sc); yaw.position.set(cx * lay, cyy, 0);
      yaw.rotation.y = .5 * Math.sin(Math.PI * seg(t, E.turn, 9.3)) - .12 * smooth(seg(t, 9.2, 12.4)) + .06; roll.rotation.z = rl;
      yaw.scale.set(1 + .05 * dip, 1 - .10 * dip, 1); if (dip > 0) yaw.position.y -= .085 * dip;
      lock.position.set(cx * lay, cyy, 0); lock.rotation.y = yaw.rotation.y; lock.visible = t > E.name; if (t > E.name) word.update(t, E.name + .05);
      // ---- strokes
      const place = (o, dx, dy, dz = 0) => o.position.set(o.c[0] + dx, o.c[1] + dy, dz);
      const b = B.base; { const k = seg(t, .02, E.base), h = (1 - k * k) * 3.4 + .16 * Math.abs(ring(t - E.base, 2.1, 7)), a = (1 - k) * 1.5 + .07 * ring(t - E.base, 4.2, 8);
        place(b, -h - Math.abs(Math.sin(a)) * .55, (1 - k) * -.7); b.rotation.set((1 - k) * 1.4, 0, a); }
      const hit = (at, a = .05) => a * ring(t - at, 5, 9);
      const go = (o, d, at, dist, dur) => { const f = t < at ? fly(t, at, dur) * dist : -.10 * ring(t - at, 3.4, 8) * -1; o.visible = t > at - dur - .02; place(o, -d[0] * f, -d[1] * f, 0); };
      go(B.d4, D.d4, E.yes, 2.3, .26); go(B.d3, D.d3, E.no, 3.6, .3); go(B.d2, D.d2, E.up, 2.3, .22); go(B.d1, D.d1, E.down, 3.6, .24);
      { const k = seg(t, 7.12, E.cap), h = (1 - k * k) * 2.6; B.cap.visible = t > 7.1; place(B.cap, -h + .06 * ring(t - E.cap, 4, 9), (1 - k) * .5); B.cap.rotation.set((1 - k) * 2.2, 0, (1 - k) * -.5); }
      b.position.x += hit(E.yes, .02) + hit(E.no, .05) + hit(E.down, .05) + hit(E.cap, .06);
      // ---- glow, colour, travelling price pulse
      const uni = smooth(seg(t, 7.5, 8.45)), solid = t >= E.ignite, ig = solid ? 1 : 0, pp = mix(-.4, 4.4, seg(t, E.pulse, 7.5));
      const lit = { base: smooth(seg(t, 0, .4)) * .5 + .9 * pulse(t, E.base, .02, .3), d4: .72 + 1.5 * pulse(t, E.yes, .05, .35), d3: .72 + 1.5 * pulse(t, E.no, .03, .35), d2: .66 + 1.3 * pulse(t, E.up, .05, .3), d1: .66 + 1.3 * pulse(t, E.down, .03, .3), cap: .66 + 1.6 * pulse(t, E.cap, .03, .25) };
      ['base', 'd4', 'd3', 'd2', 'd1', 'cap'].forEach(k => { const u = B[k].material.u; u.uGlow.value = lit[k] * (1 + 1.2 * inn(seg(t, 7.8, 8.5), 2)); u.uA.value.lerpColors(B[k].a0, blueA, uni); u.uB.value.lerpColors(B[k].b0, blueB, uni); if (solid) B[k].visible = false; });
      // stroke-local u: 0 at stroke start, along the chart
      [['d4', -1], ['d3', 1], ['d2', -1], ['d1', 1]].forEach(([k, s], i) => { const u = B[k].material.u; u.uPd.value = s; u.uPulse.value = t > E.pulse && t < 7.55 ? pp - i - .5 : -9; });
      icon.visible = solid; mIcon.u.uGlow.value = ig * (.95 + 1.6 * Math.exp(-Math.max(0, t - E.ignite) / .22) + .22 * pulse(t, 10.5, .1, .4));
      mIcon.u.uPulse.value = t > 10.4 && t < 11.1 ? mix(-1.1, 1.1, seg(t, 10.42, 10.95)) : -9;
      // ---- light
      const on = smooth(seg(t, 0, .5));
      st.aimLight(back, V(.6 * Math.sin(t * .5), 3.3, -2.3), V(0, .8, 0), 14 * on); st.aimLight(side, V(3.2, 1.4, -1.2), V(0, .8, 0), 12 * on); st.aimLight(key, V(-3.2 + .5 * t, 3.2, 3.4), V(0, .8, 0), 1.6 * on);
      const F = st.fu, L = F.uL.value, C = F.uLc.value, w = lay, ye = t > E.yes - .05 ? 1 : 0, no = t > E.no - .1 ? 1 : 0, u1 = 1 - uni;
      L[0].set(cx * lay * sc, .35 + .0, .25, (.35 + 1.6 * pulse(t, E.base, .02, .3)) * on * (1 - ig)); C[0].set(.35, .55, 1.5, 0);
      L[1].set(-.75, .8, .35, ye * (.7 + 2.5 * pulse(t, E.yes, .05, .35)) * (1 - ig)); C[1].set(mix(.03, .16, uni), mix(.9, .34, uni), mix(.35, 1.6, uni), 0);
      L[2].set(-.25, .7, .45, no * (.7 + 2.5 * pulse(t, E.no, .05, .35)) * (1 - ig)); C[2].set(mix(1.3, .16, uni), mix(.08, .34, uni), mix(.12, 1.6, uni), 0);
      L[3].set(.6, .8, .35, (t > 5.9 ? .7 : 0) * (1 - ig)); C[3].set(.3, .5, 1.6, 0);
      L[4].set(cx * lay * sc, cyy * sc, .3, ig * (1.1 + 6 * Math.exp(-Math.max(0, t - 8.5) / .25)) * sc); C[4].set(.14, .32, 1.7, 0);
      L[5].set(1, 1.3, .3, .7 * smooth(seg(t, 9.1, 9.9))); C[5].set(.8, .9, 1.1, 0);
      const rg = (i, at, a, sp, x = 0) => { const k = t - at; F.uRing.value[i].set(x, 0, k > 0 ? .4 + sp * out(k / 1.3, 2) : 0, k > 0 ? a * Math.exp(-k * 3.2) : 0); };
      rg(0, E.base, .4, 3.2); if (t < 5.5) rg(1, E.yes, .25, 2.6, -.9); else rg(1, E.down, .22, 2.6, .9); if (t < 7) rg(2, E.no, .35, 3, 0); else rg(2, E.cap, .4, 3.4, 0); rg(3, E.ignite, .9, 6);
      st.haze.uHazeP.value.set(0, .10, mix(.18, .22, ig), .12 * on + .06 * ig + .8 * ig * Math.exp(-Math.max(0, t - 8.5) / .3) + .12 * (pulse(t, E.yes) + pulse(t, E.no)) * u1);
      st.du.amt.value = .7 * on + .6 * ig; st.du.kick.value = t > 8.5 ? out((t - 8.5) / 1.6, 3) : 0;
      const c = cam(t), sh = .03 * (ring(t - E.base, 9, 8) * 1.3 + ring(t - E.yes, 9, 9) * .6 + ring(t - E.no, 9, 8) * 1.2 + ring(t - E.up, 9, 9) * .5 + ring(t - E.down, 9, 9) * .9 + ring(t - E.cap, 9, 9) + 2 * ring(t - 8.5, 8, 6));
      const p = V(c[0], c[1] + sh, c[2]), tg = V(c[3], c[4] + sh * .6, c[5]);
      // keep the chart right of the caption while it is being explained
      const off = -.62 * (1 - smooth(seg(t, 7.7, 8.5))); const rt = V(p.z - tg.z, 0, -(p.x - tg.x)).normalize(); p.addScaledVector(rt, off); tg.addScaledVector(rt, off);
      st.setCam({ p, t: tg, fov: 30, roll: .07 * Math.sin(t * .8 + .6) * (1 - smooth(seg(t, 7.6, 9.4))), ap: .035 * (1 - .4 * lay), focus: p.distanceTo(V(tg.x, tg.y, .25)) });
    },
    caption(g, t) {
      for (const [a, z, words] of CAP) {
        if (t < a || t > z + .02) continue;
        const chars = words.flatMap(([s, c]) => [...s].map(q => [q, c])), n = chars.length, typ = .034, del = .016;
        const shown = t < z - n * del ? (t - a) / typ : (z - t) / del; let x = 118; const y = 930;
        g.font = '600 84px "Inter Variable"'; g.textBaseline = 'alphabetic'; g.letterSpacing = '-2.2px';
        chars.forEach(([q, c], i) => { const w = g.measureText(q).width; const k = clamp(shown - i); if (k > 0) { const e = out(clamp((shown - i) / 5), 3); g.globalAlpha = t < z - n * del ? .15 + .85 * e : k; g.fillStyle = TINT[c]; g.fillText(q, x, y + (t < z - n * del ? 20 * (1 - e) : 0)); } if (i < shown) x += w * (i + 1 <= shown ? 1 : k); });
        const c = chars[clamp(Math.floor(shown), 0, n - 1)][1]; const typing = shown < n; g.globalAlpha = t > z - n * del ? clamp(shown / 2) : typing || ((t - a) % .5) < .3 ? 1 : .25; g.fillStyle = TINT[c || 0];
        const cw = 22, h = 66, sk = 17; g.beginPath(); g.moveTo(x + 12, y + 4); g.lineTo(x + 12 + sk, y + 4 - h); g.lineTo(x + 12 + sk + cw, y + 4 - h); g.lineTo(x + 12 + cw, y + 4); g.closePath(); g.fill();
        g.globalAlpha = 1;
      }
    },
    fast: [[.15, .7], [2.2, 2.6], [4.15, 4.6], [5.75, 6.6], [7.1, 9.9]],
    fade: t => smooth(seg(t, 0, .22)) * (1 - smooth(seg(t, 12.05, 12.45)))
  };
}
