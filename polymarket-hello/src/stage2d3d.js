// Mixed 2D (canvas) + 3D (WebGL) film stage with sub-frame accumulation. Used by src/mark.js
import { THREE, V } from './engine.js';
const FS = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Stage2 {
  constructor(canvas, w, h) {
    this.w = w; this.h = h;
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    R.setPixelRatio(1); R.setSize(w, h, false); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.autoClear = false;
    this.cam = new THREE.PerspectiveCamera(24, w / h, .05, 200);
    const rt = (w, h, depth = false) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.r3 = rt(w, h, true); this.rAcc = rt(w, h);
    this.lv = []; for (let i = 0, a = w >> 1, b = h >> 1; i < 7; i++, a = Math.max(2, a >> 1), b = Math.max(2, b >> 1)) this.lv.push({ d: rt(a, b), u: rt(a, b), px: new THREE.Vector2(1 / a, 1 / b) });
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    const pass = (f, u, blend) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'varying vec2 vUv;\n' + f, uniforms: u, depthTest: false, depthWrite: false, blending: blend || THREE.NoBlending, transparent: !!blend });
    this.c2 = document.createElement('canvas'); this.c2.width = w; this.c2.height = h; this.ctx = this.c2.getContext('2d');
    this.t2 = new THREE.CanvasTexture(this.c2); this.t2.minFilter = THREE.LinearFilter; this.t2.generateMipmaps = false; this.t2.colorSpace = THREE.NoColorSpace; this.t2.premultiplyAlpha = true;
    const I = v => ({ value: v });
    // bg <- 2D (under) <- 3D <- 2D (over)
    this.mAdd = pass(`uniform sampler2D a,b; uniform vec3 bg; uniform float k,has3,has2,over; vec3 L(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
      void main(){ vec3 c=bg; vec4 g=has3>.5?texture2D(a,vUv):vec4(0.); vec4 t=has2>.5?texture2D(b,vUv):vec4(0.); t.rgb=L(t.rgb/max(t.a,1e-4))*t.a;
        if(over<.5)c=t.rgb+c*(1.-t.a); c=min(g.rgb,vec3(30.))+c*(1.-clamp(g.a,0.,1.)); if(over>.5)c=t.rgb+c*(1.-t.a); gl_FragColor=vec4(c*k,1.); }`,
      { a: I(this.r3.texture), b: I(this.t2), bg: I(new THREE.Color()), k: I(1), has3: I(0), has2: I(0), over: I(0) }, THREE.CustomBlending);
    this.mAdd.blendSrc = THREE.OneFactor; this.mAdd.blendDst = THREE.OneFactor;
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.;
      c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv-px).rgb; gl_FragColor=vec4(c/8.,1.);}`, { t: I(null), px: I(null) });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=vec3(0.);
      c+=texture2D(t,vUv+px*vec2(-2.,0.)).rgb+texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb+texture2D(t,vUv+px*vec2(0.,-2.)).rgb;
      c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb); gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*.66,1.);}`, { t: I(null), b: I(null), px: I(null) });
    this.mOut = pass(`uniform sampler2D a,b; uniform float bloom,seed,tone; float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      void main(){ vec3 c=texture2D(a,vUv).rgb+texture2D(b,vUv).rgb*bloom; vec3 s=mix(c,1.-.25*exp(-(c-.75)*4.),step(.75,c)); c=clamp(mix(c,s,tone),0.,1.);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h13(vec3(gl_FragCoord.xy,seed))+h13(vec3(gl_FragCoord.yx+71.,seed+9.))-1.)*.0045; gl_FragColor=vec4(c,1.);}`,
      { a: I(null), b: I(null), bloom: I(0), seed: I(0), tone: I(1) });
  }
  blit(m, t) { this.quad.material = m; this.R.setRenderTarget(t); this.R.render(this.quad, this.quadCam); }
  // film.scenes: [{ a, b, bg(t), draw2(ctx,t), scene, update(t,cam), over, bloom(t), tone }]
  frame(film, f, fps, N) {
    const R = this.R, S = film.scenes.find(s => f < Math.round(s.b * fps)) || film.scenes.at(-1); R.setRenderTarget(this.rAcc); R.setClearColor(0, 0); R.clear();
    const lo = S.a, hi = S.b - 1e-4, u = this.mAdd.uniforms, k0 = this.h / 1080;
    for (let s = 0; s < N; s++) {
      const t = Math.min(hi, Math.max(lo, (f + ((s + .5) / N - .5) * .6) / fps)); const jx = ((s * .7548776662 + .5) % 1) - .5, jy = ((s * .5698402910 + .5) % 1) - .5;
      this.seed = (s * .618034) % 1; u.has2.value = 0; u.has3.value = 0; u.over.value = S.over ? 1 : 0; u.bg.value.copy(S.bg ? S.bg(t) : this.black || (this.black = new THREE.Color(0, 0, 0)));
      if (S.update) { const c = this.cam; c.position.set(0, 0, 10); c.fov = 24; c.up.set(0, 1, 0); c.target = V(0, 0, 0); S.update(t, c, this); c.lookAt(c.target); if (c.roll) c.rotateZ(c.roll); c.roll = 0; c.updateProjectionMatrix(); c.projectionMatrix.elements[8] = 2 * jx / this.w; c.projectionMatrix.elements[9] = 2 * jy / this.h; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
        R.setRenderTarget(this.r3); R.setClearColor(0, 0); R.clear(); R.render(S.scene, c); u.has3.value = 1; }
      if (S.draw2) { const g = this.ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, this.w, this.h); g.setTransform(k0, 0, 0, k0, jx * .5, jy * .5); g.save(); S.draw2(g, t); g.restore(); this.t2.needsUpdate = true; u.has2.value = 1; }
      u.k.value = 1 / N; this.blit(this.mAdd, this.rAcc);
    }
    const bl = S.bloom ? S.bloom(f / fps) : 0;
    if (bl > 0) { let src = this.rAcc.texture, spx = new THREE.Vector2(1 / this.w, 1 / this.h);
      for (const l of this.lv) { this.mDown.uniforms.t.value = src; this.mDown.uniforms.px.value = spx; this.blit(this.mDown, l.d); src = l.d.texture; spx = l.px; }
      for (let i = this.lv.length - 2; i >= 0; i--) { const l = this.lv[i], n = this.lv[i + 1]; this.mUp.uniforms.t.value = i === this.lv.length - 2 ? n.d.texture : n.u.texture; this.mUp.uniforms.b.value = l.d.texture; this.mUp.uniforms.px.value = n.px; this.blit(this.mUp, l.u); } }
    const o = this.mOut.uniforms; o.a.value = this.rAcc.texture; o.b.value = this.lv[0].u.texture; o.bloom.value = bl; o.seed.value = f % 997; o.tone.value = S.tone ?? 0; this.blit(this.mOut, null);
  }
}

