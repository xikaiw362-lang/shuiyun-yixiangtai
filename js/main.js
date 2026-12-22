// 总调度：装配、烘焙、走时、分镜、标注、漏箭。
import * as THREE from 'three';
import { COUNT, Part, V, TAU } from './kit.js';
import { makeFactory } from './materials.js';
import { buildTower } from './tower.js';
import { buildWorks, tickState, driveWorks } from './works.js';
import { buildJacks, nightWatches, drawAtlas } from './jacks.js';
import { buildSky, eqv, RG } from './sky.js';
import { Stage } from './stage.js';
import { bakeAO } from './bake.js';
import { MANSIONS } from './stars.js';
import { EPS, sky, ecl2eq, daylight, sunDir, shichen, hourName, term, lodge } from './astro.js';
import { NOTES, TAGS, fan } from './notes.js';
import { Sound } from './sound.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], D2R = Math.PI / 180, DAY = 86400;
const mod = (a, n) => ((a % n) + n) % n, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, FONT = '"Yuji Mai","Kaiti SC","STKaiti",KaiTi,"LXGW WenKai TC",serif', Q = new URLSearchParams(location.search);
const DIG = '〇一二三四五六七八九', han = n => n < 10 ? DIG[n] : n < 20 ? '十' + (n % 10 ? DIG[n % 10] : '') : n < 100 ? DIG[Math.floor(n / 10)] + '十' + (n % 10 ? DIG[n % 10] : '') : String(n);

// ———— 时 ————
const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
const wall = () => (Date.now() - midnight.getTime()) / 1000;
let off = 0, pinned = false, T = wall(), day0 = 0, dayGo = 0;
let astro, night, rise, set, sunRA, sunDec, sunLon;
function almanac() { astro = sky(new Date(midnight.getTime() + T * 1000)); [sunRA, sunDec] = ecl2eq(astro.日.lon, 0); sunLon = astro.日.lon; [rise, set] = daylight(sunDec); day0 = T; }
almanac(); night = nightWatches([rise, set]);

// ———— 文 ————
{ // 宋人记度：一度十二分，强、少、半、太、弱
  const SUF = ['', '强', '少弱', '少', '少强', '半弱', '半', '半强', '太弱', '太', '太强', '弱'];
  const gu = ({ name, deg }) => { const n = Math.round(deg * 12), r = n % 12, d = Math.floor(n / 12) + (r === 11 ? 1 : 0); return fan(name) + (d ? han(d) : '初') + '度' + SUF[r]; };
  const yr = midnight.getFullYear(), rows = [['冬至', '斗三度', 270], ['夏至', '井九度少弱', 90], ['春分', '奎初度强', 0], ['秋分', '軫七度太弱', 180]];
  $('#solstice').innerHTML = rows.map(([n, s, l]) => `<tr><th scope="row">${n}</th><td>${s}</td><td>${gu(lodge(l * D2R, MANSIONS, 1088))}</td><td>${gu(lodge(l * D2R, MANSIONS, yr))}</td></tr>`).join('');
  $('#night').textContent = han(Math.round((1 - (set - rise)) * 100));
}

// ———— 分镜 ———— az 自南向东为正(度)；box 为须入画的宽高(宋尺)
const SHOTS = [
  { id: 'cover', az: 27, el: 11, t: [0, 16.6, 0], box: [53, 45], fov: 24, ap: .16, rate: 1, water: .05 },
  { id: 'wheel', az: 207, el: 8, t: [1.3, 8.4, -4.3], box: [20, 17.6], fov: 30, ap: .3, rate: 8, N: 1, W: 1, fr: 1, inner: 1, nor: 1, open: 1, fill: 2.2, glow: .5, water: .3 },
  { id: 'escapement', az: 217, el: 7, t: [4.6, 9.75, -4.3], box: [8.6, 10.2], fov: 24, ap: .5, rate: 1, N: 1, W: 1, fr: 1, inner: 1, nor: 1, open: 1, fill: 2.4, glow: .5, water: .34 },
  { id: 'pavilion', az: 372, el: 3, t: [.1, 6.35, 10], box: [11.4, 11.8], fov: 24, ap: .4, rate: 600, fill: .4, glow: .6, ppl: 1, water: .04 },
  { id: 'globe', az: 338, el: 17, t: [0, 14.2, 5.6], box: [8, 7], fov: 26, ap: .7, rate: 1200, S: 1, pag: 1, deck: 1, arm: 1, roof: 1, open: 1, fill: .35, water: .03 },
  { id: 'armillary', az: 386, el: 5.5, t: [0, 24.5, 0], box: [15.6, 15.2], fov: 32, ap: .4, rate: 240, roof: 1, open: 0, fill: .5, water: .03 },
  { id: 'exploded', az: 417, el: 13, t: [0, 23.4, 1], box: [62, 61], fov: 22, ap: .05, rate: 60, ex: 1, E: 1, open: 1, fill: 1.5, glow: .25, water: .03 },
  { id: 'colophon', az: 387, el: 11, t: [0, 16.6, 0], box: [53, 45], fov: 24, ap: .14, rate: 1, water: .06 },
];
const NUM = ['az', 'el', 'fov', 'ap', 'N', 'W', 'E', 'S', 'pag', 'inner', 'nor', 'deck', 'arm', 'roof', 'ex', 'open', 'fill', 'water', 'fr', 'glow', 'ppl'];
for (const s of SHOTS) for (const k of NUM) s[k] ??= 0;
const secs = SHOTS.map(s => document.getElementById(s.id)), snd = new Sound();
const tall = matchMedia('(max-width:640px),(max-width:1000px) and (max-aspect-ratio:1/1)');
let W = innerWidth, H = innerHeight, narrow = tall.matches, tops = [], regs = [];
function measure() {
  W = document.documentElement.clientWidth; H = innerHeight; narrow = tall.matches; const bar = $('#bar').offsetHeight, sp = $('#spine').offsetWidth;
  tops = secs.map(s => s.getBoundingClientRect().top + scrollY); tops.push(document.documentElement.scrollHeight);
  regs = secs.map((s, i) => { // 文字之外可供画面使用的区域
    const l = s.querySelector('.leaf'), h = s.querySelector('.title');
    if (narrow) return l ? [sp + (i === 3 ? 24 : 0), 8, W - (i === 3 ? 28 : 0), H - bar - l.offsetHeight - 24] : h ? [sp, Math.min(H * .5, h.querySelector('.lede').offsetHeight + 34), W - 6, H - bar + 4] : [sp, H * .06, W, H - bar];
    let r = W - 16; if (l) r = l.getBoundingClientRect().left - 20; else if (h) r = Math.min(...[...h.children].map(c => c.getBoundingClientRect().left)) + W * .03;
    void i; return [sp + 8, 14, Math.max(r, W * .42), H - bar + (h ? 10 : -8)];
  });
}

