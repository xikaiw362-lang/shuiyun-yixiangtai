// 舞台：天色随太阳高度变化，天青釉水盘与倒影，景深、泛光、调色。
import * as THREE from 'three';
import { ENV, NOISE } from './materials.js';
import { LAT } from './astro.js';
import { decodeStars } from './stars.js';

const C = h => new THREE.Color(h);
// 太阳高度(度) → 天顶、地平(晨/昏)、下方、日光、天光、灯火
const KEYS = [
  { h: -16, top: '#061319', am: '#12333e', pm: '#12333e', low: '#0a1f26', dir: '#9fc2da', di: 2.1, sky: '#35687e', si: 1.9, gnd: '#142c30', lamp: 1 },
  { h: -7, top: '#173c49', am: '#8d8480', pm: '#a87a66', low: '#214a52', dir: '#8fb0c4', di: .12, sky: '#527f8e', si: 2.3, gnd: '#2c4a4a', lamp: 1 },
  { h: 0, top: '#4d8389', am: '#e2b7a0', pm: '#e99c70', low: '#5d8e8d', dir: '#ff8a4a', di: 1.5, sky: '#93b2b4', si: 2.35, gnd: '#8a8272', lamp: .8 },
  { h: 8, top: '#6fa7a1', am: '#dcd2b8', pm: '#e8c99e', low: '#7fb0a7', dir: '#ffbd7d', di: 4.1, sky: '#9cc6c2', si: 1.45, gnd: '#8b8468', lamp: .1 },
  { h: 26, top: '#63a097', am: '#b3d2c4', pm: '#b8d2c0', low: '#86b8ac', dir: '#ffeccc', di: 5.0, sky: '#b0d6d1', si: 1.5, gnd: '#93906f', lamp: 0 },
].map(k => { for (const n of ['top', 'am', 'pm', 'low', 'dir', 'sky', 'gnd']) k[n] = C(k[n]); return k; });

