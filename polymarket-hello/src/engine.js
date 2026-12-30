// Deterministic WebGL film engine: every frame is a pure function of time.
// Sub-frame accumulation gives real motion blur + lens depth of field + anti-aliasing in one pass.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lin = h => new THREE.Color(h);               // three converts hex sRGB -> linear

// ---- timing helpers -------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
export const out = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
export const inn = (x, p = 3) => clamp(x) ** p;
export const mix = (a, b, k) => a + (b - a) * k;
export const spring = (t, f = 2, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(2 * Math.PI * f * t);
export const ring = (t, f = 3, d = 6) => t <= 0 ? 0 : Math.exp(-d * t) * Math.sin(2 * Math.PI * f * t);
export const pulse = (t, at, a = .03, r = .25) => t < at - a ? 0 : t < at ? (t - at + a) / a : Math.exp(-(t - at) / r);
// C1 monotone spline through [t, v...] keys: no overshoot, no stop on every key
export function track(keys) {
  const T = keys.map(k => k[0]), n = keys.length, D = keys[0].length - 1;
  const M = []; // tangents
  for (let d = 1; d <= D; d++) {
    const m = [], s = [];
    for (let i = 0; i < n - 1; i++) s.push((keys[i + 1][d] - keys[i][d]) / (T[i + 1] - T[i]));
    for (let i = 0; i < n; i++) {
      if (i === 0 || i === n - 1) m.push(0);
      else if (s[i - 1] * s[i] <= 0) m.push(0);
      else { const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; m.push((w1 + w2) / (w1 / s[i - 1] + w2 / s[i])); }
    }
    M.push(m);
  }
  return t => {
    t = clamp(t, T[0], T[n - 1]); let i = 0; while (i < n - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    const r = M.map((m, d) => (2 * u3 - 3 * u2 + 1) * keys[i][d + 1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][d + 1] + (u3 - u2) * h * m[i + 1]);
    return D === 1 ? r[0] : r;
  };
}
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- geometry -------------------------------------------------------------
export function extrude(g, { depth = .3, bevel = .03, center = false, seg: bs = 4 } = {}) {
  const P = a => a.map(([x, y]) => new THREE.Vector2(center ? x - g.c[0] : x, center ? y - g.c[1] : y));
  const sh = new THREE.Shape(P(g.outer)); g.holes.forEach(h => sh.holes.push(new THREE.Path(P(h))));
  let geo = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: bs, curveSegments: 1 });
  geo.translate(0, 0, -(depth - 2 * bevel) / 2);
  return toCreasedNormals(geo, .55);
}

// Dark lacquer that can ignite into luminous glass
export function glassMaterial({ base = 0x05070f, rough = .32, a = 0x1a3dff, b = 0x7fb0ff, edge = 0xcfe0ff, dir = [0, 1, 0], k = .5 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: base, roughness: rough, metalness: 0, clearcoat: .6, clearcoatRoughness: .12 });
  m.u = { uGlow: { value: 0 }, uA: { value: lin(a) }, uB: { value: lin(b) }, uE: { value: lin(edge) }, uDir: { value: new THREE.Vector3(...dir) }, uK: { value: k },
    uFade: { value: 1 }, uSeed: { value: 0 }, uPulse: { value: -9 }, uPd: { value: 1 }, uFlat: { value: 0 }, uEdgeAmt: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position; vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP; varying vec3 vON; uniform float uGlow,uK,uFade,uSeed,uPulse,uPd,uFlat,uEdgeAmt; uniform vec3 uA,uB,uE,uDir;
      float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(uFade<.999 && fract(h12(gl_FragCoord.xy)+uSeed)>uFade) discard;')
      .replace('#include <emissivemap_fragment>', `
      { vec3 on=normalize(vON); float side=length(on.xy), fr=abs(on.z);
        float edge=smoothstep(.12,.55,min(side,fr));
        vec3 vd=normalize(vViewPosition); float nv=clamp(dot(normal,vd),0.,1.);
        float g=clamp(dot(vOP,uDir)*uK+.5,0.,1.);
        vec3 body=mix(uA,uB,g*g*(3.-2.*g));
        // inner light: brighter core seen through the front, denser on the flanks
        float depth=mix(.16,1.,fr)*(.74+.26*nv);
        vec3 em=body*mix(depth,1.,uFlat)+uE*edge*.55*uEdgeAmt*(1.-uFlat)+body*pow(1.-nv,3.)*.7*(1.-uFlat);
        float px=(vOP.x*uPd)/1.33-uPulse; em+=uE*2.6*exp(-px*px*26.);
        totalEmissiveRadiance+=em*uGlow; }`);
  };
  return m;
}