// ———— 装配 ————
const parts = {}, base = {}, canvas = $('#view'); let stage, ready = false, bowlsUni;
const load = (k, t) => { $('#load i').style.transform = `scaleX(${Math.max(.02, k)})`; if (t) $('#load span').textContent = t; };
const breath = () => new Promise(r => { let k = 0; const f = () => { if (!k++) r(); }; requestAnimationFrame(f); setTimeout(f, 50); });

async function assemble() {
  const coarse = matchMedia('(pointer:coarse)').matches, tier = Q.has('tier') ? +Q.get('tier') : coarse || W < 700 ? 1 : 2;
  stage = new Stage(canvas, { tier }); const { scene } = stage, F = makeFactory({ env: stage.env });
  const add = o => { for (const k in o) { if (k[0] === '_') continue; parts[k] = o[k].build(F); if (!o[k].obj.parent) scene.add(o[k].obj); } };
  add(buildTower()); load(.08); await breath();
  { const o = buildWorks(), st = o.stream = new Part('stream'), w = st.m('water'); // 渴乌之水
    const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12; P.push(V(5.56 - .62 * t, 7.52 - .1 * t - .52 * t * t, -4.3)); }
    w.tint('#e6fbf6').tube(P, t => .1 - .035 * t, 9); add(o); bowlsUni = { uFade: { value: 1 }, uOpen: { value: 0 } };
    const mk = (m, kind) => { const g = m.geometry(), a = g.attributes.aAO; for (let i = 0; i < a.count; i++) { a.array[i * 4] = 140; a.array[i * 4 + 1] = 216; } const im = new THREE.InstancedMesh(g, F(kind, bowlsUni), 36); im.castShadow = kind !== 'water'; im.receiveShadow = true; im.frustumCulled = false; parts.wheel.obj.add(im); return im; };
    parts.bowls = mk(o._bowl, 'bronze'); parts.bowlWater = mk(o._bw, 'water'); }
  load(.14); await breath();
  const redraw = [];
  { const J = buildJacks(night); add(J.parts); const cv = document.createElement('canvas'); cv.width = 2016; cv.height = 576; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const dr = () => { drawAtlas(cv, J.L, FONT); tx.needsUpdate = true; }; dr(); redraw.push(dr); const m = new THREE.Mesh(J.parts._signs, new THREE.MeshStandardMaterial({ map: tx, roughness: .8 })); m.receiveShadow = true; m.userData.decal = true; parts.jacks.obj.add(m); }
  load(.2); await breath();
  { const o = buildSky(FONT); add(o); scene.add(o._eq, o._gq); parts._sky = o; redraw.push(...o._decals.map(t => () => t.userData.draw())); }
  load(.26, '推算天光'); await breath();
  if (document.fonts) { const chars = '水運儀象臺樞衡閣渾天經子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬初正刻一二三四五六七八九更籌日入昏曉出待旦' + MANSIONS.map(m => fan(m[0])).join('') + Object.keys(NOTES).map(fan).join(''); (window.__brush || Promise.resolve()).then(() => document.fonts.load(`40px "Yuji Mai"`, chars)).then(() => redraw.forEach(f => f())).catch(() => {}); }
  for (const k in parts) { const p = parts[k]; if (p instanceof Part) { p.pos0 = p.obj.position.clone(); p.fade = 1; p.par = p.obj.parent === scene; } }
  for (const k of ['_eq', '_gq']) base[k] = parts._sky[k].position.clone();
  T = wall(); driveWorks(parts, tickState(T), 0); placeSky(1);
  const meshes = []; for (const k in parts) { const p = parts[k]; if (p instanceof Part && !k.startsWith('bead') && k !== 'stream') for (const m of p.meshes) if (m.geometry.attributes.aAO) meshes.push(m); }
  const t0 = performance.now(); stage.scene.updateMatrixWorld(true);
  if (!Q.has('nobake')) await bakeAO(stage.r, scene, meshes, { dirs: Q.has('dirs') ? +Q.get('dirs') : tier > 1 ? 128 : 80, size: tier > 1 ? 2048 : 1536, onProgress: k => load(.26 + .72 * k) }); dbg.bake = performance.now() - t0;
  fill = new THREE.DirectionalLight('#fff0dc', 0); scene.add(fill, fill.target);
  $('#count').textContent = `${han(Math.floor(COUNT.n / 10000))}万${han(Math.floor(COUNT.n / 1000) % 10)}千余`;
}
let fill; const dbg = window.__yxt = { get T() { return T; }, set T(v) { off = v - wall(); pinned = true; }, SHOTS, parts, NOTES, get stage() { return stage; } };

