// 浑仪(六合仪、三辰仪、四游仪、龙柱、鳌云、水趺)与浑象(星、银河、黄赤道、七曜珠)。
import { fan } from './notes.js';
import * as THREE from 'three';
import { Part, Mesher, V, M, TAU, rr, rnd, reseed, curve } from './kit.js';
import { COL, YDECK, YC, ZJ } from './tower.js';
import { decodeStars, MANSIONS } from './stars.js';
import { LAT, EPS } from './astro.js';

const D = Math.PI / 180, BZ = '#b07c3c', Rz = M(0, 0, 0, Math.PI / 2, 0, 0), Rx = M(0, 0, 0, 0, 0, Math.PI / 2);
export const RG = 4.565 / 2, YG = 14.1; // 浑象径四尺五寸六分半
export const eqv = (ra, de, r = 1) => V(Math.cos(de) * Math.sin(ra) * r, Math.sin(de) * r, Math.cos(de) * Math.cos(ra) * r);

function dragon(p, dx, dz) { // 龙柱：高七尺七寸，曲抱
  const b = p.m('bronze'), y0 = YDECK + .75, col = u => { const r = 4.92 + .28 * Math.sin(u * Math.PI * .9) - 1.12 * u * u, a = u; void a; return V(dx * r, y0 + 7.62 * u, dz * r); };
  const cp = Array.from({ length: 25 }, (_, i) => col(i / 24)); b.tint(BZ, .05).tube(cp, t => .2 - .04 * t, 16);
  for (const [u, r, h] of [[.012, .42, .22], [.05, .32, .14], [.955, .3, .14], [.99, .4, .2]]) { const c = col(u); b.push(M(c.x, c.y, c.z)).cyl(r, h, 24, { b: .04 }); b.pop(); }
  const out = V(dx, 0, dz), tan = V(-dz, 0, dx), n = 170, turns = 2.15, pts = [], sp = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), u = .05 + .83 * t, a = -t * turns * TAU + .25, c = col(u), d = .4 + .05 * Math.sin(t * 9) + (t > .93 ? (t - .93) * 6.5 : 0) + (t < .06 ? (.06 - t) * 3 : 0); const q = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(tan, Math.sin(a)); const pt = c.addScaledVector(q, d); if (t > .9) pt.y += (t - .9) * 4.5; pts.push(pt); sp.push(q); }
  const rad = t => (.035 + .155 * Math.pow(Math.sin(Math.min(1, t * 1.25 + .06) * Math.PI * .5), 1.3)) * (t > .8 ? 1 - (t - .8) * .9 : 1);
  b.tint('#c08a44', .04).tube(pts, t => rad(t) * (1 + .1 * Math.abs(Math.sin(t * 118))), 12);
  for (let i = 4; i < n - 3; i += 3) { const t = i / (n - 1), r = rad(t), q = sp[i], a = pts[i].clone().addScaledVector(q, r * .8), T = pts[i + 1].clone().sub(pts[i - 1]).normalize(), m = new THREE.Matrix4().makeBasis(V().crossVectors(q, T).normalize(), q, T).setPosition(a.addScaledVector(q, .06)); b.tint('#8d6630').push(m).cube(.03, .16, .13, .25); b.pop(); } // 背鳍
  // 首
  const hp = pts[n - 1], f = out.clone().multiplyScalar(.93).add(V(0, .3, 0)).normalize(), s = V().crossVectors(V(0, 1, 0), f).normalize(), up = V().crossVectors(f, s), H = new THREE.Matrix4().makeBasis(s, up, f).setPosition(hp.clone().addScaledVector(f, .06));
  b.push(H).tint('#c08a44');
  b.push(M(0, .03, .02, 0, 0, 0, V(.86, .8, 1.15))).ball(.24, 16, 10); b.pop();
  b.strip(curve([V(0, .1, .1), V(0, .1, .36), V(0, .05, .58), V(0, .13, .72)], 10), V(1, 0, 0), .26, .13, { b: .05, wf: t => 1 - .42 * t + .2 * Math.max(0, t - .8) * 5 * .5 });
  b.strip(curve([V(0, -.1, .06), V(0, -.2, .3), V(0, -.22, .5), V(0, -.13, .6)], 10), V(1, 0, 0), .2, .07, { b: .03, wf: t => 1 - .45 * t });
  b.tint('#d8a95c'); for (const q of [-1, 1]) { b.push(M(q * .06, .15, .7)).ball(.04, 8, 6); b.pop(); b.push(M(q * .135, .16, .22)).ball(.055, 10, 8); b.pop(); b.tint('#1c1a16').push(M(q * .16, .17, .255)).ball(.027, 8, 6); b.pop(); b.tint('#d8a95c'); for (let i = 0; i < 4; i++) { b.push(M(q * (.1 - i * .006), .0 - i * .004, .36 + i * .085, Math.PI)).cube(.022, .07, .022, .15); b.pop(); }
    b.tint('#8d6630').tube(curve([V(q * .1, .18, .0), V(q * .17, .38, -.16), V(q * .2, .52, -.4), V(q * .3, .74, -.5)], 12), t => .042 * (1 - t * .75), 8); b.tube(curve([V(q * .15, .36, -.14), V(q * .28, .46, -.14), V(q * .32, .58, -.08)], 6), t => .025 * (1 - t * .8), 6);
    b.tint('#c08a44').tube(curve([V(q * .1, .04, .64), V(q * .34, .1, .72), V(q * .46, -.06, .56), V(q * .56, -.3, .62)], 14), t => .02 * (1 - t * .7), 6);
    for (let i = 0; i < 5; i++) b.tube(curve([V(q * .17, .1 - i * .07, -.02 - i * .02), V(q * (.32 + .02 * i), .12 - i * .1, -.2), V(q * (.36 + .03 * i), .02 - i * .14, -.42 - .02 * i)], 7), t => .034 * (1 - t * .85), 6); }
  b.tube(curve([V(0, -.17, .52), V(0, -.36, .5), V(0, -.52, .38)], 7), t => .04 * (1 - t * .8), 6); b.tint('#8f2b1c').strip(curve([V(0, -.08, .2), V(0, -.1, .42), V(0, .0, .58)], 6), V(1, 0, 0), .1, .025, { b: .01, wf: t => 1 - .6 * t }); b.pop();
  // 四足
  for (const [t, sd] of [[.2, 1], [.3, -1], [.6, 1], [.7, -1]]) { const i = Math.round(t * (n - 1)), q = sp[i], T = pts[i + 1].clone().sub(pts[i]).normalize(), B = V().crossVectors(T, q).normalize().multiplyScalar(sd), a = pts[i], k = a.clone().addScaledVector(q, .16).addScaledVector(B, .32).addScaledVector(T, -.12), e = a.clone().addScaledVector(q, .02).addScaledVector(B, .58).addScaledVector(T, .1);
    b.tint('#c08a44').tube(curve([a, k, e], 9), u => .085 * (1 - u * .5), 8); for (let j = -1; j <= 2; j++) b.tint('#d8a95c').tube(curve([e, e.clone().addScaledVector(B, .1).addScaledVector(T, j * .08 - .04).addScaledVector(q, .05), e.clone().addScaledVector(B, .19).addScaledVector(T, j * .12 - .05).addScaledVector(q, -.07)], 5), u => .032 * (1 - u * .85), 6);
    b.tint('#8d6630').tube(curve([k, k.clone().addScaledVector(q, .16).addScaledVector(T, -.2), k.clone().addScaledVector(q, .22).addScaledVector(T, -.42)], 6), u => .04 * (1 - u * .9), 6); }
}