// ---- stage ----------------------------------------------------------------
const FS = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const BG = `uniform vec3 uHaze; uniform vec4 uHazeP; // xy = az/el centre, z = width, w = strength
  vec3 bg(vec3 d){ float az=atan(d.x,-d.z)-uHazeP.x, el=asin(clamp(d.y,-1.,1.))-uHazeP.y;
    float r=az*az*.55+el*el*1.6; return vec3(.0004,.0005,.0013)+uHaze*uHazeP.w*(exp(-r/uHazeP.z)+.35*exp(-r/(uHazeP.z*5.))); }`;

export class Stage {
  constructor(canvas, w, h) {
    this.w = w; this.h = h;
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.setPixelRatio(1); R.setSize(w, h, false); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = false;
    R.localClippingEnabled = false;
    RectAreaLightUniformsLib.init();
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, w / h, .05, 200); this.vcam = this.cam.clone();
    this.clip = new THREE.Plane(V(0, 1, 0), -.001);
    const rt = (w, h, type = THREE.HalfFloatType, depth = false) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rScene = rt(w, h, THREE.HalfFloatType, true); this.rRefl = rt(w * .4 | 0, h * .4 | 0, THREE.HalfFloatType, true); this.rAcc = rt(w, h);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    const pass = (f, u, blend) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'varying vec2 vUv;\n' + f, uniforms: u, depthTest: false, depthWrite: false, blending: blend || THREE.NoBlending, transparent: !!blend });
    this.mAdd = pass('uniform sampler2D t; uniform float k; void main(){gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(40.))*k,1.);}', { t: { value: null }, k: { value: 1 } }, THREE.CustomBlending);
    this.mAdd.blendSrc = THREE.OneFactor; this.mAdd.blendDst = THREE.OneFactor;
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.;
      c+=texture2D(t,vUv+px*vec2(1.,1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,-1.)).rgb; gl_FragColor=vec4(c/8.,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.);
      c+=texture2D(t,vUv+px*vec2(-2.,0.)).rgb+texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb+texture2D(t,vUv+px*vec2(0.,-2.)).rgb;
      c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb);
      gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*k,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.lv = []; for (let i = 0, a = w >> 1, b = h >> 1; i < 7; i++, a = Math.max(2, a >> 1), b = Math.max(2, b >> 1)) this.lv.push({ d: rt(a, b), u: rt(a, b), px: new THREE.Vector2(1 / a, 1 / b) });
    this.text = document.createElement('canvas'); this.text.width = w; this.text.height = h; this.ctx = this.text.getContext('2d');
    this.tText = new THREE.CanvasTexture(this.text); this.tText.minFilter = THREE.LinearFilter; this.tText.generateMipmaps = false; this.tText.colorSpace = THREE.NoColorSpace; this.tText.premultiplyAlpha = true;
    this.mOut = pass(`uniform sampler2D a,b,txt; uniform float bloom,seed,fade,asp,expo,ca;
      float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      vec3 sh(vec3 x){ return mix(x, 1.-.25*exp(-(x-.75)*4.), step(.75,x)); }
      void main(){ vec2 q=vUv-.5; float r2=dot(q*vec2(asp,1.),q*vec2(asp,1.));
        vec2 o=q*r2*ca; vec3 c=vec3(texture2D(a,vUv+o).r,texture2D(a,vUv).g,texture2D(a,vUv-o).b);
        c+=texture2D(b,vUv).rgb*bloom; c*=expo*(1.-.42*smoothstep(.15,1.05,r2))*fade;
        c=sh(c); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));
        vec4 t=texture2D(txt,vUv); c=c*(1.-t.a*fade)+t.rgb*fade;
        float g=h13(vec3(gl_FragCoord.xy,seed))+h13(vec3(gl_FragCoord.yx+71.,seed+9.))-1.; c+=g*.013*(1.-.5*t.a);
        gl_FragColor=vec4(c,1.);}`, { a: { value: null }, b: { value: null }, txt: { value: this.tText }, bloom: { value: .13 }, seed: { value: 0 }, fade: { value: 1 }, asp: { value: w / h }, expo: { value: 1 }, ca: { value: .0035 } });

    this.haze = { uHaze: { value: new THREE.Color(.012, .02, .075) }, uHazeP: { value: new THREE.Vector4(0, .08, .25, 1) } };
    this.bgMat = new THREE.ShaderMaterial({ depthTest: true, depthWrite: false, uniforms: { ...this.haze, ipv: { value: new THREE.Matrix4() }, cp: { value: V() } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=position.xy;gl_Position=vec4(position.xy,.99999,1.);}',
      fragmentShader: `varying vec2 vUv; uniform mat4 ipv; uniform vec3 cp; ${BG} void main(){vec4 p=ipv*vec4(vUv,1.,1.); gl_FragColor=vec4(bg(normalize(p.xyz/p.w-cp)),1.);}` });
    this.bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bgMat); this.bgMesh.frustumCulled = false; this.bgMesh.renderOrder = 6; this.scene.add(this.bgMesh);
    this.nL = 6; const arr = n => Array.from({ length: n }, () => new THREE.Vector4());
    this.fu = { ...this.haze, tR: { value: this.rRefl.texture }, vpv: { value: new THREE.Matrix4() }, seed: { value: 0 }, uL: { value: arr(6) }, uLc: { value: arr(6) }, uRing: { value: arr(4) }, uRc: { value: new THREE.Color(.3, .5, 1.6) }, refl: { value: 1. }, rough: { value: 1 } };
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.fu,
      vertexShader: 'varying vec3 wp; void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 wp; uniform sampler2D tR; uniform mat4 vpv; uniform float seed,refl,rough; uniform vec4 uL[6],uLc[6],uRing[4]; uniform vec3 uRc; ${BG}
      float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 vd=normalize(wp-cameraPosition); float dist=length(wp-cameraPosition);
        float n1=vn(wp.xz*2.3)*.6+vn(wp.xz*6.1+7.)*.4; float wet=smoothstep(.25,.75,n1);          // damp patches
        float ripple=0.; vec2 rd=vec2(0.); vec3 rl=vec3(0.);
        for(int i=0;i<4;i++){ vec2 q=wp.xz-uRing[i].xy; float r=length(q), e=(r-uRing[i].z)/.16; float g=uRing[i].w*exp(-e*e); rd+=q/max(r,.01)*g*(-e)*.10; rl+=uRc*g; }
        vec2 grd=(vec2(vn(wp.xz*5.+.3),vn(wp.zx*5.+19.))-.5)*.05+rd;
        vec3 c=vec3(0.); float s=(.018+.075*(1.-wet))*rough;
        for(int k=0;k<2;k++){ float a=6.2831*fract(h12(gl_FragCoord.xy+float(k)*17.)+seed+float(k)*.5), m=sqrt(-2.*log(max(1e-3,fract(h12(gl_FragCoord.yx+float(k)*31.+5.)+seed*1.7+float(k)*.5))));
          vec2 j=vec2(cos(a),sin(a))*m*s; vec4 p=vpv*vec4(wp+vec3(j.x+grd.x,j.y*.9,j.y*2.+grd.y*2.),1.); c+=min(texture2D(tR,p.xy/p.w*.5+.5).rgb,vec3(6.)); }
        c*=.5; float fr=.20+.80*pow(1.-clamp(-vd.y,0.,1.),3.5); c*=fr*refl*(.72+.28*wet)*vec3(.78,.9,1.12);
        vec3 alb=vec3(.045,.05,.065)*(.55+.6*n1); vec3 d=vec3(0.);
        for(int i=0;i<6;i++){ vec3 q=uL[i].xyz-wp; float r2=dot(q,q); d+=uLc[i].rgb*uL[i].w*max(q.y,0.)/(r2*sqrt(r2)+.05); }
        c+=alb*d+rl*(.4+.6*n1)*.35;
        float fog=1.-exp(-pow(max(dist-3.,0.)*.055,1.6)); vec3 dd=vd; dd.y=abs(dd.y)*.6; c=mix(c,bg(dd)*.9,fog);
        c+=bg(vec3(vd.x,-vd.y*.7,vd.z))*.18*(1.-fog);
        gl_FragColor=vec4(c,1.); }` }));
    this.floor.renderOrder = 5; this.scene.add(this.floor);
    this.initDust();
    this.lights = [];
  }
  initDust(n = 420) {
    const r = rng(7), p = new Float32Array(n * 3), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([(r() - .5) * 14, r() * 5, (r() - .6) * 14], i * 3); q.set([r(), r(), r()], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 3));
    this.du = { t: { value: 0 }, foc: { value: 5 }, ap: { value: .04 }, hpx: { value: this.h }, amt: { value: 1 }, col: { value: new THREE.Color(.25, .42, 1.2) }, kick: { value: 0 } };
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.du, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 q; uniform float t,foc,ap,hpx,kick; varying float vA; void main(){ vec3 p=position; float s=t*.12;
        p+=.35*vec3(sin(s*6.*(.4+q.x)+q.y*6.3),sin(s*5.*(.4+q.y)+q.z*6.3)*.6,cos(s*6.*(.4+q.z)+q.x*6.3)); p.y+=t*.05*q.x; p.xz*=1.+kick*(.10+.2*q.y); p.y=abs(p.y)+.02;
        vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float d=-m.z, f=projectionMatrix[1][1]*hpx*.5;
        float coc=ap*2.*abs(d-foc)/foc/d*f, b=(.006+.010*q.x)/d*f, sz=sqrt(b*b+coc*coc); gl_PointSize=clamp(sz,1.2,120.); vA=(.35+q.z)*b*b/(sz*sz)*(.5+.5*sin(t*1.7*(.5+q.y)+q.x*40.))*smoothstep(.3,1.4,d); }`,
      fragmentShader: 'varying float vA; uniform vec3 col; uniform float amt; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(col*vA*amt*smoothstep(1.,.55,r)*2.2,1.); }' }));
    this.dust.frustumCulled = false; this.dust.renderOrder = 9; this.scene.add(this.dust);
  }
  rect(w, h, color) { const l = new THREE.RectAreaLight(color, 1, w, h); this.scene.add(l); this.lights.push(l); return l; }
  aimLight(l, p, t, i) { l.position.copy(p); l.lookAt(t); l.intensity = i; }
  setCam({ p, t, fov = 30, roll = 0, focus, ap = 0 }) { this.shot = { p, t, fov, roll, focus: focus ?? p.distanceTo(t), ap }; }
  blit(mat, target) { this.quad.material = mat; this.R.setRenderTarget(target); this.R.render(this.quad, this.quadCam); }
  // film: { update(stage, t), caption(ctx, t) }
  frame(film, f, fps, N) {
    const R = this.R; R.setRenderTarget(this.rAcc); R.setClearColor(0, 0); R.clear();
    const shutter = .55;
    for (let s = 0; s < N; s++) {
      const k = (s + .5) / N, t = Math.max(0, (f + (k - .5) * shutter) / fps);
      const sd = (s * .61803398875) % 1; this.seed = sd;
      film.update(this, t);
      const c = this.cam, S = this.shot; c.fov = S.fov; c.position.copy(S.p); c.up.set(0, 1, 0); c.lookAt(S.t); c.rotateZ(S.roll);
      const jx = ((s * .7548776662 + .5) % 1) - .5, jy = ((s * .5698402910 + .5) % 1) - .5;
      const ang = s * 2.399963, rad = Math.sqrt((s + .5) / N) * S.ap, ox = Math.cos(ang) * rad, oy = Math.sin(ang) * rad;
      c.updateMatrixWorld(); const X = V().setFromMatrixColumn(c.matrixWorld, 0), Y = V().setFromMatrixColumn(c.matrixWorld, 1);
      c.position.addScaledVector(X, ox).addScaledVector(Y, oy); c.updateProjectionMatrix();
      const P = c.projectionMatrix.elements, top = 1 / P[5], right = 1 / P[0];
      P[8] = 2 * jx / this.w - ox / S.focus / right; P[9] = 2 * jy / this.h - oy / S.focus / top; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
      // mirrored camera for the wet floor
      const v = this.vcam, q = c.getWorldQuaternion(new THREE.Quaternion()), fw = V(0, 0, -1).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q);
      v.position.set(c.position.x, -c.position.y, c.position.z); v.up.set(-up.x, up.y, -up.z); if (up.y < 0) v.up.negate();
      v.lookAt(v.position.x + fw.x, v.position.y - fw.y, v.position.z + fw.z); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrix.elements[8] *= -1; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); v.updateMatrixWorld();
      v.up.set(0, 1, 0);
      this.fu.vpv.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); this.fu.seed.value = sd;
      this.du.t.value = t; this.du.foc.value = S.focus; this.du.ap.value = S.ap;
      this.floor.visible = false; this.bgMesh.visible = false; this.dust.visible = false; R.clippingPlanes = [this.clip]; R.setRenderTarget(this.rRefl); R.clear(); R.render(this.scene, v);
      R.clippingPlanes = []; this.floor.visible = true; this.bgMesh.visible = true; this.dust.visible = true;
      this.bgMat.uniforms.ipv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); this.bgMat.uniforms.cp.value.copy(c.position);
      R.setRenderTarget(this.rScene); R.clear(); R.render(this.scene, c);
      this.mAdd.uniforms.t.value = this.rScene.texture; this.mAdd.uniforms.k.value = 1 / N; this.blit(this.mAdd, this.rAcc);
    }
    // bloom pyramid
    let src = this.rAcc.texture, spx = new THREE.Vector2(1 / this.w, 1 / this.h);
    for (const l of this.lv) { this.mDown.uniforms.t.value = src; this.mDown.uniforms.px.value = spx; this.blit(this.mDown, l.d); src = l.d.texture; spx = l.px; }
    for (let i = this.lv.length - 2; i >= 0; i--) { const l = this.lv[i]; this.mUp.uniforms.t.value = i === this.lv.length - 2 ? this.lv[i + 1].d.texture : this.lv[i + 1].u.texture; this.mUp.uniforms.b.value = l.d.texture; this.mUp.uniforms.px.value = this.lv[i + 1].px; this.mUp.uniforms.k.value = .62; this.blit(this.mUp, l.u); }
    this.ctx.clearRect(0, 0, this.w, this.h); this.ctx.save(); this.ctx.scale(this.h / 1080, this.h / 1080); film.caption?.(this.ctx, f / fps); this.ctx.restore(); this.tText.needsUpdate = true;
    const o = this.mOut.uniforms; o.a.value = this.rAcc.texture; o.b.value = this.lv[0].u.texture; o.seed.value = f % 997; o.fade.value = film.fade ? film.fade(f / fps) : 1;
    this.blit(this.mOut, null);
  }
}