// ———— 走时 ————
let aim = { ra: 0, dec: 0, n: '' }, epoch = midnight.getFullYear(), epochGo = epoch, wt = { r: null, d: 0 }, arms = {}, q0 = null, n0 = null, st = null, tw = 0;
function placeSky(dt) {
  const S = parts._sky, lst = sunRA + (T / DAY - .5) * TAU; parts.sanchen.obj.rotation.y = parts.globe.obj.rotation.y = -lst; stage.firmIn.rotation.y = -lst;
  for (const k in S._beads) { const a = astro[k], [ra, de] = ecl2eq(a.lon, a.lat); S._beads[k].obj.position.copy(eqv(ra, de, RG + .02)); }
  epochGo += (epoch - epochGo) * Math.min(1, dt * 2.2); parts.stars.obj.setRotationFromAxisAngle(AX, (epochGo - 2000) * 50.29 / 3600 * D2R);
  const up = sunDir(T, sunDec)[1]; let ra = sunRA, de = sunDec, n = '日';
  if (up < -.06) { let b = 9; for (const [m, r, d] of MANSIONS) { const h = Math.abs(mod(r * D2R - lst + .1 + Math.PI, TAU) - Math.PI); if (h < b) { b = h; ra = r * D2R; de = d * D2R; n = m; } } }
  if (n !== aim.n) { aim.n = n; $('#aim').textContent = n === '日' ? '日' : fan(n) + '宿'; } aim.ra = ra; aim.dec = de;
  const r = mod(ra - lst + Math.PI, TAU) - Math.PI; if (wt.r === null) { wt.r = r; wt.d = de; } const k = Math.min(1, dt * 3); wt.r += (mod(r - wt.r + Math.PI, TAU) - Math.PI) * k; wt.d += (de - wt.d) * k;
  parts.siyou.obj.rotation.y = wt.r - Math.PI / 2; parts.wangtong.obj.rotation.z = wt.d;
}
const AX = new THREE.Vector3(-Math.sin(EPS), Math.cos(EPS), 0);
function strike(k) { arms[k] = 1; snd.hit(k, cur.i === 3 ? 1 : .7); }
function drive(dt, rate) {
  const q = Math.floor(T / 900); if (q0 !== null && q !== q0 && Math.abs(q - q0) < 5) { const h = mod(Math.floor(q / 4), 24), r = mod(q, 4); strike(r ? 'gu' : h % 2 ? 'ling' : 'zhong'); } q0 = q;
  const f = mod(T / DAY, 1); if (drive.f !== undefined && f > drive.f && f - drive.f < .02) for (const n of night) { const a = n.at % 1; if (a > drive.f && a <= f) { strike('zheng'); break; } } drive.f = f;
  for (const k of ['ling', 'gu', 'zhong', 'zheng']) { arms[k] = Math.max(0, (arms[k] || 0) - dt * (k === 'ling' ? .9 : 1.6)); const t = 1 - arms[k], A = parts[k + 'Arm'].obj; A.rotation.z = arms[k] ? k === 'ling' ? Math.sin(t * 40) * .28 * arms[k] : (t < .22 ? .75 * Math.sin(t / .22 * Math.PI / 2) : t < .32 ? lerp(.75, -.24, (t - .22) / .1) : -.24 * (1 - sm(.32, .8, t))) : 0; }
  parts.jacks.obj.rotation.y = T / DAY * TAU; st = tickState(T); tw += dt * clamp(rate, 1, 12) * .5; driveWorks(parts, st, tw);
  const c = `${st.n}:${st.f > .82 ? 1 : 0}${st.f > .915 ? 1 : 0}`; if (n0 !== null && n0 !== c && rate < 30) { const near = cur.i === 1 || cur.i === 2 ? 1 : .22; if (c.endsWith('10')) snd.hit('tip', near * .7); if (c.endsWith('11')) snd.hit('lock', near); } n0 = c;
  if (cur.i === 2) { const f = st.f, k = f < .8 ? 0 : f < .838 ? 1 : f < .85 ? 2 : f < .865 ? 3 : f < .915 ? 4 : f < .97 ? 5 : 0; if (k !== drive.k) { drive.k = k; $$('#steps li').forEach((e, i) => e.classList.toggle('on', i === k)); } }
}

