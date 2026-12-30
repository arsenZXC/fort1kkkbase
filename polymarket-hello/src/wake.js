// WAKE: something opens its eyes in the dark. It turns out to be the Polymarket mark.
import { THREE, V, lin, clamp, seg, smooth, out, inn, mix, spring, ring, pulse, track, extrude, glassMaterial, wordmark, lowest } from './engine.js';
export const duration = 10.5;
// events on a 120 bpm grid; audio.py reads the same numbers
export const E = { eyes: 2, blink: [2.75, 3.0], lookL: 3.5, lookR: 4, hop: [5, 5.5], crouch: 6, jump: 6.35, ignite: 7, name: 7.2, wink: 9 };
export default function wake(stage, geo) {
  const root = new THREE.Group(), sq = new THREE.Group(), yaw = new THREE.Group(), roll = new THREE.Group(); root.add(sq); sq.add(yaw); yaw.add(roll); stage.scene.add(root);
  const mBody = glassMaterial({ base: 0x04060d, rough: .3, a: 0x2450ff, b: 0x3f74ff, edge: 0xa9c4ff, dir: [.3, 1, 0], k: .45 });
  roll.add(new THREE.Mesh(extrude(geo.icon, { depth: .46, bevel: .05, seg: 6 }), mBody));
  const mPlate = glassMaterial({ base: 0x020309, rough: .45 }); const plate = new THREE.Mesh(extrude(geo.plate, { depth: .2, bevel: .02 }), mPlate); plate.position.z = -.06; roll.add(plate);
  const eyes = ['bot', 'top'].map(k => { // on screen: bot = left eye, top = right eye
    const m = glassMaterial({ a: 0x6f95ff, b: 0xc4d5ff, edge: 0xffffff, dir: [1, 0, 0], k: .9 }); m.u.uFlat.value = 1; const g = geo.eyes[k], o = new THREE.Mesh(extrude(g, { depth: .1, bevel: .02, center: true }), m); o.c = g.c; roll.add(o); return o; });
  const word = wordmark(stage, geo); word.position.z = 0; const lock = new THREE.Group(); lock.add(word); root.add(lock);
  const rim = stage.rect(3.2, .5, lin(0x8fb0ff)), side = stage.rect(.6, 2.6, lin(0x3f62ff)), fill = stage.rect(4, 2.5, lin(0x6c8cff));

  const cam = track([ // t, pos xyz, target xyz
    [0, -1.75, 2.15, 2.0, -.62, 1.38, 0], [1.1, -.75, 2.0, 2.35, -.12, 1.42, 0], [2.0, .25, 1.12, 3.15, .02, .76, 0], [3.2, .75, .95, 3.8, .02, .83, 0],
    [4.5, 1.1, .8, 5.6, 0, .98, 0], [5.6, .1, .55, 6.3, 0, 1.0, 0], [6.35, -1.05, .45, 6.2, 0, 1.08, 0], [7.0, -.5, .85, 5.7, 0, 1.42, 0], [8.2, .35, 1.25, 8.3, 0, 1.28, 0], [10.5, .8, 1.45, 8.9, 0, 1.27, 0]]);
  const land = [[4.62, 5, .42, -.5, -.22], [5.16, 5.5, .34, -.22, 0]]; // takeoff, land, height, x0, x1
  return {
    duration, E,
    update(st, t) {
      // ---- body language
      let y = 0, x = 0, sy = 1, tilt = 0, yw = 0, gaze = 0, x0 = 0;
      const lk = smooth(seg(t, 3.38, 3.56)) * -1 + smooth(seg(t, 3.88, 4.08)) * 2 - smooth(seg(t, 4.42, 4.62));
      const lag = smooth(seg(t, 3.44, 3.78)) * -1 + smooth(seg(t, 3.94, 4.3)) * 2 - smooth(seg(t, 4.45, 4.75));
      gaze = lk; yw = lag * .3; tilt = .07 * lag;
      const breathe = Math.sin((t - 1) * 2.6) * .008 * smooth(seg(t, 1.6, 2.6)) * (1 - seg(t, 6, 6.3)); sy += breathe + .035 * ring(t - 2, 2.2, 5);
      const hops = [[4.66, 5, .24], [5.16, 5.5, .36]];
      for (const [a, b, h] of hops) {
        const k = seg(t, a, b); if (k > 0 && k < 1) { y += h * 4 * k * (1 - k); sy += .10 * Math.sin(Math.PI * k); }
        sy -= .16 * Math.sin(Math.PI * smooth(seg(t, a - .16, a + .02))) + .24 * ring(t - b, 2.6, 8);
      }
      tilt += .10 * Math.sin(Math.PI * seg(t, 4.66, 5)) - .12 * Math.sin(Math.PI * seg(t, 5.16, 5.5));
      sy -= .30 * smooth(seg(t, 5.95, 6.28)) * (1 - smooth(seg(t, 6.3, 6.4)));
      tilt += .05 * Math.sin(t * 60) * seg(t, 6.05, 6.3) * (t < 6.35 ? .35 : 0);
      const j = seg(t, E.jump, 7.0), fl = seg(t, E.jump, 7.7);
      // ---- the turn: quarter turn + one full flip = the official logo
      const spin = t < E.jump ? 0 : clamp(.5 - .5 * Math.cos(Math.PI * Math.min(1, (t - E.jump) / .74))); const rl = -Math.PI / 2 + spin * (Math.PI * 2.5) + .10 * ring(t - 7.09, 1.5, 4.5);
      sy += .16 * Math.sin(Math.PI * seg(t, E.jump, 6.8));
      const hold = out(fl, 3);
      yw += .55 * Math.sin(Math.PI * seg(t, E.jump, 7.9)) - .12 * smooth(seg(t, 7.6, 10.4)) + .06;
      // ---- lockup layout
      const lay = smooth(seg(t, 7.12, 8.15)), sc = mix(1, .5, lay);
      const cx = -5.69 + .85; // icon offset inside official lockup, centred
      const base = -lowest(geo.icon.outer, rl + (t < E.jump ? tilt : 0));
      root.scale.setScalar(sc);
      const cy = mix(base + y, 1.5, hold); const drift = .035 * Math.sin((t - 7.5) * 1.9) * smooth(seg(t, 7.6, 8.4));
      root.position.set(0, 0, 0); sq.position.set(cx * lay, 0, 0); sq.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      const ywk = mix(cy, 1.27 / sc, lay) + drift / sc; yaw.position.y = ywk; yaw.rotation.y = yw * (1 - .7 * lay); roll.rotation.z = rl + (t < 7.1 ? tilt : 0) + .10 * ring(t - 9, 2.2, 5);
      lock.position.set(cx * lay, ywk, 0); lock.rotation.y = yaw.rotation.y; lock.visible = t > E.name; if (t > E.name - .1) word.update(t, E.name + .05);
      // ---- eyes
      const ig = t < E.ignite ? 0 : 1, igs = out(seg(t, E.ignite - .02, E.ignite + .10), 2);
      const lid = (() => { let o = .07 + .93 * spring(t - 2.0, 1.6, 7); if (t < 1.86) o = 0; else if (t < 2.0) o = .07 * seg(t, 1.86, 1.94);
        for (const b of E.blink) o *= 1 - .95 * Math.exp(-(((t - b) / .045) ** 2));
        o *= 1 - .9 * Math.exp(-(((t - 4.24) / .05) ** 2)); o *= 1 - .35 * smooth(seg(t, 5.95, 6.2)) * (1 - seg(t, 6.3, 6.4)); return o; })();
      const wk = Math.exp(-(((t - E.wink) / .16) ** 4));
      eyes.forEach((e, i) => {
        const open = ig ? wk * .9 : clamp(lid, 0, 1.3) * mix(.56, .70, smooth(seg(t, 6.3, 6.6))); e.visible = open > .01 && (!ig || wk > .02);
        const h = .9; e.scale.set(Math.max(.001, open), 1, 1);           // logo -x is "up" for the character
        e.position.set(e.c[0] + .30 * (1 - open) - (ig ? 0 : .06), e.c[1] + gaze * .035, .165);
        e.material.u.uGlow.value = (ig ? 1.5 * wk : 1.0 * seg(t, 1.86, 2.02) * (1 + .5 * pulse(t, 2.03, .03, .18)) * (1 + 1.3 * inn(seg(t, 6.3, 7), 2)));
      });
      mPlate.u.uFade.value = 1 - smooth(seg(t, 7.0, 7.35)); mPlate.u.uSeed.value = st.seed; plate.visible = t < 7.35;
      mBody.u.uGlow.value = igs * (.95 + 1.6 * Math.exp(-Math.max(0, t - E.ignite) / .22)) + .35 * wk * ig + .05 * inn(seg(t, 6.4, 7), 2);
      // ---- light
      const sweep = smooth(seg(t, .15, 1.9)), on = smooth(seg(t, .1, .9));
      st.aimLight(rim, V(mix(-3.6, .5, sweep) - .8 * seg(t, 2, 6), 3.0, mix(-1.2, -1.9, sweep)), V(0, .9, 0), 120 * on * mix(1, .35, igs));
      st.aimLight(side, V(2.9, 1.2, -1.5), V(0, .9, 0), 60 * smooth(seg(t, 1.2, 2.6)) * mix(1, .4, igs));
      st.aimLight(fill, V(-3.5, 3.4, 4.5), V(0, 1, 0), .35 * smooth(seg(t, 2, 4)) + 1.4 * igs);
      const F = st.fu, eI = (1 - ig) * lid * seg(t, 1.9, 2.1) * .55 + ig * wk * .5, fx = root.position.x;
      const cxW = cx * lay * sc, cyW = ywk * sc;
      F.uL.value[0].set(cxW - .5 * sc, (ig ? cyW : .55 + y), .35, eI); F.uLc.value[0].set(.7, .82, 1.3, 0); F.uL.value[1].set(cxW + .5 * sc, (ig ? cyW : .55 + y), .35, eI); F.uLc.value[1].set(.7, .82, 1.3, 0);
      F.uL.value[2].set(cxW, cyW, .3, igs * (1.1 + 6 * Math.exp(-Math.max(0, t - 7) / .25)) * sc); F.uLc.value[2].set(.14, .32, 1.7, 0);
      F.uL.value[3].set(1.0, 1.3, .3, .7 * smooth(seg(t, 7.6, 8.4))); F.uLc.value[3].set(.8, .9, 1.1, 0);
      F.uL.value[4].set(0, 2.4, -2.2, .9 * on * (1 - .7 * lay)); F.uLc.value[4].set(.3, .45, 1.2, 0);
      const rg = (i, at, a, sp) => { const k = t - at; F.uRing.value[i].set(0, 0, k > 0 ? .55 + sp * out(k / 1.3, 2) : 0, k > 0 ? a * Math.exp(-k * 3.2) : 0); };
      rg(0, 5, .10, 2.6); rg(1, 5.5, .16, 3.0); rg(2, 6.36, .16, 2.6); rg(3, 7.0, .9, 6);
      st.haze.uHazeP.value.set(0, .10, mix(.10, .22, igs), 0.03 + .07 * smooth(seg(t, 1, 4)) + .16 * igs + .8 * igs * Math.exp(-Math.max(0, t - 7) / .3));
      st.du.amt.value = (.25 + .5 * smooth(seg(t, .4, 3)) + 1.0 * igs); st.du.kick.value = t > 7 ? out((t - 7) / 1.6, 3) : 0;
      // ---- camera
      const c = cam(t), sh = .035 * (ring(t - 5, 9, 9) * .5 + ring(t - 5.5, 9, 9) + 2.2 * ring(t - 7, 8, 6));
      const p = V(c[0], c[1] + sh, c[2]), tg = V(c[3], c[4] + sh * .6, c[5]);
      st.setCam({ p, t: tg, fov: 30, roll: mix(-.16, 0, smooth(seg(t, 0, 2.4))) + .035 * Math.sin(Math.PI * seg(t, 5.8, 7.6)), ap: mix(.045, .03, smooth(seg(t, 1.5, 4))) * (1 - .5 * lay), focus: p.distanceTo(V(tg.x, tg.y, .2)) });
    },
    fast: [[4.6, 5.6], [6.25, 8.3]],
    fade: t => smooth(seg(t, 0, .5)) * (1 - smooth(seg(t, 10.05, 10.45)))
  };
}