// ---- wordmark shared by both films -----------------------------------------
export function wordmark(stage, geo) {
  const g = new THREE.Group(), L = geo.letters.map(l => {
    const m = glassMaterial({ base: 0xdfe6ff, rough: .4, a: 0xffffff, b: 0xffffff, edge: 0xffffff }); m.u.uEdgeAmt.value = 0; const o = new THREE.Mesh(extrude(l, { depth: .22, bevel: .014, center: true, seg: 2 }), m); o.c = l.c; g.add(o); return o; });
  g.update = (t, t0) => L.forEach((o, i) => {   // letters unfold from behind the mark like opening doors
    const k = t - t0 - i * .055, e = out(k / .75, 4), sw = spring(k, 1.1, 5.2);
    o.visible = k > 0; o.position.set(mix(-.1, o.c[0], e), o.c[1] + .10 * ring(k, 1.3, 5), mix(-.9, 0, e * e * e)); o.rotation.y = mix(-1.75, 0, sw);
    o.material.u.uGlow.value = .86 * smooth(k / .5); });
  return g;
}
// lowest point of the logo outline after rotating by a: keeps the character standing on the floor
export const lowest = (outline, a) => { const s = Math.sin(a), c = Math.cos(a); let m = 9; for (const [x, y] of outline) m = Math.min(m, x * s + y * c); return m; };