// ———— 镜头 ————
const VEIL = new Set(['N', 'W', 'E', 'S', 'pag', 'inner', 'nor', 'deck', 'arm', 'roof', 'fr', 'ppl', 'open']); // 隐现之量按时间走完，不随滚动停在半途
const cur = { i: 0, j: 0, e: 0 }, S = {}, G = {}, orb = { a: 0, e: 0, va: 0, ve: 0 }, over = {}; let first = true;
const pose = i => { // 一镜的机位：使 box 恰入文字以外的区域
  const s = SHOTS[i], r = regs[i], t2 = 2 * Math.tan(s.fov * D2R / 2), rw = r[2] - r[0], rh = r[3] - r[1], ex = i !== 6 ? over.ex || 0 : 0, k = 1 + .27 * ex;
  return { d: Math.max(s.box[1] * k * H / rh, s.box[0] * k * H / rw) / t2, sx: 1 - (r[0] + r[2]) / W, sy: 1 - (r[1] + r[3]) / H, t: ex ? [0, lerp(s.t[1], 23.4, ex), s.t[2]] : s.t };
};
function direct(dt) {
  const y = scrollY; let i = 0; while (i < secs.length - 1 && y >= tops[i + 1] - H * .06) i++; const j = Math.min(i + 1, secs.length - 1), e = j === i ? 0 : sm(tops[j] - H * .98, tops[j] - H * .06, y);
  const act = e > .5 ? j : i; if (act !== cur.i) { cur.i = act; orb.back = true; for (const k in over) delete over[k]; drive.k = -1; paint(); $$('#spine a').forEach((a, n) => { a.classList.toggle('on', n === act); if (n === act) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); tagFor(); }
  cur.e = e; const a = pose(i), b = pose(j), A = SHOTS[i], B = SHOTS[j];
  for (const k of NUM) G[k] = VEIL.has(k) ? (e > .5 ? B : A)[k] : lerp(A[k], B[k], e); G.d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e)); G.sx = lerp(a.sx, b.sx, e); G.sy = lerp(a.sy, b.sy, e); for (let q = 0; q < 3; q++) G['t' + q] = lerp(a.t[q], b.t[q], e);
  if (e > 0 && e < 1) G.d *= 1 + .22 * Math.sin(e * Math.PI) * (Math.abs(A.az - B.az) > 60 ? 1.6 : .4); // 绕行时退远些
  if ('wall' in over) { for (const k of ['N', 'W', 'S', 'pag']) G[k] = over.wall; G.open = Math.max(G.open, over.wall); G.fill = Math.max(G.fill, over.wall * .7); } if ('roof' in over) G.roof = over.roof; if ('ex' in over) { G.ex = over.ex; G.open = Math.max(G.open * (over.ex ? 1 : 0), over.ex); G.fill = Math.max(G.fill, over.ex * 1.5); }
  const k = first || calm ? 1 : 1 - Math.exp(-dt * 5.5), go = (n, v) => S[n] + clamp(G[n] - S[n], -dt * v, dt * v);
  for (const n in G) S[n] = S[n] === undefined || first || calm ? G[n] : n === 'roof' ? go(n, .62) : VEIL.has(n) ? go(n, 1.7) : S[n] + (G[n] - S[n]) * (n === 'ex' ? 1 - Math.exp(-dt * 3.4) : k);
  if (!drag) { orb.a += orb.va * dt; orb.e += orb.ve * dt; orb.va *= Math.exp(-dt * 3); orb.ve *= Math.exp(-dt * 3); if (orb.back) { const z = Math.exp(-dt * 3.5); orb.a *= z; orb.e *= z; if (Math.abs(orb.a) + Math.abs(orb.e) < .05) orb.back = false; } }
  const el = clamp(S.el + orb.e, -1, 78) * D2R, az = (S.az + orb.a) * D2R, c = stage.cam, d = S.d, t = [S.t0, S.t1, S.t2];
  c.fov = S.fov; c.position.set(t[0] + d * Math.sin(az) * Math.cos(el), Math.max(1.2, t[1] + d * Math.sin(el)), t[2] + d * Math.cos(az) * Math.cos(el)); c.up.set(0, 1, 0); c.lookAt(...t); c.near = Math.max(.5, d * .06); c.far = 900; c.updateProjectionMatrix();
  c.projectionMatrix.elements[8] = S.sx; c.projectionMatrix.elements[9] = -S.sy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
  stage.U.uFocus.value = d * .985; stage.U.uAp.value = S.ap * (1 - .7 * Math.sin(e * Math.PI));
  fill.intensity = S.fill * lerp(1.5, 1.15, stage.pal.night || 0); fill.position.set(t[0] + 20 * Math.sin(az - .7), t[1] + 13, t[2] + 20 * Math.cos(az - .7)); fill.target.position.set(...t); first = false;
}
const _e = new THREE.Euler();
function show(p, f) { f = f > .996 ? 1 : f < .004 ? 0 : f; if (p.fade === f) return; p.fade = f; p.obj.visible = f > 0; p.uni.uFade.value = f; for (const m of p.meshes) m.castShadow = f > .5; stage.dirty = true; }
const DECK = new Set(['liuhe', 'sanchen', 'siyou', 'wangtong', 'deck', 'people', 'pav']), PAG = /^(pagoda|ling|gu|zhong|zheng)(Arm)?$/;
function staging() {
  const ex = S.ex, xe = sm(0, 1, ex);
  for (const k in parts) {
    const p = parts[k]; if (!(p instanceof Part)) continue; let f = 1, x = 0, y = 0, z = 0;
    if (p.par) { x = p.ex.x * xe; y = p.ex.y * xe; z = p.ex.z * xe; }
    if (k === 'wallN') f = 1 - S.N; else if (k === 'wallW') f = 1 - S.W; else if (k === 'wallE') f = 1 - S.E; else if (k === 'wallS') f = 1 - S.S; else if (PAG.test(k)) f = 1 - S.pag; else if (k === 'inner') f = 1 - S.inner; else if (k === 'frN' || k === 'frW') f = 1 - S.fr;
    else if (k.startsWith('noria')) f = 1 - S.nor; else if (k === 'deck') f = 1 - S.deck; else if (k === 'people') f = 1 - Math.max(S.deck, S.S, S.ppl, sm(.05, .4, ex)); else if (k === 'liuhe' || k === 'sanchen' || k === 'siyou' || k === 'wangtong') f = 1 - S.arm; else if (k === 'stream') f = 1 - sm(0, .1, ex);
    if (k === 'wallN' || k === 'wallE') f *= 1 - sm(.05, .6, ex);
    const m = /^roof([SN])(\d)$/.exec(k); if (m || k === 'ridge' || k === 'pav') { // 逐块揭去
      const o = k === 'ridge' ? 0 : k === 'pav' ? .72 : .08 + (+m[2] * 2 + (m[1] === 'N' ? 1 : 0)) * .032, t = sm(o, o + .3, S.roof), s = m ? m[1] === 'S' ? 1 : -1 : 0; f *= 1 - sm(.45, 1, t); y += t * (k === 'pav' ? 0 : 5.5); z += s * t * 4.5; if (k === 'ridge') y += t * 2; p.obj.rotation.x = k === 'pav' || !m ? 0 : s * t * .16; if (m && t) { /* 绕檐口微仰 */ y += t * 1.2; } }
    show(p, f); p.obj.position.set(p.pos0.x + x, p.pos0.y + y + (p.dy || 0), p.pos0.z + z); p.uni.uOpen.value = Math.max(DECK.has(k) ? S.roof : S.open, ex);
  }
  parts._sky._eq.position.y = base._eq.y + 6 * xe; bowlsUni.uOpen.value = S.open; if (Math.abs(ex - (staging.ex || 0)) > 1e-4) { staging.ex = ex; stage.dirty = true; } if (Math.abs(S.roof - (staging.r || 0)) > 1e-4) { staging.r = S.roof; stage.dirty = true; }
  stage.lamps.forEach((l, i) => { l.userData.on = [.45 - .2 * S.S, 1, 1, 1 - S.arm, 1 - S.pag][i] * (1 - .8 * ex); l.userData.day = [0, S.ppl ? 0 : S.glow, S.ppl ? 0 : S.glow, 0, S.ppl * S.glow][i]; }); wires.classList.toggle('lite', cur.i > 0 && cur.i < 4);
}