const strip = (text, w, h, font, { size = .62, color = '#160f06', ticks = 0 } = {}) => { // 环面铭文
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  t.userData.draw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = color; g.font = `${h * size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; text.forEach((s, i) => { g.save(); g.translate((i + .5) * w / text.length, h * .5); g.fillText(s, 0, 0); g.restore(); }); if (ticks) for (let i = 0; i < ticks; i++) { g.fillRect(i * w / ticks, 0, 2, i % 5 ? h * .1 : h * .2); g.fillRect(i * w / ticks, h * (i % 5 ? .9 : .8), 2, h * .2); } t.needsUpdate = true; };
  t.userData.draw(); return t;
};
const annulus = (R0, R1, y, tex, n = 160, rep = 1, flip = false) => { const g = new THREE.BufferGeometry(), p = [], u = [], nn = [], id = []; for (let i = 0; i <= n; i++) { const a = -i / n * TAU + Math.PI, s = Math.sin(a), c = Math.cos(a); p.push(s * R0, y, c * R0, s * R1, y, c * R1); u.push(i / n * rep, flip ? 1 : 0, i / n * rep, flip ? 0 : 1); nn.push(0, 1, 0, 0, 1, 0); if (i < n) { const k = i * 2; id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, depthWrite: false })); m.receiveShadow = true; m.userData.decal = true; return m; };

export function buildSky(font) {
  reseed(97); const parts = {}, P = (n, o) => (parts[n] = new Part(n, o)), decals = [];
  const EX = [0, 6, 0];
  // —— 六合仪与座 ——
  { const p = P('liuhe', { ex: EX }), b = p.m('bronze'), tilt = M(0, YC, 0, LAT - Math.PI / 2, 0, 0);
    b.tint(BZ, .03); for (const s of [-1, 1]) { b.push(M(s * .11, YC, 0)).push(Rx).ring(3.885, .5, .08, 160); b.pop(); b.pop(); } // 天经双环 径七尺七寸七分 阔五寸 厚八分
    for (let i = 0; i < 24; i++) { const a = (i + .5) * TAU / 24; b.push(M(0, YC + Math.cos(a) * 3.64, Math.sin(a) * 3.64, 0, 0, Math.PI / 2)).cyl(.05, .16, 8); b.pop(); }
    b.push(M(0, YC, 0)).ring(3.885, .5, .25, 160); b.pop(); // 阴纬单环 厚二寸半
    b.push(tilt); b.ring(3.385, .12, .1, 140); b.tint('#8d6630'); for (const s of [-1, 1]) { b.push(M(0, s * 3.3, 0)).cyl(.17, .8, 18); b.pop(); b.push(M(0, s * 3.62, 0)).cyl(.24, .16, 20); b.pop(); } b.pop(); // 天常、杠轴
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) dragon(p, x * Math.SQRT1_2, z * Math.SQRT1_2);
    // 十字水趺 长一丈四寸 高七寸五分 阔八寸四分
    for (const s of [-1, 1]) { b.tint(BZ, .03).push(M(0, YDECK + .375, 0, 0, s * Math.PI / 4, 0)); b.box(10.4, .75, .84, { seg: .8, b: .04 }); for (const q of [-1, 1]) { b.push(M(q * 4.95, .02, 0)).box(1.2, .79, 1.2, { seg: .6, b: .05 }); b.pop(); } for (const q of [-1, 1]) { b.tint('#8d6630').push(M(0, 0, q * .43)).prism([[-4.2, -.2], [4.2, -.2], [4.2, .1], ...Array.from({ length: 27 }, (_, i) => [3.9 - i * .3, i % 2 ? .1 : .2]), [-4.2, .1]], .03, { b: .008 }); b.pop(); b.tint(BZ, .03); } b.pop();
      const w = p.m('water').tint('#5f8f88'), m = M(0, YDECK + .757, 0, 0, s * Math.PI / 4, 0); w.push(m); for (const q of [-1, 1]) { const v = (x, z) => w.v(x, 0, z, 0, 1, 0, x, z, 0), a = q > 0 ? 1.0 : -4.4, e = a + 3.4; w.q(v(a, .13), v(e, .13), v(e, -.13), v(a, -.13)); } w.pop(); }
    // 鳌云 高四尺
    b.push(M(0, YDECK + .72, 0)); b.tint('#8d6630'); b.push(M(0, .28, .05, 0, 0, 0, V(1, .62, 1.22))).ball(1.0, 28, 12); b.pop(); for (let i = 0; i < 13; i++) { const a = i < 1 ? 0 : i < 7 ? (i - 1) * TAU / 6 : (i - 7) * TAU / 6 + .5, r = i < 1 ? 0 : i < 7 ? .5 : .84; b.tint('#a4763a').push(M(Math.sin(a) * r, .28 + Math.sqrt(Math.max(0, 1 - r * r)) * .62 + .01, .05 + Math.cos(a) * r * 1.22, Math.cos(a) * r * .9, 0, -Math.sin(a) * r * .9)).cyl(.23, .07, 6, { b: .03 }); b.pop(); }
    b.tint(BZ).tube(curve([V(0, .3, 1.0), V(0, .42, 1.38), V(0, .66, 1.62), V(0, .72, 1.84)], 9), t => .25 - .06 * t, 12); b.push(M(0, .74, 1.9, 0, 0, 0, V(.9, .78, 1.2))).ball(.27, 14, 9); b.pop(); for (const s of [-1, 1]) { b.tint('#1c1a16').push(M(s * .17, .84, 2.06)).ball(.045, 8, 6); b.pop(); b.tint(BZ).tube(curve([V(s * .12, .88, 1.78), V(s * .2, 1.06, 1.6), V(s * .22, 1.12, 1.38)], 6), t => .045 * (1 - t * .8), 7); for (const [z, r] of [[.85, .5], [-.8, -.6]]) { b.push(M(s * .98, .08, z, 0, s * r, 0, V(1.25, .42, .72))).ball(.36, 12, 8); b.pop(); } }
    b.tint(BZ).lathe([[.7, .7], [.56, 1.1], [.46, 1.8], [.44, 2.6], [.55, 3.2], [.74, 3.62], [.72, 3.92], [.5, 3.98]], 26);
    for (let i = 0; i < 46; i++) { const h = .85 + 2.85 * (i / 46), a = i * 2.39996, r0 = h < 1.8 ? .7 - .24 * (h - .7) / 1.1 : h < 2.6 ? .46 : .44 + .3 * (h - 2.6) / 1.1, s = rr(.24, .4) * (h > 3 || h < 1.3 ? 1.15 : .9), dir = i % 2 ? 1 : -1, n = V(Math.sin(a), 0, Math.cos(a)), T = V(Math.cos(a), 0, -Math.sin(a)), c = n.clone().multiplyScalar(r0 + .05).add(V(0, h, 0)), pt = []; // 云头卷
      for (let k = 0; k <= 22; k++) { const u = k / 22, th = u * TAU * 1.35, r = s * (1 - .82 * u); pt.push(c.clone().addScaledVector(T, dir * Math.cos(th) * r).add(V(0, Math.sin(th) * r * .8, 0)).addScaledVector(n, .1 * u - .5 * (r * Math.cos(th)) ** 2)); } b.tint(i % 3 ? BZ : '#c08a44').tube(pt, t => s * (.2 - .06 * t), 7); }
    b.pop();
    b.tint(BZ).push(M(0, YDECK + .2, -5.5)).box(.95, .36, 7.0, { seg: .8, b: .03 }); b.pop(); b.tint('#6d4c22'); for (let i = 0; i < 34; i++) { b.push(M(0, YDECK + .386, -2.4 - i * .19)).box(i % 5 ? .3 : .62, .014, .018, { b: .002, seg: 1 }); b.pop(); } // 圭面
    const t1 = strip([...'子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'], 4096, 96, font, { ticks: 120 }), a1 = annulus(3.41, 3.86, YC + .127, t1); p.obj.add(a1); decals.push(t1); parts._t1 = t1; }

  const eqG = new THREE.Group(); eqG.position.set(0, YC, 0); eqG.rotation.x = LAT - Math.PI / 2; parts._eq = eqG;
  // —— 三辰仪 ——
  { const p = P('sanchen', { ex: EX }), b = p.m('bronze'); b.tint('#bd8842', .03);
    for (const s of [-1, 1]) { b.push(M(0, 0, s * .075)).push(Rz).ring(3.24, .18, .07, 140); b.pop(); b.pop(); } b.push(Rx).ring(3.2, .12, .07, 140); b.pop();
    b.tint('#c79049').ring(3.15, .15, .09, 140); // 赤道
    b.push(M(0, 0, 0, 0, 0, EPS)); for (const s of [-1, 1]) { b.tint('#d0a052').push(M(0, s * .085, 0)).ring(3.15, .11, .06, 140); b.pop(); } for (let i = 0; i < 24; i++) { const a = i * TAU / 24; b.push(M(Math.sin(a) * 3.1, 0, Math.cos(a) * 3.1)).cyl(.028, .16, 8); b.pop(); } b.pop(); // 黄道双环
    b.push(M(0, -2.42, 0)); b.tint('#a4763a').ring(2.0, .19, .09, 120); b.teeth(478, 2.03, .014, .07, .09, { taper: .6 }); b.pop(); // 天运环 四百七十八牙
    const t2 = strip(MANSIONS.map(m => m[0]), 4096, 40, font, { size: .82 }); decals.push(t2);
    eqG.add(p.obj); }
  // —— 四游仪、望筒 ——
  { const p = P('siyou', { ex: EX }), b = p.m('bronze'); b.tint('#cf9a4e', .03); for (const s of [-1, 1]) { b.push(M(0, 0, s * .16)).push(Rz).ring(3.0, .17, .085, 130); b.pop(); b.pop(); } for (let i = 0; i < 16; i++) { const a = (i + .5) * TAU / 16; b.push(M(Math.sin(a) * 2.92, Math.cos(a) * 2.92, 0, Math.PI / 2)).cyl(.035, .3, 8); b.pop(); }
    for (const s of [-1, 1]) { b.tint('#a4763a').push(M(0, 0, s * .16)).box(.16, 5.66, .08, { seg: .6, b: .012 }); b.pop(); } b.push(M(0, 0, 0, Math.PI / 2)).cyl(.1, .5, 16); b.pop(); eqG.add(p.obj); }
  { const p = P('wangtong', { ex: [0, 0, 0] }), b = p.m('bronze'); b.tint('#d9ab62').box(5.74, .16, .16, { seg: .5, b: .015, ax: 0 }); for (const s of [-1, 1]) { b.push(M(s * 2.82, 0, 0)).box(.1, .21, .21, { b: .02 }); b.pop(); b.tint('#120d06').push(M(s * 2.873, 0, 0, 0, 0, Math.PI / 2)).cyl(.045, .006, 14); b.pop(); b.tint('#d9ab62'); } parts.siyou.obj.add(p.obj); }

  // —— 浑象 ——
  const { stars, segs } = decodeStars(), gG = new THREE.Group(); gG.position.set(0, YG, ZJ); gG.rotation.x = LAT - Math.PI / 2; parts._gq = gG;
  { const p = P('globe', { ex: [0, 0, 0] }), l = p.m('azure'), g = p.m('gold'); l.tint('#12384f').ball(RG, 72, 40); g.tint('#c9973f').ring(RG + .012, .04, .035, 120, { b: .004 }); g.push(M(0, 0, 0, 0, 0, EPS)).ring(RG + .016, .04, .05, 120, { b: .004 }); g.pop(); g.tint('#8f6a2c');
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24, c = V(Math.sin(a), 0, Math.cos(a)).applyMatrix4(M(0, 0, 0, 0, 0, EPS)).multiplyScalar(RG + .02); g.push(M(c.x, c.y, c.z)).ball(.022, 8, 5); g.pop(); }
    p.m('bronze').tint(BZ).push(M(0, -RG - .06, 0)).cyl(.62, .1, 40); p.m('bronze').teeth(90, .63, .025, .06, .1); p.m('bronze').pop(); for (const s of [-1, 1]) { p.m('bronze').push(M(0, s * (RG + .12), 0)).cyl(.07, .32, 14); p.m('bronze').pop(); } gG.add(p.obj); }
  { const p = P('stars', { ex: [0, 0, 0] }), g = p.m('gold'), w = p.m('paint'), pos = stars.map(s => eqv(s[0] * D, s[1] * D));
    const NP = eqv(192.859 * D, 27.128 * D), NC = eqv(266.405 * D, -28.936 * D), NB = V().crossVectors(NP, NC); w.tint('#9fb9bd'); // 天河：螺钿碎点
    for (let i = 0; i < 5200; i++) { const L = rnd() * TAU, cw = Math.pow(.5 + .5 * Math.cos(L), 1.5); if (rnd() > .42 + .58 * cw) continue; const sg = (rnd() + rnd() + rnd() - 1.5) * (.13 + .1 * cw), q = NC.clone().multiplyScalar(Math.cos(L) * Math.cos(sg)).addScaledVector(NB, Math.sin(L) * Math.cos(sg)).addScaledVector(NP, Math.sin(sg)), rift = Math.abs(sg - .02 - .03 * Math.sin(L * 5)) < .022 * cw + .004; if (rift && rnd() < .8) continue;
      const a = V(0, 1, 0).cross(q).normalize(), c = V().crossVectors(q, a), s = rr(.006, .017), o = q.clone().multiplyScalar(RG + .0025); w.tint(['#b9cfd0', '#8fb0b6', '#d8d9c6', '#7d9fa8'][i % 4]); const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const v = o.clone().addScaledVector(a, x * s).addScaledVector(c, y * s * rr(.6, 1.2)); return w.v(v.x, v.y, v.z, q.x, q.y, q.z, 0, 0, 0); }); w.q(...k); }
    const RS = [.058, .047, .038, .03, .023]; g.tint('#e0b45c'); pos.forEach((q, i) => { const r = RS[stars[i][2]], a = (Math.abs(q.y) > .95 ? V(1, 0, 0) : V(0, 1, 0)).cross(q).normalize(), c = V().crossVectors(q, a); g.push(new THREE.Matrix4().makeBasis(a, q, c).setPosition(q.clone().multiplyScalar(RG - .002))).lathe([[r, 0], [r * .8, r * .42], [0, r * .62]], 9, { crease: 2 }); g.pop(); });
    g.tint('#a87f38'); for (const [i, j] of segs) { const A = pos[i], B = pos[j], an = A.angleTo(B); if (an > 1 || an < 1e-4) continue; const n = Math.max(1, Math.ceil(an / .09)), ax = V().crossVectors(A, B).normalize(), pr = []; for (let k = 0; k <= n; k++) { const q = A.clone().applyAxisAngle(ax, an * k / n), o = q.clone().multiplyScalar(RG + .005); pr.push([-1, 1].map(s => { const v = o.clone().addScaledVector(ax, s * .0095); return g.v(v.x, v.y, v.z, q.x, q.y, q.z, 0, 0, 0); })); if (k) g.q(pr[k - 1][0], pr[k][0], pr[k][1], pr[k - 1][1]); } }
    parts.globe.obj.add(p.obj);
    // 二十八宿名
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8; tx.colorSpace = THREE.SRGBColorSpace; tx.userData.draw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 1024, 512); c.font = `104px ${font}`; c.fillStyle = '#f0c979'; c.textAlign = 'center'; c.textBaseline = 'middle'; MANSIONS.forEach((m, i) => c.fillText(fan(m[0]), (i % 8 + .5) * 128, (Math.floor(i / 8) + .5) * 128)); tx.needsUpdate = true; }; tx.userData.draw(); decals.push(tx);
    const G = { p: [], n: [], u: [], i: [] }; MANSIONS.forEach((m, i) => { const q = eqv(m[1] * D + .075, m[2] * D + (m[2] > 0 ? .1 : -.1)), a = V(0, 1, 0).cross(q).normalize(), c = V().crossVectors(q, a), N = G.p.length / 3, s = .105; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = q.clone().multiplyScalar(RG).addScaledVector(a, x * s).addScaledVector(c, y * s).normalize().multiplyScalar(RG + .008); G.p.push(v.x, v.y, v.z); G.n.push(q.x, q.y, q.z); G.u.push((i % 8 + (x + 1) / 2) / 8, 1 - (Math.floor(i / 8) + (1 - y) / 2) / 4); } G.i.push(N, N + 1, N + 2, N, N + 2, N + 3); });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); ge.setIndex(G.i); const me = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .4, metalness: .3, depthWrite: false, emissive: '#6b4a18', emissiveIntensity: .35 })); me.userData.decal = true; p.obj.add(me); }
  // 七曜珠
  const beads = {}; for (const [n, c, r] of [['日', '#d8391f', .115], ['月', '#f3efe2', .1], ['水', '#3b4a58', .055], ['金', '#f2e6b8', .07], ['火', '#c4472c', .06], ['木', '#4f8a6a', .068], ['土', '#c9a24a', .065]]) { const p = P('bead' + n), m = p.m('paint'); m.tint(c).ball(r, 20, 14); p.m('gold').tint('#c9973f').ring(r + .012, .02, .02, 28); beads[n] = p; parts.globe.obj.add(p.obj); } parts._beads = beads;
  // 木地柜、天经、地浑
  { const p = P('cabinet', { ex: [0, 0, 0] }), a = p.m('lacq'), w = p.m('wood'), b = p.m('bronze'), S = 2.75, y0 = 11.5, y1 = YG - .06; b.tint(BZ).push(M(0, YG, ZJ)).ring(RG + .32, .2, .09, 110); b.pop(); for (const s of [-1, 1]) { b.push(M(s * .07, YG, ZJ)).push(Rx).ring(RG + .3, .17, .05, 110); b.pop(); b.pop(); }
    const hole = Array.from({ length: 64 }, (_, i) => [Math.cos(-i * TAU / 64) * (RG + .16), Math.sin(-i * TAU / 64) * (RG + .16)]); a.tint(COL.beam).push(M(0, y1 - .06, ZJ, Math.PI / 2)).prism([[-S - .12, -S - .12], [S + .12, -S - .12], [S + .12, S + .12], [-S - .12, S + .12]], .13, { b: .03, holes: [hole] }); a.pop();
    for (const x of [-1, 1]) for (const z of [-1, 1]) { a.tint(COL.post, .05).push(M(x * S, (y0 + y1) / 2, ZJ + z * S)).box(.3, y1 - y0, .3, { seg: .8 }); a.pop(); }
    for (let k = 0; k < 4; k++) { const T = M(0, 0, ZJ, 0, k * Math.PI / 2); a.push(T); w.push(T); a.tint(COL.beam, .05); for (const y of [y0 + .16, y0 + 1.0, y1 - .2]) { a.push(M(0, y, S)).box(2 * S, .2, .22, { seg: .9 }); a.pop(); } for (const x of [-.95, .95]) { a.push(M(x, (y0 + y1) / 2, S)).box(.16, y1 - y0 - .2, .2, { seg: .9 }); a.pop(); }
      for (const x of [-1.8, 0, 1.8]) { w.tint(COL.pale, .1).push(M(x, y0 + .58, S - .04)).box(1.6, .66, .08, { seg: .7 }); w.pop(); w.tint(COL.plank, .1).push(M(x, y0 + 1.68, S - .04)).box(1.6, 1.2, .08, { seg: .7 }); w.pop(); a.tint(COL.gold).push(M(x, y0 + 1.68, S + .03)).prism([[-.5, 0], [-.3, -.22], [0, -.36], [.3, -.22], [.5, 0], [.3, .22], [0, .36], [-.3, .22]], .04, { b: .012, holes: [[[-.36, 0], [-.2, .15], [0, .25], [.2, .15], [.36, 0], [.2, -.15], [0, -.25], [-.2, -.15]]] }); a.pop(); a.tint(COL.beam, .05); } a.pop(); w.pop(); } }
  parts._decals = decals; void Mesher; return parts;
}
