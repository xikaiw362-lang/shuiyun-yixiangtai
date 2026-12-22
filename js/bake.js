// 天光烘焙：从球面上百余个方向各渲染一张深度图，逐顶点累计「看得见多少天」。
// 算两遍：合拢(板壁屋面俱在)与敞开(剖视)，运行时按剖开程度混合。
import * as THREE from 'three';

export async function bakeAO(renderer, scene, meshes, { dirs = 144, size = 2048, center = new THREE.Vector3(0, 17, 0), radius = 27, onProgress = () => {}, budget = 12 } = {}) {
  const gl = renderer.getContext(), full = !!gl.getExtension('EXT_float_blend') && !!gl.getExtension('EXT_color_buffer_float');
  const W = 2048; let N = 0; for (const m of meshes) { m.userData.base = N; N += m.geometry.attributes.position.count; } const H = Math.ceil(N / W);
  const type = full ? THREE.FloatType : THREE.HalfFloatType;
  const depthRT = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
  const cam = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0, radius * 2);
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const pm = new THREE.ShaderMaterial({
    uniforms: { uD: { value: depthRT.depthTexture }, uVP: { value: new THREE.Matrix4() }, uM: { value: new THREE.Matrix4() }, uDir: { value: new THREE.Vector3() }, uW: { value: 1 }, uBase: { value: 0 }, uH: { value: H } },
    vertexShader: /* glsl */`uniform highp sampler2D uD; uniform mat4 uVP,uM; uniform vec3 uDir; uniform float uW,uH; uniform int uBase; varying vec2 vR;
      void main(){ int id=gl_VertexID+uBase; vec2 px=vec2(float(id%${W})+.5,float(id/${W})+.5); gl_Position=vec4(px/vec2(${W}.,uH)*2.-1.,0.,1.); gl_PointSize=1.;
        vec3 n=normalize(mat3(uM)*normal); vec4 wp=uM*vec4(position,1.); wp.xyz+=n*.035+uDir*.03; vec4 c=uVP*wp; vec3 q=c.xyz*.5+.5;
        float d=dot(n,uDir), k=max(d,0.)*uW; float vis=0.; if(k>0.){ vis=q.z<textureLod(uD,q.xy,0.).r+.0009?1.:0.; } vR=vec2(k*vis,k); }`,
    fragmentShader: 'varying vec2 vR; void main(){ gl_FragColor=vec4(vR,0.,1.); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true,
  });
  const pts = meshes.map(m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); g.setAttribute('normal', m.geometry.attributes.normal); const p = new THREE.Points(g, pm); p.frustumCulled = false; p.matrixAutoUpdate = false; m.updateWorldMatrix(true, false); p.userData.m = m; p.onBeforeRender = () => { pm.uniforms.uM.value.copy(m.matrixWorld); pm.uniforms.uBase.value = m.userData.base; pm.uniformsNeedUpdate = true; }; return p; });
  const ps = new THREE.Scene(); ps.add(...pts); const pc = new THREE.Camera();
  const vis0 = new Map(); scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) vis0.set(o, o.visible); });
  const set = new Set(meshes), auto = renderer.autoClear, sh = renderer.shadowMap.enabled, bg = scene.background; renderer.shadowMap.enabled = false; scene.background = null;
  const D = []; for (let i = 0; i < dirs; i++) { const y = 1 - 1.62 * (i + .5) / dirs, r = Math.sqrt(1 - y * y), a = i * 2.399963; D.push([new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)), y > 0 ? .5 + .5 * y : .3 * (1 + y)]); }
  const buf = new Float32Array(W * H * 4); let done = 0; const total = dirs * 2;
  for (let pass = 0; pass < 2; pass++) {
    const acc = new THREE.WebGLRenderTarget(W, H, { type, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    renderer.setRenderTarget(acc); renderer.setClearColor(0, 0); renderer.clear();
    let t0 = performance.now();
    for (const [d, w] of D) {
      for (const [o] of vis0) { const p = o.userData.part; o.visible = set.has(o) && !(pass && p.shell) && !(d.y < .02 && (p.name === 'plinth')) && !(d.y < .02 && o.userData.kind === 'water'); }
      cam.position.copy(center).addScaledVector(d, radius); cam.up.set(Math.abs(d.y) > .95 ? 1 : 0, Math.abs(d.y) > .95 ? 0 : 1, 0); cam.lookAt(center); cam.updateMatrixWorld();
      scene.overrideMaterial = depthMat; renderer.autoClear = true; renderer.setRenderTarget(depthRT); renderer.render(scene, cam); scene.overrideMaterial = null;
      pm.uniforms.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); pm.uniforms.uDir.value.copy(d); pm.uniforms.uW.value = w * 3 / dirs;
      renderer.autoClear = false; renderer.setRenderTarget(acc); renderer.render(ps, pc);
      done++; if (performance.now() - t0 > budget) { gl.flush(); onProgress(done / total); renderer.setRenderTarget(null); await new Promise(r => { let k = 0; const f = () => { if (!k++) r(); }; requestAnimationFrame(f); setTimeout(f, 60); }); t0 = performance.now(); }
    }
    if (full) renderer.readRenderTargetPixels(acc, 0, 0, W, H, buf); else { const hb = new Uint16Array(W * H * 4); renderer.readRenderTargetPixels(acc, 0, 0, W, H, hb); for (let i = 0; i < hb.length; i++) buf[i] = THREE.DataUtils.fromHalfFloat(hb[i]); }
    for (const m of meshes) { const a = m.geometry.attributes.aAO, b = m.userData.base; for (let i = 0; i < a.count; i++) { const k = (b + i) * 4, v = buf[k + 1] > 0 ? buf[k] / buf[k + 1] : 0; a.array[i * 4 + pass] = Math.min(255, (.05 + .95 * v) * 255); } a.needsUpdate = true; }
    acc.dispose();
  }
  for (const [o, v] of vis0) o.visible = v;
  renderer.setRenderTarget(null); renderer.autoClear = auto; renderer.shadowMap.enabled = sh; scene.background = bg; depthRT.depthTexture.dispose(); depthRT.dispose(); depthMat.dispose(); pm.dispose(); onProgress(1);
}