// ———— 标注 ————
let tags = [], tagSet = -1; const wires = $('#wires'), box = $('#tags'), _v = new THREE.Vector3();
const wantTags = () => over.ex ? 6 : over.roof && cur.i !== 5 ? 5 : over.wall && (cur.i === 0 || cur.i === 7) ? 1 : cur.i === 6 && 'ex' in over ? 0 : cur.i;
function tagFor() { const w = wantTags(); if (w === tagSet) return; tagSet = w; box.textContent = ''; wires.textContent = ''; closeCard(); tags = (TAGS[w] || []).filter(t => !narrow || t[5]).map(([n, k, p, dir, len]) => {
  const b = document.createElement('button'); b.textContent = fan(n); b.setAttribute('aria-label', n + '，读原典'); b.onclick = () => openCard(n, b); box.append(b); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), l = document.createElementNS('http://www.w3.org/2000/svg', 'path'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 2.6); g.append(l, c); wires.append(g); return { n, k, p: new THREE.Vector3(...p), dir, len, b, g, l, c, o: 0, w: 0, h: 0 }; }); }
function layTags(dt) {
  const quiet = cur.e > .12 && cur.e < .88, r = regs[cur.i], u = narrow ? 34 : 62; const L = [];
  for (const t of tags) {
    if (!t.w) { t.w = t.b.offsetWidth; t.h = t.b.offsetHeight; } const p = parts[t.k]; _v.copy(t.p); if (t.k === '_eq') _v.y += 6 * sm(0, 1, S.ex); else if (p instanceof Part && p.par) _v.add(p.obj.position).sub(p.pos0); if (p && p.dy) _v.y -= p.dy;
    _v.project(stage.cam); const x = (_v.x * .5 + .5) * W, y = (.5 - _v.y * .5) * H, ok = !quiet && _v.z < 1 && x > r[0] - 10 && x < r[2] + 30 && y > 10 && y < H - $bar - 10; t.o += ((ok ? 1 : 0) - t.o) * Math.min(1, dt * 7); t.x = x; t.y = y;
    t.bx = clamp(x + t.dir * t.len * u - t.w / 2, r[0] - (narrow ? 20 : 0) + 4, r[2] - t.w + (narrow ? 22 : 0)); t.by = clamp(y - (narrow ? 26 : 44) - t.h * .5, 8, H - $bar - t.h - 12); L.push(t);
  }
  for (let it = 0; it < 6; it++) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const A = L[a], B = L[b], dx = A.bx + A.w / 2 - B.bx - B.w / 2, dy = A.by + A.h / 2 - B.by - B.h / 2, ox = (A.w + B.w) / 2 + 9 - Math.abs(dx), oy = (A.h + B.h) / 2 + 8 - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox / 2; A.bx += s; B.bx -= s; } else { const s = (dy < 0 ? -1 : 1) * oy / 2; A.by += s; B.by -= s; } } }
  for (const t of L) { t.bx = clamp(t.bx, (narrow ? 38 : 56), W - t.w - 6); t.sx = t.sx === undefined || t.o < .1 ? t.bx : t.sx + (t.bx - t.sx) * Math.min(1, dt * 12); t.sy = t.sy === undefined || t.o < .1 ? t.by : t.sy + (t.by - t.sy) * Math.min(1, dt * 12); const o = t.o < .02 ? 0 : t.o; t.b.style.cssText = `transform:translate(${t.sx.toFixed(1)}px,${t.sy.toFixed(1)}px);opacity:${o.toFixed(2)};visibility:${o ? 'visible' : 'hidden'}`; t.g.style.opacity = o.toFixed(2);
    const cx = t.sx + t.w / 2, side = t.x < cx ? t.sx : t.sx + t.w, ey = clamp(t.y, t.sy, t.sy + t.h), below = t.y > t.sy + t.h; t.l.setAttribute('d', below ? `M${t.x.toFixed(1)} ${t.y.toFixed(1)}L${cx.toFixed(1)} ${(t.sy + t.h).toFixed(1)}` : `M${t.x.toFixed(1)} ${t.y.toFixed(1)}L${side.toFixed(1)} ${ey.toFixed(1)}`); t.c.setAttribute('cx', t.x.toFixed(1)); t.c.setAttribute('cy', t.y.toFixed(1)); }
}
let $bar = 74;
function openCard(n, b) { const c = $('#card'), [dim, q, g] = NOTES[n]; c.querySelector('h3').textContent = fan(n); c.querySelector('.dim').textContent = dim; c.querySelector('blockquote').textContent = '「' + fan(q) + '」'; c.querySelector('.gloss').textContent = g; c.hidden = false; $$('#tags button').forEach(e => e.classList.toggle('on', e === b)); const r = b.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight, x = narrow ? (W - w) / 2 + 14 : r.left + r.width / 2 < W * .4 ? r.right + 14 : r.left - w - 14; c.style.left = clamp(x, 16, W - w - 16) + 'px'; c.style.top = narrow ? 'auto' : clamp(r.top - 10, 12, H - $bar - h - 14) + 'px'; c.style.bottom = narrow ? $bar + 12 + 'px' : 'auto'; }
function closeCard() { $('#card').hidden = true; $$('#tags button').forEach(e => e.classList.remove('on')); }
$('#card-x').onclick = closeCard; addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(); });