// ---- cut gem: rays are traced inside the real logo prism, facets break them up ----
export function gemMaterial(segs, H) {
  return new THREE.ShaderMaterial({ uniforms: { uS: { value: segs.map(s => new THREE.Vector4(...s)) }, uH: { value: H }, uCam: { value: V() }, uM: { value: new THREE.Matrix3() }, uSpin: { value: 0 }, uTint: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: 'varying vec3 p,n; void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `#define NS ${segs.length}
    varying vec3 p,n; uniform vec4 uS[NS]; uniform float uH,uSpin,uTint,uFlash; uniform vec3 uCam; uniform mat3 uM;
    float h1(float x){return fract(sin(x*127.1)*43758.5453);} vec2 h2(vec2 q){return fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453);}
    float cr(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
    vec3 env(vec3 o){ vec3 d=normalize(uM*o); float c=cos(uSpin),s=sin(uSpin); d.xz=mat2(c,-s,s,c)*d.xz;
      vec3 col=mix(vec3(.006,.012,.075),vec3(.03,.13,.95),smoothstep(-.7,.5,d.y+.35*d.x));
      col=mix(col,vec3(.05,.62,1.05),smoothstep(.15,.85,d.y*.7+d.x*.6)); col=mix(col,vec3(.30,.10,1.05),smoothstep(.1,.95,-d.y*.6-d.x*.65)*.8);
      col*=.25+1.15*smoothstep(-.35,.6,sin(d.x*7.+d.y*3.)*cos(d.y*5.-d.z*4.));
      float w=smoothstep(.90,.95,dot(d,normalize(vec3(.5,.75,.45))))+smoothstep(.93,.965,dot(d,normalize(vec3(-.75,.35,.55))))+smoothstep(.955,.98,dot(d,normalize(vec3(.1,-.8,.6))))+.8*smoothstep(.95,.975,dot(d,normalize(vec3(-.2,.5,-.85))))+.8*smoothstep(.95,.98,dot(d,normalize(vec3(.7,-.25,-.65))));
      return col+vec3(.72,.92,1.15)*w*2.1; }
    // irregular triangular facets
    vec3 facet(vec2 q,float sc,float am){ q*=sc; q.x+=q.y*.5; vec2 i=floor(q),f=fract(q); float t=step(1.,f.x+f.y); vec2 r=h2(i+t*37.7)-.5; return vec3(r*am*2.,0.); }
    vec3 trace(vec3 ro,vec3 rd,float ior){ vec3 col=vec3(0.),th=vec3(1.);
      for(int b=0;b<6;b++){ float tm=1e5; vec3 nn=vec3(0.); float id=-1.,par=0.;
        for(int i=0;i<NS;i++){ vec2 a=uS[i].xy,d=uS[i].zw-a; float den=cr(rd.xy,d); if(abs(den)<1e-6)continue; vec2 q=a-ro.xy; float s=cr(q,d)/den,u=cr(q,rd.xy)/den; if(s>1e-3&&s<tm&&u>=-.002&&u<=1.002){tm=s;nn=vec3(normalize(vec2(-d.y,d.x)),0.);id=float(i);par=u*length(d);} }
        float zs=(sign(rd.z)*uH-ro.z)/rd.z; vec3 h; if(zs<tm){tm=max(zs,0.);nn=vec3(0.,0.,1.);id=-1.-step(0.,rd.z);} if(tm>1e4)break; h=ro+rd*tm;
        if(dot(nn,rd)>0.)nn=-nn;
        if(id<-1.5) nn+=facet(h.xy+3.1,2.2,.10); else if(id<0.) nn+=facet(h.xy,3.4,.62); else { float k=floor(par*4.6+h1(id)*3.),z=step(0.,h.z+(h1(k+id*9.)-.5)*uH*.8); vec2 r=h2(vec2(k+z*5.,id*3.7+z*11.))-.5; nn+=vec3(nn.y,-nn.x,0.)*r.x*.9+vec3(0.,0.,r.y*1.1); }
        nn=normalize(nn); if(dot(nn,rd)>-.02)nn=normalize(nn-rd*(dot(nn,rd)+.05));
        float c=-dot(rd,nn); vec3 o=refract(rd,nn,ior); float F=1.; if(dot(o,o)>.5){ F=.05+.95*pow(1.-c*.86,5.); col+=th*(1.-F)*env(o); th*=F; } if(max(th.x,th.z)<.04)break;
        th*=exp(-tm*vec3(.55,.28,.06)); rd=reflect(rd,nn); ro=h+nn*2e-3; }
      return col+th*vec3(.02,.05,.25); }
    void main(){ vec3 N=normalize(n),v=normalize(p-uCam); if(N.z>.98)N=normalize(N+facet(p.xy+1.7,1.6,.035)); else if(N.z>.1){ vec2 r=h2(floor(p.xy*3.6))-.5; N=normalize(N+vec3(r*.35,0.)); }
      float c=max(-dot(v,N),0.),F=.045+.955*pow(1.-c,5.); vec3 st=p-N*4e-3; vec3 col;
      col.r=trace(st,refract(v,N,1./1.52),1.52).r; col.g=trace(st,refract(v,N,1./1.56),1.56).g; col.b=trace(st,refract(v,N,1./1.61),1.61).b;
      col=col*(1.-F)*1.05+env(reflect(v,N))*F*1.4; float ed=smoothstep(.10,.5,min(length(N.xy),abs(N.z))); col+=vec3(.35,.6,1.3)*ed*.10;
      col=mix(col,col*.72+vec3(.10,.16,.42)+vec3(.35)*dot(col,vec3(.3)),uTint); col+=vec3(.5,.7,1.2)*uFlash; gl_FragColor=vec4(col,1.); }` });
}
export function syncGem(mesh, cam) { mesh.updateWorldMatrix(true, false); const u = mesh.material.uniforms; cam.updateMatrixWorld(); u.uCam.value.copy(cam.position).applyMatrix4(mesh.matrixWorld.clone().invert()); u.uM.value.setFromMatrix4(mesh.matrixWorld); }

// polished metal; uSweep pushes a wave of colour across it
export const chromeMaterial = () => new THREE.ShaderMaterial({ uniforms: { uSweep: { value: -9 }, uSweep2: { value: -9 }, uRot: { value: 0 }, uDim: { value: 1 }, uCurve: { value: 1 } },
  vertexShader: 'varying vec3 w,n,o; void main(){o=position;w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: `varying vec3 w,n,o; uniform float uSweep,uSweep2,uRot,uDim,uCurve; void main(){ vec3 r=reflect(normalize(w-cameraPosition),normalize(n+uCurve*vec3(o.x*.22+o.y*.10,o.y*.42+o.x*.16,0.))); float y=r.y+.25*r.x+uRot;
    float b=smoothstep(-.9,-.15,y)*.55+.35*smoothstep(.05,.12,y)-.62*smoothstep(.18,.30,y)*smoothstep(.75,.45,y)+.55*smoothstep(.62,.95,y); b+=.5*smoothstep(.86,.97,dot(r,normalize(vec3(-.6,.5,.62)))); vec3 c=vec3(.80,.86,1.)*max(b,.02)*1.15+.02;
    float d=(o.x+o.y*.6)*.8, k=smoothstep(uSweep-.25,uSweep-.9,d)*(1.-smoothstep(uSweep2-.25,uSweep2-.9,d)); float ph=o.x*1.1-o.y*1.3+r.x*1.7+r.y*1.5; vec3 ir=mix(vec3(.02,.10,1.),vec3(.12,.75,1.1),.5+.5*sin(ph*2.1)); ir=mix(ir,vec3(.42,.22,1.1),smoothstep(.45,1.,sin(ph*1.3+2.))*.7); ir=ir*(.35+1.1*max(b,0.))+vec3(.6)*pow(max(b,0.),4.);
    c=mix(c,ir,k); float e=exp(-pow((d-uSweep+.5)*5.,2.))+exp(-pow((d-uSweep2+.5)*5.,2.)); c+=vec3(.6,.75,1.)*e*.8; gl_FragColor=vec4(c*uDim,1.); }` });

// graphic, flat-lit solid: front colour (gradient) + side colours by direction
export const solidMaterial = (A, A2, B, C) => new THREE.ShaderMaterial({ uniforms: { A: { value: A }, A2: { value: A2 }, B: { value: B }, C: { value: C }, gl: { value: -9 } },
  vertexShader: 'varying vec3 n,o; void main(){o=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 n,o; uniform vec3 A,A2,B,C; uniform float gl; void main(){ vec3 N=normalize(n); float g=clamp(o.x*.42+o.y*.3+.5,0.,1.); vec3 f=mix(A,A2,g*g*(3.-2.*g)); f+=.45*exp(-pow((o.x+o.y*.5-gl)*3.,2.)); vec3 s=mix(B,C,.5+.5*dot(N.xy,normalize(vec2(.5,.8)))); gl_FragColor=vec4(mix(s,f,smoothstep(.75,.95,N.z)),1.); }` });