const mixc = (a, b, t, o) => o.copy(a).lerp(b, t);
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Stage {
  constructor(canvas, { tier }) {
    this.tier = tier; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(28, 1, 1, 700); this.mir = new THREE.PerspectiveCamera();
    // 供金属反射的静态环境：柔箱与地平亮带
    { const s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 20), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; float bx(vec3 n,vec3 c,float a,float b){ float k=dot(n,normalize(c)); return smoothstep(a,b,k); }
      void main(){ vec3 n=normalize(d); float v=mix(.26,.95,smoothstep(-.1,.75,n.y)); v+=.75*exp(-abs(n.y-.06)*7.); v=mix(.2,v,smoothstep(-.35,.02,n.y)); v+=bx(n,vec3(-.6,.55,.7),.86,.93)*5.5+bx(n,vec3(.85,.35,.1),.93,.97)*3.2+bx(n,vec3(.1,.5,-.9),.94,.98)*2.4; v*=mix(1.,.45,smoothstep(.0,.1,abs(sin(atan(n.z,n.x)*3.))*.0)); gl_FragColor=vec4(vec3(v),1.); }` });
      s.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(r); this.env = p.fromScene(s, .02).texture; }
    // 天穹
    this.bg = { uTop: { value: C('#000') }, uHor: { value: C('#000') }, uLow: { value: C('#000') }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uGlow: { value: C('#000') } };
    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ uniforms: this.bg, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uTop,uHor,uLow,uSun,uGlow; varying vec3 d; ${NOISE} void main(){ vec3 n=normalize(d); vec3 c=mix(uHor,uTop,pow(smoothstep(-.02,.62,n.y),.8)); c=mix(c,uLow,smoothstep(.02,-.3,n.y)); float a=max(dot(normalize(vec3(n.x,0.,n.z)+1e-4),normalize(vec3(uSun.x,0.,uSun.z)+1e-4)),0.); c+=uGlow*pow(a,3.)*exp(-abs(n.y)*6.); c+=(ign(gl_FragCoord.xy)-.5)/255.; gl_FragColor=vec4(c,1.); }` }));
    dome.renderOrder = -10; dome.frustumCulled = false; this.scene.add(dome);
    // 真实星空
    { const { stars, segs } = decodeStars(), D = Math.PI / 180, R = 380, P = s => { const a = s[0] * D, d = s[1] * D; return [Math.cos(d) * Math.sin(a) * R, Math.sin(d) * R, Math.cos(d) * Math.cos(a) * R]; };
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(stars.flatMap(P), 3)); g.setAttribute('mag', new THREE.Float32BufferAttribute(stars.map(s => s[2]), 1));
      this.starU = { uA: { value: 0 }, uPx: { value: 1 }, uT: { value: 0 } }; const vs = 'varying float vA; uniform float uA;';
      const pt = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float mag; uniform float uPx,uT; ${vs} void main(){ vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; float tw=.82+.18*sin(uT*2.1+mag*7.+position.x*.3); vA=uA*tw*pow(.66,mag)*2.6*mix(.3,1.,smoothstep(-170.,30.,w.y)); gl_PointSize=uPx*(8.6-mag*1.35); }`, fragmentShader: 'varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float r=length(p)*2.; float a=exp(-r*r*7.)+.35*exp(-r*r*2.)*(1.-r); gl_FragColor=vec4(vec3(.86,.95,1.)*vA*max(a,0.),1.); }' }));
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(segs.flatMap(([i, j]) => [...P(stars[i]), ...P(stars[j])]), 3)); const ln = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: this.starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `${vs} void main(){ vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; vA=uA*mix(.25,1.,smoothstep(-170.,40.,w.y)); }`, fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(vec3(.35,.6,.66)*vA*.34,1.); }' }));
      this.firm = new THREE.Group(); this.firmIn = new THREE.Group(); this.firmIn.add(pt, ln); this.firm.add(this.firmIn); this.firm.rotation.x = LAT - Math.PI / 2; pt.frustumCulled = ln.frustumCulled = false; pt.renderOrder = ln.renderOrder = -9; this.scene.add(this.firm); }
    // 日月之光与天光
    const s = this.sun = new THREE.DirectionalLight('#fff', 3); s.castShadow = true; const sz = tier > 1 ? 4096 : 2048; s.shadow.mapSize.set(sz, sz); Object.assign(s.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: 1, far: 120 }); s.shadow.normalBias = .045; s.shadow.bias = -.0002; s.shadow.radius = sz / 460; s.target.position.set(0, 16, 0); this.scene.add(s, s.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1); this.scene.add(this.hemi);
    this.lamps = [[0, 16.3, 8.6, 30, 11], [0, 9.6, 1.4, 34, 13], [-2.5, 11.5, -7.8, 32, 14], [0, 28, 0, 34, 16], [0, 7.2, 14.6, 22, 15]].map(([x, y, z, i, d]) => { const l = new THREE.PointLight('#ff9d4d', 0, d, 1.6); l.position.set(x, y, z); l.userData.i = i; this.scene.add(l); return l; });
    this._pool(); this._post(); this.sunV = new THREE.Vector3(0, 1, 0); this.pal = {}; this.frame = 0; this.lastSun = new THREE.Vector3();
  }
  _pool() {
    const mir = this.mirRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.tier > 1 ? 2 : 0 });
    this.poolU = { uMir: { value: mir.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uMirOn: { value: this.tier > 0 ? 1 : 0 }, uFar: { value: C('#fff') }, uGl: { value: C('#7fb0a3') }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: C('#fff') } };
    const glaze = /* glsl */`
      vec2 vor(vec2 x){ vec2 n=floor(x),f=fract(x),mr=vec2(0.); float md=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=h33(vec3(n+g,3.7)).xy,r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;} } float me=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=h33(vec3(n+g,3.7)).xy,r=g+o-f; if(dot(mr-r,mr-r)>.0001) me=min(me,dot(.5*(mr+r),normalize(r-mr))); } return vec2(me,md); }
      vec3 glz(vec2 p,vec3 base){ vec2 q=p+vec2(vn(vec3(p*.35,1.)),vn(vec3(p*.35,5.)))*1.3; float a=vor(q*.42).x/.42,b=vor(q*1.15+9.).x/1.15,w=max(fwidth(p.x),fwidth(p.y)); float l=1.-smoothstep(.012,.03+w*1.2,a), l2=1.-smoothstep(.006,.016+w*1.2,b); float k=clamp(.028/(w+.01),0.,1.); vec3 c=base*(.88+.22*vn(vec3(p*.12,2.))); c=mix(c,vec3(.17,.13,.085),l*.42*k); return mix(c,vec3(.2,.17,.12),l2*.17*k); }`;
    const patch = (m, water) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.poolU, ENV); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMir; uniform vec2 uRes; uniform float uTime,uMirOn; uniform vec3 uFar,uGl,uSunD,uSunC,uEnvHi,uEnvLo; varying vec3 vWP; ${NOISE} ${glaze}`)
        .replace('#include <color_fragment>', water ? `
          vec2 rp=vWP.xz; float ed=max(abs(rp.x),abs(rp.y))-12.3; vec3 wn=vec3(vn(vec3(rp*1.1,uTime*.35))-.5,0.,vn(vec3(rp*1.1+31.,uTime*.35))-.5)*.5+vec3(vn(vec3(rp*3.1,uTime*.7+4.))-.5,0.,vn(vec3(rp*3.1+17.,uTime*.7))-.5)*.28; wn.xz+=normalize(rp+1e-3)*sin(ed*5.-uTime*2.2)*exp(-max(ed,0.)*.8)*.18;
          float depth=.5; diffuseColor.rgb=glz(rp+wn.xz*.28,uGl)*mix(.86,.6,smoothstep(24.,12.,length(rp))); float con=smoothstep(3.4,0.,max(ed,0.)); diffuseColor.rgb*=1.-.5*con*con;`
          : `float rr0=length(vWP.xz); diffuseColor.rgb=glz(vec2(atan(vWP.x,vWP.z)*22.,vWP.y*1.4+rr0),uGl); float lip=smoothstep(.95,1.22,vWP.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.25,.19),lip*.55);`)
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance*=0.; { vec3 rd=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); radiance*=mix(uEnvLo,uEnvHi,smoothstep(-.35,.45,rd.y)); }')
        .replace('#include <opaque_fragment>', water ? `
          { vec3 V=normalize(cameraPosition-vWP), N=normalize(vec3(wn.x*.09,1.,wn.z*.09)); float F=.045+.955*pow(1.-max(dot(N,V),0.),4.2); vec2 uv=gl_FragCoord.xy/uRes; uv.y=1.-uv.y; uv+=wn.xz*vec2(.016,.05); vec3 rf=mix(uFar,texture2D(uMir,clamp(uv,.002,.998)).rgb,uMirOn); outgoingLight=mix(outgoingLight,rf,clamp(F*1.25,0.,.92)); vec3 Hh=normalize(V+uSunD); outgoingLight+=uSunC*pow(max(dot(normalize(vec3(wn.x*.35,1.,wn.z*.35)),Hh),0.),420.)*1.1; }
          #include <opaque_fragment>` : '#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'pool' + water; return m; };
    const pool = this.pool = new THREE.Mesh(new THREE.CircleGeometry(25.3, 128), patch(new THREE.MeshStandardMaterial({ roughness: 1, envMap: null }), true)); pool.rotation.x = -Math.PI / 2; pool.position.y = .02; pool.receiveShadow = true;
    const pr = [[0, -2.4], [15.5, -2.4], [15.9, -3.1], [16.7, -3.1], [17.1, -2.3], [21, -1.5], [24.4, -.45], [26.1, .55], [26.7, 1.12], [26.72, 1.26], [26.6, 1.33], [26.4, 1.28], [26.0, .92], [25.1, -.05], [24, -.4]].map(p => new THREE.Vector2(...p));
    const dish = this.dish = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(120), 160), patch(new THREE.MeshStandardMaterial({ roughness: .27, envMap: this.env, side: THREE.DoubleSide }), false)); dish.receiveShadow = true;
    const sc = document.createElement('canvas'); sc.width = sc.height = 256; const g = sc.getContext('2d'), gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.42, 'rgba(0,0,0,.4)'); gr.addColorStop(.7, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const sd = this.blob = new THREE.Mesh(new THREE.PlaneGeometry(92, 92), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), color: '#04110f', transparent: true, depthWrite: false })); sd.rotation.x = -Math.PI / 2; sd.position.y = -3.12; sd.renderOrder = -5;
    this.scene.add(dish, pool, sd);
  }
  _post() {
    const H = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.tier > 0 ? 4 : 2, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.half = new THREE.WebGLRenderTarget(4, 4, H); this.dof = new THREE.WebGLRenderTarget(4, 4, H); this.bl = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, H));
    const mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: 'varying vec2 vUv;' + f, depthTest: false, depthWrite: false });
    const U = this.U = { tC: { value: null }, tD: { value: this.main.depthTexture }, uNF: { value: new THREE.Vector2(1, 700) }, uFocus: { value: 60 }, uAp: { value: 0 }, uPx: { value: new THREE.Vector2() } };
    const coc = 'uniform sampler2D tD; uniform vec2 uNF; uniform float uFocus,uAp; float lz(vec2 u){ float d=texture2D(tD,u).r; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); } float coc(vec2 u){ if(texture2D(tD,u).r>.999999) return 0.; float z=lz(u); return clamp((z-uFocus)/z*uAp,-1.,1.); }';
    this.mHalf = mk({ ...U, tC: { value: this.main.texture } }, `uniform sampler2D tC; ${coc} void main(){ vec3 c=min(texture2D(tC,vUv).rgb,vec3(12.)); gl_FragColor=vec4(c,coc(vUv)); }`);
    this.mDof = mk({ tC: { value: this.half.texture }, uPx: U.uPx, uR: { value: 13 } }, `uniform sampler2D tC; uniform vec2 uPx; uniform float uR; void main(){ vec4 c=texture2D(tC,vUv); float cc=abs(c.a); vec3 s=c.rgb; float w=1.; float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; for(int i=1;i<30;i++){ float r=sqrt(float(i)/30.),a=float(i)*2.39996+an; vec4 q=texture2D(tC,vUv+vec2(cos(a),sin(a))*r*uR*uPx); float k=q.a<0.||q.a<c.a?abs(q.a):min(abs(q.a),cc*1.6); k=smoothstep(r-.15,r+.1,k*1.05); s+=q.rgb*k; w+=k; } gl_FragColor=vec4(s/w,c.a); }`);
    this.mBr = mk({ tC: { value: this.half.texture }, uTh: { value: 1.05 } }, 'uniform sampler2D tC; uniform float uTh; void main(){ vec3 c=texture2D(tC,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(uTh,uTh+1.4,l),1.); }');
    this.mBl = mk({ tC: { value: null }, uPx: { value: new THREE.Vector2() } }, 'uniform sampler2D tC; uniform vec2 uPx; void main(){ vec3 s=texture2D(tC,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?1.:-1.,i%2==0?1.:-1.); s+=texture2D(tC,vUv+o*uPx).rgb*2.+texture2D(tC,vUv+vec2(o.x,0.)*uPx*1.6).rgb*.5+texture2D(tC,vUv+vec2(0.,o.y)*uPx*1.6).rgb*.5; } gl_FragColor=vec4(s/16.,1.); }');
    this.mUp = mk({ tC: { value: null }, uPx: { value: new THREE.Vector2() } }, 'uniform sampler2D tC; uniform vec2 uPx; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?1.:-1.,i%2==0?1.:-1.); s+=texture2D(tC,vUv+o*uPx).rgb; } gl_FragColor=vec4(s*.25,1.); }'); this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
    this.fin = { tC: { value: this.main.texture }, tB: { value: this.bl[0].texture }, tF: { value: this.dof.texture }, uT: { value: 0 }, uExp: { value: 1 }, uBloom: { value: .5 }, uNight: { value: 0 }, uDof: { value: 0 }, uAsp: { value: 1 }, uNF: U.uNF, uFocus: U.uFocus, uAp: U.uAp, tD: U.tD };
    this.mFin = mk(this.fin, `uniform sampler2D tC,tB,tF; uniform float uT,uExp,uBloom,uNight,uDof,uAsp; ${coc}
      vec3 tone(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c=texture2D(tC,vUv).rgb; if(uDof>.5){ vec4 b=texture2D(tF,vUv); float k=max(abs(coc(vUv)),b.a<0.?-b.a:0.); c=mix(c,b.rgb,smoothstep(.05,.3,k)); }
        c+=texture2D(tB,vUv).rgb*uBloom; c*=uExp; vec3 t=tone(c); // 逐通道与保色相混合，免得朱漆发荧
        float L=dot(c,vec3(.2126,.7152,.0722)); vec3 t2=c/(L+1e-4)*tone(vec3(L)); t=mix(t,clamp(t2,0.,1.),.35);
        float g=dot(t,vec3(.2126,.7152,.0722)); t=mix(vec3(g),t,mix(.93,.9,uNight)); t+=vec3(-.006,.004,.006)*(1.-g)*(1.-g); t=mix(t,t*t*(3.-2.*t),.18);
        vec2 q=(vUv-.5)*vec2(min(uAsp,1.4),1.); t*=1.-.32*smoothstep(.35,1.05,length(q)*1.25);
        t=pow(max(t,0.),vec3(1./2.2)); t+=(h12(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018; gl_FragColor=vec4(t,1.); }`);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mFin); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
  }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  resize(w, h, dpr) {
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * dpr)), H = Math.max(2, Math.floor(h * dpr)); this.W = W; this.H = H;
    this.main.setSize(W, H); this.half.setSize(W >> 1, H >> 1); this.dof.setSize(W >> 1, H >> 1); let a = W >> 1, b = H >> 1; for (const t of this.bl) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b); }
    this.mirRT.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); this.poolU.uRes.value.set(W, H); this.U.uPx.value.set(2 / W, 2 / H); this.mDof.uniforms.uR.value = H / 95; this.fin.uAsp.value = w / h; this.starU.uPx.value = dpr * Math.min(1.25, Math.max(.8, h / 900)); this.cam.aspect = w / h;
  }
  // dir: 太阳方向(单位向量)
  setSun(dir, morning) {
    const alt = Math.asin(dir[1]) * 180 / Math.PI; let i = 0; while (i < KEYS.length - 2 && alt > KEYS[i + 1].h) i++; const a = KEYS[i], b = KEYS[i + 1], t = THREE.MathUtils.smoothstep(alt, a.h, b.h), P = this.pal, am = morning;
    for (const k of ['top', 'low', 'dir', 'sky', 'gnd']) mixc(a[k], b[k], t, P[k] ||= new THREE.Color()); P.hor ||= new THREE.Color(); P._a ||= new THREE.Color(); P._b ||= new THREE.Color(); mixc(a.pm, a.am, am, P._a); mixc(b.pm, b.am, am, P._b); mixc(P._a, P._b, t, P.hor);
    const L = (x, y) => x + (y - x) * t; P.lamp = L(a.lamp, b.lamp); P.night = THREE.MathUtils.smoothstep(-alt, 1, 11); P.alt = alt;
    const moon = alt < -7, v = this.sunV; if (moon) v.set(-dir[0], -dir[1], -dir[2]); else v.set(...dir); if (moon) v.z = Math.abs(v.z) + .25; v.y = Math.max(v.y, moon ? .3 : .045); v.normalize();
    this.sun.color.copy(P.dir); this.sun.intensity = L(a.di, b.di) * (moon ? THREE.MathUtils.smoothstep(-alt, 7, 16) : 1) * (moon ? 1 : THREE.MathUtils.smoothstep(alt, -4, 1.5)); this.sun.position.copy(this.sun.target.position).addScaledVector(v, 60);
    this.hemi.color.copy(P.sky); this.hemi.groundColor.copy(P.gnd); this.hemi.intensity = L(a.si, b.si);
    this.bg.uTop.value.copy(P.top); this.bg.uHor.value.copy(P.hor); this.bg.uLow.value.copy(P.low); this.bg.uSun.value.set(...dir); const gl = Math.exp(-(((alt - 1) / 7) ** 2)); this.bg.uGlow.value.setRGB(.55, .2, .06).multiplyScalar(gl * .7);
    ENV.uEnvHi.value.copy(P.sky).lerp(P.hor, .35).multiplyScalar(1.05 + .35 * P.lamp * .2); ENV.uEnvLo.value.copy(P.gnd).multiplyScalar(.55); ENV.uEnvHi.value.addScaledColor?.(P.dir, .1); { const e = ENV.uEnvHi.value, k = Math.min(1, this.sun.intensity * .09); e.r += P.dir.r * k; e.g += P.dir.g * k; e.b += P.dir.b * k; }
    ENV.uLamp.value = P.lamp * 1.9; for (const l of this.lamps) l.intensity = l.userData.i * Math.max(P.lamp, l.userData.day || 0) * (l.userData.on ?? 1);
    this.poolU.uFar.value.copy(P.hor).lerp(P.top, .3); this.poolU.uSunD.value.copy(v); this.poolU.uSunC.value.copy(P.dir).multiplyScalar(this.sun.intensity * .5); this.starU.uA.value = P.night; this.fin.uNight.value = P.night; this.fin.uExp.value = 1.13 + .42 * P.night; this.fin.uBloom.value = .3 + .45 * P.night; this.blob.material.opacity = .75;
    if (this.lastSun.distanceToSquared(v) > 2e-5) { this.lastSun.copy(v); this.dirty = true; }
  }
  render(time, dt) {
    const { r, scene, cam } = this; this.frame++; ENV.uTime.value = time; this.starU.uT.value = time; this.fin.uT.value = time; r.info.reset(); this.dome.position.copy(cam.position); this.firm.position.copy(cam.position); this.firm.position.y -= 0;
    if (this.dirty || this.frame % (this.tier > 1 ? 2 : 4) === 0) { r.shadowMap.needsUpdate = true; this.dirty = false; }
    if (this.tier > 0 && cam.position.y > .5 && this.poolVis !== false && (this.tier > 1 || this.frame % 2)) { // 盘中倒影
      const m = this.mir, L = .02; m.fov = cam.fov; m.aspect = cam.aspect; m.near = cam.near; m.far = cam.far; m.position.set(cam.position.x, 2 * L - cam.position.y, cam.position.z); const d = new THREE.Vector3(); cam.getWorldDirection(d); d.y *= -1; m.up.set(0, 1, 0); m.lookAt(m.position.clone().add(d)); m.updateMatrixWorld(); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrix.elements[9] *= -1; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      this.pool.visible = this.dish.visible = this.blob.visible = false; this.firm.position.copy(m.position); this.dome.position.copy(m.position); r.setRenderTarget(this.mirRT); r.clear(); r.render(scene, m); this.pool.visible = this.dish.visible = this.blob.visible = true; this.dome.position.copy(cam.position); this.firm.position.copy(cam.position); }
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); this.tris = r.info.render.triangles;
    const dof = this.U.uAp.value > .02 && this.tier > 0; this.fin.uDof.value = dof ? 1 : 0; this.U.uNF.value.set(cam.near, cam.far); this.pass(this.mHalf, this.half); if (dof) this.pass(this.mDof, this.dof);
    this.pass(this.mBr, this.bl[0]); for (let i = 1; i < 5; i++) { this.mBl.uniforms.tC.value = this.bl[i - 1].texture; this.mBl.uniforms.uPx.value.set(1 / this.bl[i - 1].width, 1 / this.bl[i - 1].height); this.pass(this.mBl, this.bl[i]); }
    r.autoClear = false; for (let i = 4; i > 0; i--) { this.mUp.uniforms.tC.value = this.bl[i].texture; this.mUp.uniforms.uPx.value.set(.75 / this.bl[i].width, .75 / this.bl[i].height); this.pass(this.mUp, this.bl[i - 1]); } r.autoClear = true;
    this.pass(this.mFin, null); void dt;
  }
}