// ———— 漏箭 ————
const scale = $('#scale'), rule = $('#rule');
function drawScale() {
  const w = rule.clientWidth, h = rule.clientHeight, d = Math.min(3, devicePixelRatio || 1), cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue('--ink'), red = cs.getPropertyValue('--red'); if (!w) return; scale.width = w * d; scale.height = h * d; const g = scale.getContext('2d'); g.scale(d, d); g.strokeStyle = g.fillStyle = ink;
  const y0 = h - 17, X = f => 1 + f * (w - 2); g.globalAlpha = .16; g.fillRect(0, y0 - 13, X(rise), 13); g.fillRect(X(set), y0 - 13, w - X(set), 13); g.globalAlpha = 1; g.lineWidth = 1; const hair = (x, a, b, o = 1) => { g.globalAlpha = o; g.beginPath(); g.moveTo(Math.round(x) + .5, a); g.lineTo(Math.round(x) + .5, b); g.stroke(); g.globalAlpha = 1; };
  for (let i = 0; i <= 96; i++) { const m = i % 8 === 4 || i === 0 || i === 96 ? 13 : i % 4 === 0 ? 9 : 5; if (w < 420 && i % 4) continue; hair(X(i / 96), y0 - m, y0, i % 4 ? .5 : 1); } g.fillRect(0, y0, w, 1);
  g.font = `${w < 420 ? 14 : 16}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'top'; for (let i = 0; i <= 12; i++) { const z = '子丑寅卯辰巳午未申酉戌亥子'[i]; g.textAlign = i ? i === 12 ? 'right' : 'center' : 'left'; g.fillText(z, X(i / 12), y0 + 1); }
  g.fillStyle = red; for (const f of [rise, set]) { g.beginPath(); g.arc(X(f), y0 - 13, 4.5, Math.PI, 0); g.fill(); }
}
let uiKey = '', uiMin = -1;
function face() {
  const t = mod(T, DAY), c = shichen(t), k = c.z + c.b + (c.k === '初刻' ? '初刻' : c.k), mn = Math.floor(t / 60); $('#arrow').style.left = `${(t / DAY * 100).toFixed(3)}%`;
  if (mn !== uiMin) { uiMin = mn; const tm = term(sunLon); $('#hm').textContent = `${String(c.h).padStart(2, '0')}:${String(mn % 60).padStart(2, '0')}　${tm.name}${tm.days ? '后' + han(tm.days) + '日' : ''}`; rule.setAttribute('aria-valuenow', mn); rule.setAttribute('aria-valuetext', `${k}，${String(c.h).padStart(2, '0')}点${mn % 60}分`); }
  if (k !== uiKey) { uiKey = k; $('#sc').textContent = k; $('#plate').textContent = hourName(c.h) + c.k; }
}
let ruling = false; const seek = e => { const r = rule.getBoundingClientRect(), t = clamp((e.clientX - r.left - 1) / (r.width - 2), 0, .99999) * DAY; off = t - wall(); pinned = true; sweep = null; paint(); };
rule.addEventListener('pointerdown', e => { ruling = true; rule.setPointerCapture(e.pointerId); seek(e); }); rule.addEventListener('pointermove', e => ruling && seek(e)); for (const n of ['pointerup', 'pointercancel']) rule.addEventListener(n, () => { ruling = false; });
rule.addEventListener('keydown', e => { const s = { ArrowLeft: -900, ArrowDown: -900, ArrowRight: 900, ArrowUp: 900, PageUp: 7200, PageDown: -7200 }[e.key]; if (s) { e.preventDefault(); off += s; pinned = true; sweep = null; paint(); } });
$('#b-live').onclick = () => { pinned = false; };

// ———— 操作 ————
function paint() { const eff = { wall: over.wall ?? (SHOTS[cur.i].N || SHOTS[cur.i].S), roof: over.roof ?? SHOTS[cur.i].roof, ex: over.ex ?? SHOTS[cur.i].ex }; for (const [b, k] of [['#b-wall', 'wall'], ['#b-roof', 'roof'], ['#b-ex', 'ex']]) $(b).setAttribute('aria-pressed', eff[k] ? 'true' : 'false'); $('#b-live').setAttribute('aria-pressed', pinned ? 'false' : 'true'); return eff; }
for (const [b, k] of [['#b-wall', 'wall'], ['#b-roof', 'roof'], ['#b-ex', 'ex']]) $(b).onclick = () => { const e = paint(); over[k] = e[k] ? 0 : 1; if (k === 'ex' && over.ex) { delete over.wall; delete over.roof; } paint(); tagFor(); };
$('#b-live').addEventListener('click', paint);
$('#b-snd').onclick = e => { snd.on ? snd.stop() : snd.start(); e.currentTarget.setAttribute('aria-pressed', snd.on); };
const setEp = y => { epoch = y; $('#ep-song').setAttribute('aria-pressed', y === 1088); $('#ep-now').setAttribute('aria-pressed', y !== 1088); }; $('#ep-song').onclick = () => setEp(1088); $('#ep-now').onclick = () => setEp(midnight.getFullYear());
for (const a of $$('#spine a')) a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.hash.slice(1)).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
let drag = null; canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, t: performance.now() }; orb.back = false; orb.va = orb.ve = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); closeCard(); });
canvas.addEventListener('pointermove', e => { if (!drag) return; const n = performance.now(), h = Math.max(4, n - drag.t) / 1000, k = 260 / Math.max(600, W), dx = -(e.clientX - drag.x) * k, dy = e.pointerType === 'touch' ? 0 : (e.clientY - drag.y) * k; orb.a += dx; orb.e = clamp(S.el + orb.e + dy, -1, 78) - S.el; orb.va = lerp(orb.va, dx / h, .4); orb.ve = lerp(orb.ve, dy / h, .4); drag = { x: e.clientX, y: e.clientY, t: n }; });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { if (drag && performance.now() - drag.t > 80) orb.va = orb.ve = 0; drag = null; canvas.classList.remove('drag'); });

// ———— 天色入纸 ————
const cssc = new THREE.Color(), tone = x => { x *= .62; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)); }; let inkNight = null, skyKey = '';
function tint() {
  const P = stage.pal, e = 1.02 + .32 * P.night; cssc.copy(P.hor).lerp(P.top, .55); let c = [cssc.r, cssc.g, cssc.b].map(x => Math.pow(tone(x * e), 1 / 2.2)); const l = .3 * c[0] + .59 * c[1] + .11 * c[2], nt = inkNight ? l < .5 : l < .44; const w = nt ? [.03, .1, .12] : [.93, .96, .91], m = nt ? clamp((l - .1) * 1.8, .1, .72) : clamp((.86 - l) * .9, .06, .42); c = c.map((x, i) => Math.round(lerp(x, w[i], m) * 255)); const k = c.join(' ');
  if (k !== skyKey) { skyKey = k; document.documentElement.style.setProperty('--sky', k); } if (nt !== inkNight) { inkNight = nt; document.documentElement.classList.toggle('night', nt); setTimeout(drawScale, 0); }
}

// ———— 循环 ————
let last = 0, sweep = null, dprv = 1, slow = [], steps = 0;
function size() { measure(); $bar = $('#bar').offsetHeight; if (stage) stage.resize(W, H, dprv); drawScale(); for (const t of tags) t.w = 0; }
const LV = [() => { dprv = Math.max(1, dprv - .4); }, () => { dprv = Math.max(.85, dprv - .3); stage.tier = Math.min(stage.tier, 1); }, () => { stage.tier = 0; stage.poolU.uMirOn.value = 0; }, () => { dprv = .7; }]; let was = 0, keep = null;
function degrade(ms) { // 帧时偏长便逐级降画质；若降了也不见快(如系统锁帧)，则退回原样
  if (Q.has('fix') || document.hidden) return; slow.push(ms); if (slow.length < 50) return; const a = slow.sort((x, y) => x - y)[25]; slow = [];
  if (keep && a > was * .88) { dprv = keep.d; stage.tier = keep.t; stage.poolU.uMirOn.value = keep.t > 0 ? 1 : 0; steps = 9; keep = null; stage.resize(W, H, dprv); return; } keep = null;
  if (a < 23 || steps >= LV.length) return; was = a; keep = { d: dprv, t: stage.tier }; LV[steps++](); stage.resize(W, H, dprv); }
function frame(now) { requestAnimationFrame(frame); if (ready && !(Q.has('hold') && !dbg.go)) stepOnce(now); }
function stepOnce(now) {
  const raw = now - last, dt = clamp(raw / 1000, .001, .05); last = now; if (raw < 120) degrade(raw);
  let rate = lerp(SHOTS[cur.i].rate, 1, sm(0, .5, cur.e < .5 ? cur.e * 2 : 2 - cur.e * 2)); if (calm) rate = 1; if (cur.i === 2 && !calm) { const f = mod(T / 24, 1); rate = f > .79 && f < .955 ? .62 : 5.5; } if (over.hold) rate = 0;
  if (sweep) { const k = clamp((now - sweep.t) / sweep.d), e = 1 - Math.pow(1 - k, 3.2); off = -sweep.s * (1 - e); if (k >= 1) sweep = null; } else if (!ruling) { off += (rate - 1) * dt; if (!pinned && rate === 1) { const g = Math.abs(off) > DAY / 2 ? off - Math.sign(off) * DAY * Math.round(Math.abs(off) / DAY) : off; off = Math.abs(g) < .5 ? 0 : g * Math.exp(-dt * 3); } }
  T = wall() + off; if (Math.abs(T - day0) > 240) almanac(); void dayGo;
  stage.setSun(sunDir(T, sunDec), T / DAY % 1 < .5 ? 1 : 0); direct(dt); drive(dt, rate); placeSky(dt); staging(); layTags(dt); face(); tint(); snd.water(S.water); stage.render(now / 1000, dt); dbg.ms = lerp(dbg.ms || 16, raw, .05);
}
// 调试：定格某章某时
dbg.snap = (i, h, e = .3, o = {}) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, tops[i] + (tops[i + 1] - tops[i] - H) * e + (i === 7 ? -tops[7] + tops[7] + 0 : 0)); sweep = null; pinned = true; Object.assign(over, o); if (h !== undefined) off = h * 3600 - wall(); T = wall() + off; almanac(); wt.r = null; first = true; direct(.016); Object.assign(over, o); tagFor(); first = true; for (let k = 0; k < 14; k++) { last -= 60; const t = last + 90; stepOnce(t); } return dbg.ms; };

(async () => {
  measure(); drawScale(); document.fonts?.ready.then(() => { size(); });
  try { await breath(); await assemble(); } catch (e) { console.error(e); $('#load span').textContent = '此处需要 WebGL 2 才能显示三维模型，文字仍可阅读'; $('#load i').style.display = 'none'; return; }
  dprv = Math.min(devicePixelRatio || 1, stage.tier > 1 ? 1.75 : 1.6); size(); addEventListener('resize', size); ready = true; last = performance.now(); tagFor(); paint(); $$('#spine a')[0].classList.add('on');
  stage.setSun(sunDir(T, sunDec), 1); stage.dirty = true; if (!calm && !Q.has('hold') && scrollY < H * .4) sweep = { t: performance.now() + 250, d: 5200, s: 15.5 * 3600 }; $('#load').classList.add('off'); canvas.classList.add('on');
})();
requestAnimationFrame(frame);
