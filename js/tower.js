// 台体、木阁、平坐与脱摘板屋。单位：宋尺。南为 +Z，东为 +X。
// 「其制为台，四方而再重，上狭下广……四面以巨枋木为柱，柱间各设广桄，周以板壁」
import { Part, V, M, TAU, rr, rnd, reseed, curve } from './kit.js';

export const Y0 = 1, YMID = 11.5, YDECK = 18.2, YC = 26.65, ZJ = 5.6;       // 地面、台中隔、台面、浑仪心、机轮轴位置
export const hw = y => 10.5 - (y - Y0) / 17.2 * 1.9;                        // 收分
export const COL = { post: '#74291a', beam: '#67281b', plank: '#9a6a42', plankD: '#7b5233', pale: '#b98a5b', roof: '#6f5138', tile: '#3e5f55', stone: '#8d9087', green: '#3f6d5c', gold: '#c08d3e', paper: '#e8d9b4', black: '#1c1a19' };

// 斗：上方下收
const dou = (m, x, y, z, s) => { m.push(M(x, y + s * .36, z)).box(s, s * .4, s, { b: .015, seg: 9 }); m.pop(); m.push(M(x, y + s * .08, z)).cube(s * .7, s * .18, s * .7, 1.42); m.pop(); };
// 拱：两端卷杀
const gong = (m, x, y, z, L, h, t, ry = 0) => {
  const p = [[-L / 2 + h * 1.1, 0], [L / 2 - h * 1.1, 0], [L / 2 - h * .5, h * .14], [L / 2 - h * .14, h * .42], [L / 2, h * .8], [L / 2, h * 1.05], [-L / 2, h * 1.05], [-L / 2, h * .8], [-L / 2 + h * .14, h * .42], [-L / 2 + h * .5, h * .14]];
  m.push(M(x, y, z, 0, ry, 0)).prism(p, t, { b: .015 }); m.pop();
};
// 一朵斗拱，底在原点，向 +z 出跳
export const dougong = (p, mat, s = 1, tiers = 2) => {
  const a = p.m('lacq'), g = COL.green, r = '#8a3a22'; a.push(mat).push(M(0, 0, 0, 0, 0, 0, s));
  a.tint(r, .1); dou(a, 0, 0, 0, .56); let z = 0, y = .36;
  for (let i = 0; i < tiers; i++) {
    a.tint(g, .15); gong(a, 0, y, z, i ? 1.0 : .95, .2, .16); a.tint(r, .1); gong(a, 0, y, z + .12, 1.0 + i * .1, .2, .15, Math.PI / 2);
    z += .42; y += .21; a.tint('#a3532f', .15); for (const x of [-.4, .4]) dou(a, x, y, z - .42, .2); dou(a, 0, y, z, .22); y += .12;
  }
  a.tint(g, .15); gong(a, 0, y, z, 1.05, .19, .15); a.tint('#a3532f', .12); for (const x of [-.44, 0, .44]) dou(a, x, y + .2, z, .19);
  a.pop(); a.pop();
};

const SIDES = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
const X = (u, y, inn) => Math.abs(u) <= inn ? u : Math.sign(u) * (inn + (Math.abs(u) - inn) * (hw(y) - inn) / (10.5 - inn));

function planks(p, u0, u1, y0, y1, inn, o = {}) {
  if (u0 > u1) [u0, u1] = [u1, u0];
  const m = p.m('wood'), n = Math.max(1, Math.round(Math.abs(u1 - u0) / (o.w || .56))), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const u = u0 + w * (i + .5), a = V(X(u, y0, inn), y0, hw(y0) - .3 + rr(-.02, .02)), b = V(X(u, y1, inn), y1, hw(y1) - .3 + rr(-.02, .02));
    const ww = w * (X(u + .01, (y0 + y1) / 2, inn) - X(u - .01, (y0 + y1) / 2, inn)) / .02;
    m.tint(o.c || COL.plank, .16).beam(a, b, ww - .018, .13, { up: V(0, 0, 1), seg: 1.1, b: .014 });
  }
}
// 直棂窗，内衬纸
function lattice(p, u0, u1, y0, y1, inn, z = null) {
  const a = p.m('lacq'), Z = y => z === null ? hw(y) - .3 : z, W = u1 - u0, n = Math.round(W / .3), um = (u0 + u1) / 2;
  a.tint(COL.green, .1);
  for (let i = 1; i < n; i++) { const u = u0 + W * i / n; a.beam(V(X(u, y0, inn), y0, Z(y0)), V(X(u, y1, inn), y1, Z(y1)), .1, .1, { up: V(0, 0, 1), seg: 1.6, b: .012 }); }
  for (const f of [.33, .67]) { const y = y0 + (y1 - y0) * f; a.push(M(um, y, Z(y) - .02)).box(W, .09, .05, { seg: 3 }); a.pop(); }
  a.tint(COL.beam, .08);
  for (const y of [y0, y1]) { a.push(M(um, y, Z(y))).box(W + .2, .2, .24, { seg: 1.6 }); a.pop(); }
  for (const u of [u0, u1]) a.beam(V(X(u, y0, inn), y0, Z(y0)), V(X(u, y1, inn), y1, Z(y1)), .2, .24, { up: V(0, 0, 1), seg: 1.4 });
  const q = p.m('paper').tint(COL.paper, .04), g = 6;
  for (let i = 0; i < g; i++) { // 纸面分格供光照
    const ua = u0 + W * i / g, ub = u0 + W * (i + 1) / g, k = (u, y) => q.v(X(u, y, inn), y, Z(y) - .09, 0, 0, 1, u, y, 0);
    const c = k(ua, y0), d = k(ub, y0), e = k(ub, (y0 + y1) / 2), f = k(ua, (y0 + y1) / 2), h = k(ub, y1), j = k(ua, y1); q.q(c, d, e, f); q.q(f, e, h, j);
  }
}
// 双扉板门 / 格扇
function leaf(p, w, h, { lat = false, side = 1 } = {}) { // 轴在 x=0, 向 +x*side 展开, 底 y=0
  const a = p.m('lacq'), x = side * w / 2;
  if (!lat) {
    const n = 4; for (let i = 0; i < n; i++) { a.tint(COL.post, .1).push(M(side * (i + .5) * w / n, h / 2, 0)).box(w / n - .01, h, .13, { seg: 1.2 }); a.pop(); }
    const g = p.m('bronze').tint(COL.gold); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { g.push(M(side * (c + .5) * w / 4, h * (.14 + .18 * r), .07, Math.PI / 2)).lathe([[.085, 0], [.08, .03], [.05, .065], [0, .08]], 10); g.pop(); }
    g.push(M(side * (w - .24), h * .5, .1, Math.PI / 2)).ring(.17, .045, .05, 20); g.pop();
  } else {
    a.tint(COL.beam, .08); for (const u of [.06, w - .06]) { a.push(M(side * u, h / 2, 0)).box(.13, h, .14, { seg: 1.3 }); a.pop(); }
    for (const y of [.07, h * .3, h * .36, h - .07]) { a.push(M(x, y, 0)).box(w - .2, .13, .13, { seg: 1.4 }); a.pop(); }
    a.tint(COL.green, .1).push(M(x, h * .165, 0)).box(w - .24, h * .27 - .08, .06, { seg: .9 }); a.pop();
    const y0 = h * .36, H = h - y0 - .1; a.tint(COL.green, .1);
    for (let i = 1; i < 7; i++) { a.push(M(side * (.1 + (w - .2) * i / 7), y0 + H / 2, 0)).box(.055, H, .07, { seg: 1.6 }); a.pop(); }
    for (let i = 1; i < 6; i++) { a.push(M(x, y0 + H * i / 6, 0)).box(w - .2, .055, .06, { seg: 1.6 }); a.pop(); }
    const q = p.m('paper').tint(COL.paper, .04), v = (u, y) => q.v(side * u, y, -.02, 0, 0, 1, u, y, 0), i4 = [v(.1, y0), v(w - .1, y0), v(w - .1, h - .1), v(.1, h - .1)]; side > 0 ? q.q(...i4) : q.q(...i4.reverse());
  }
}

function eave(p, W, yT, zT, zE, drop, { ov = .75, lift = .22, wall = 0 } = {}) { // 一层披檐：正面 + 两侧小披
  const t = p.m('tile'), wd = p.m('wood'), D = zE - zT, H = W / 2;
  const f = (k, e) => yT - drop * (k * 1.25 - .25 * k * k) + lift * Math.pow(Math.max(0, e), 3) * k; // k: 0 脊 → 1 檐; e: 近角程度
  const row = (P0, P1, ef) => { // 一垄筒瓦
    const n = 7, pts = []; for (let i = 0; i <= n; i++) { const k = i / n, q = P0.clone().lerp(P1, k); q.y = f(q.k0 = (P0.k + (P1.k - P0.k) * k), ef) + .045; pts.push(q); }
    t.tint(COL.tile, .14).tube(pts, u => .072 * (1 + .13 * ((u * 3.5) % 1)), 6, { cap: false });
    const e = pts[n], d = pts[n].clone().sub(pts[n - 1]).normalize(); t.push(M(e.x, e.y, e.z, Math.PI / 2 - Math.asin(d.y) * 0, Math.atan2(d.x, d.z), 0)); t.pop();
    t.tint('#53776a', .1).push(M(e.x, e.y - .005, e.z).multiply(M(0, 0, 0, 0, Math.atan2(d.x, d.z), 0)).multiply(M(0, 0, 0, Math.PI / 2, 0, 0))).cyl(.088, .05, 10); t.pop();
  };
  const n = Math.round((W + 2 * ov) / .27);
  for (let i = 0; i <= n; i++) {
    const x = -H - ov + (W + 2 * ov) * i / n, over = Math.max(0, Math.abs(x) - H) / ov, a = V(Math.sign(x) * Math.min(Math.abs(x), H + ov * over), 0, zT + D * over), b = V(x, 0, zE);
    if (over > .92) continue; a.k = over; b.k = 1; row(a, b, Math.abs(x) / (H + ov));
  }
  for (const s of [-1, 1]) for (let z = zT + D - .3; z > wall; z -= .27) { const over = Math.max(0, z - zT) / D; if (over > .92) continue; const a = V(s * (H + ov * over), 0, z), b = V(s * (H + ov), 0, z); a.k = over; b.k = 1; row(a, b, Math.max(0, 1 - (zE - z) / D * .6)); }
  // 望板
  const u = (x, z, k, e) => V(x, f(k, e) - .03, z), g = 14;
  wd.tint(COL.plankD, .1);
  const face = (a, b, c, d) => { const nn = V().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize(), q = (v, s) => wd.v(v.x, v.y - (s < 0 ? .06 : 0), v.z, nn.x * s, nn.y * s, nn.z * s, v.x, v.z, v.y); wd.q(q(a, 1), q(b, 1), q(c, 1), q(d, 1)); wd.q(q(d, -1), q(c, -1), q(b, -1), q(a, -1)); };
  for (let i = 0; i < g; i++) {
    const s0 = -1 + 2 * i / g, s1 = -1 + 2 * (i + 1) / g, e0 = Math.abs(s0), e1 = Math.abs(s1);
    face(u(s0 * (H + ov), zE, 1, e0), u(s1 * (H + ov), zE, 1, e1), u(s1 * H, zT, 0, e1), u(s0 * H, zT, 0, e0));
  }
  for (const s of [-1, 1]) { const A = u(s * (H + ov), zE, 1, 1), B = u(s * (H + ov), wall, 1, .2), C = u(s * H, wall, 0, 0), E = u(s * H, zT, 0, 0); s > 0 ? face(A, B, C, E) : face(B, A, E, C); }
  // 檐口与戗脊
  wd.tint(COL.beam, .08); const ed = []; for (let i = 0; i <= 20; i++) { const s = -1 + 2 * i / 20; ed.push(V(s * (H + ov), f(1, Math.abs(s)) - .1, zE - .03)); } wd.strip(ed, V(0, 0, 1), .07, .13);
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(V(s * (H + ov * k * 1.03), f(k, k) + .13 + (k > .8 ? (k - .8) * .5 : 0), zT + D * k * 1.03)); }
    t.tint('#2f4a43', .06).tube(pts, .1, 8); const e = pts[8]; t.push(M(e.x, e.y + .08, e.z)).ball(.12, 10, 6); t.pop();
  }
  t.tint('#2f4a43', .06).push(M(0, yT + .1, zT)).box(W + .1, .2, .2, { seg: 1.5 }); t.pop();
}

export function buildTower() {
  reseed(11); const parts = {}; const P = (n, o) => (parts[n] = new Part(n, o));

  // —— 石座 ——
  { const p = P('plinth'), s = p.m('stone'); s.tint(COL.stone, .05);
    for (const [y, h, w] of [[.12, .3, 24.6], [.36, .18, 24.0], [.62, .36, 23.2], [.89, .22, 24.2]]) { s.push(M(0, y, 0)).box(w, h, w, { seg: 1.5, b: .05 }); s.pop(); }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { s.tint(COL.stone, .1).push(M(-11 + i * 2, 1.0, -11 + j * 2)).box(1.97, .08, 1.97, { b: .02, seg: 1.2 }); s.pop(); }
    for (let k = 0; k < 4; k++) { // 南北踏道与壶门
      s.push(M(0, 0, 0, 0, k * Math.PI / 2)); for (let i = 0; i < 9; i++) { s.tint('#7d827a', .06).push(M(-10 + i * 2.5, .62, 11.62)).prism([[-.95, -.12], [.95, -.12], [.95, .02], [.6, .13], [.25, .08], [0, .15], [-.25, .08], [-.6, .13], [-.95, .02]], .06, { b: .02 }); s.pop(); }
      if (k % 2 === 0) for (const x of [-7.35, 7.35]) for (let i = 0; i < 3; i++) { s.tint(COL.stone, .06).push(M(x, .2 + i * .3, 13.1 - i * .42)).box(2.8, .3, .8 + 0 * i, { seg: 1.3, b: .03 }); s.pop(); } s.pop(); } }

  // —— 台架：柱与桄 ——
  { const p = P('frame'), a = p.m('lacq');
    const post = (x0, z0, x1, z1, w) => a.tint(COL.post, .08).beam(V(x0, Y0, z0), V(x1, YDECK - .5, z1), w, w, { up: V(0, 0, 1), seg: 1.1, b: .05 });
    const b = hw(Y0) - .3, t = hw(YDECK - .5) - .3;
    for (const x of [-1, 1]) for (const z of [-1, 1]) { post(x * b, z * b, x * t, z * t, .82);
      p.m('stone').tint(COL.stone).push(M(x * b, 1.12, z * b)).lathe([[.75, 0], [.78, .08], [.7, .2], [.55, .25]], 20); p.m('stone').pop(); }
    for (const [k, r] of Object.entries(SIDES)) {
      const inn = k === 'S' ? 4.9 : 0, fr = P('fr' + k).m('lacq'); a.push(M(0, 0, 0, 0, r)); fr.push(M(0, 0, 0, 0, r));
      for (const u of k === 'S' ? [-5.15, 5.15] : [-3.5, 3.5]) fr.tint(COL.post, .08).beam(V(X(u, Y0, inn), Y0, hw(Y0) - .32), V(X(u, 17.6, inn), 17.6, hw(17.6) - .32), .62, .6, { up: V(0, 0, 1), seg: 1.1, b: .04 });
      const lv = k === 'S' ? [[1.35, .6, 5.3], [6.55, .5, 5.3], [11.75, .55, 0], [17.35, .62, 0]] : [[1.35, .6, 0], [6.55, .5, 0], [11.75, .55, 0], [17.35, .62, 0]];
      for (const [y, h, gap] of lv) for (const s of gap ? [-1, 1] : [0]) { const H = hw(y) - .3, L = gap ? H - gap : 2 * H, cx = gap ? s * (gap + H) / 2 : 0, m = y > 5 && y < 13 ? fr : a; m.tint(COL.beam, .08).push(M(cx, y, hw(y) - .24)).box(L, h, .56, { seg: 1.2, b: .035 }); m.pop(); }
      a.pop(); fr.pop();
    }
    // 台内：枢梁二、天梁二、台中隔梁
    const w = P('inner').m('wood'); w.tint(COL.plankD, .1);
    for (const z of [-6.35, -2.25]) { w.push(M(0, 6.42, z)).box(19.2, .62, .5, { seg: 1.3, b: .03 }); w.pop(); for (const x of [-7.4, 7.4]) { w.push(M(x, 3.6, z)).box(.5, 5.1, .5, { seg: 1.1 }); w.pop(); } }
    for (const z of [-6.35, -2.25]) { w.push(M(0, 14.55, z)).box(18.0, .62, .55, { seg: 1.3, b: .03 }); w.pop(); for (const x of [-7.4, 7.4]) { w.push(M(x, 10.4, z)).box(.48, 7.8, .48, { seg: 1.1 }); w.pop(); } }
  }

  // —— 台中隔(置浑象) ——
  { const p = P('floor', { ex: [0, 0, 0] }), w = p.m('wood');
    for (let i = 0; i < 15; i++) { w.tint(COL.pale, .13).push(M(0, YMID - .1, .9 + i * .56)).box(17.6, .2, .54, { seg: 1.3 }); w.pop(); }
    for (const x of [-7.6, -4.9, -2.2, 2.2, 4.9, 7.6]) { w.tint(COL.plankD, .1).push(M(x, YMID - .42, 4.7)).box(.36, .44, 8.4, { seg: 1.2 }); w.pop(); } }

  // —— 四面板壁 ——
  for (const [k, r] of Object.entries(SIDES)) {
    const e = { S: [0, 0, 11], N: [0, 0, -11], E: [13, 0, 0], W: [-13, 0, 0] }[k], p = P('wall' + k, { shell: true, ex: e }), inn = k === 'S' ? 4.9 : 0;
    for (const kk of ['wood', 'lacq', 'paper', 'bronze']) p.m(kk).at(M(0, 0, 0, 0, r));
    if (k !== 'S') {
      for (const [y0, y1] of [[1.6, 6.35], [6.75, 11.5]]) for (const [a, b] of [[-10.05, -3.85], [-3.2, 3.2], [3.85, 10.05]]) planks(p, a, b, y0, y1, inn);
      for (const [a, b] of [[-10.05, -3.85], [3.85, 10.05]]) planks(p, a, b, 12, 17.1, inn);
      planks(p, -3.2, 3.2, 12, 13.3, inn, { c: COL.plankD }); lattice(p, -3.15, 3.15, 13.45, 16.9, inn);
      const w = p.m('lacq'); for (const [y, u0, u1] of [[3.95, -10, 10], [9.1, -10, 10]]) { w.tint(COL.beam, .08).push(M(0, y, hw(y) - .2)).box(2 * hw(y) - 1.2, .26, .18, { seg: 1.3 }); w.pop(); void u0; void u1; }
    } else {
      for (const s of [-1, 1]) { // 隔下二门
        planks(p, s * 5.5, s * 5.95, 1.6, 6.35, inn, { w: .45 }); planks(p, s * 8.8, s * 10.05, 1.6, 6.35, inn, { w: .45 }); planks(p, s * 5.95, s * 8.8, 5.75, 6.35, inn);
        const a = p.m('lacq'); a.tint(COL.beam, .06).push(M(s * 7.36, 5.65, 9.72)).box(3.1, .26, .4, { seg: 1.2 }); a.pop(); for (const x of [5.92, 8.8]) { a.push(M(s * x, 3.6, 9.85)).box(.24, 4.2, .4, { seg: 1.2 }); a.pop(); }
        for (const q of [-1, 1]) { for (const kk of ['lacq', 'bronze', 'paper']) p.m(kk).push(M(s * 7.36 + q * 1.33, 1.6, 9.82, -.09, 0, 0)); leaf(p, 1.32, 3.95, { side: -q }); for (const kk of ['lacq', 'bronze', 'paper']) p.m(kk).pop(); }
        planks(p, s * 5.5, s * 10.05, 6.8, 11.5, inn); planks(p, s * 5.5, s * 10.05, 12, 17.05, inn);
      }
      // 隔上南向一门：双扉敞开，可见浑象
      const a = p.m('lacq'); a.tint(COL.beam, .06).push(M(0, 16.75, hw(16.7) - .25)).box(9.7, .55, .5, { seg: 1.2 }); a.pop();
      for (const s of [-1, 1]) { a.tint(COL.post, .06).push(M(s * 3.0, 14.4, hw(14.4) - .25)).box(.34, 4.9, .5, { seg: 1.2 }); a.pop();
        for (const kk of ['lacq', 'bronze', 'paper']) p.m(kk).push(M(s * 3.2, 12.5, hw(12.5) + .02, -.11, s * -.16, 0)); leaf(p, 1.62, 3.95, { lat: true, side: s }); for (const kk of ['lacq', 'bronze', 'paper']) p.m(kk).pop(); }
      for (const s of [-1, 1]) planks(p, s * 3.2, s * 4.85, 12, 16.5, inn, { c: COL.plankD });
    }
  }

  // —— 木阁五层 ——
  { const p = P('pagoda', { shell: true, ex: [0, 0, 15] }), a = p.m('lacq'), w = p.m('wood'), Z = 10, W = 9.4;
    for (let s = 1; s <= 5; s++) {
      const y = 1.15 + 2 * (5 - s), doors = s === 1 ? [-2.95, 0, 2.95] : [0], dw = s === 1 ? .82 : .95;
      a.tint(COL.beam, .08).push(M(0, y + .1, Z)).box(W, .22, .42, { seg: 1.1 }); a.pop(); a.push(M(0, y + 1.68, Z)).box(W, .22, .3, { seg: 1.1 }); a.pop();
      const xs = [-W / 2 + .12, W / 2 - .12, ...doors.flatMap(d => [d - dw - .1, d + dw + .1])];
      for (const x of xs) { a.tint(COL.post, .08).push(M(x, y + .95, Z)).box(.22, 1.6, .3, { seg: .8 }); a.pop(); dougong(p, M(x, y + 1.72, Z + .06), .4, 1); }
      const cuts = [-W / 2 + .23, ...doors.flatMap(d => [d - dw - .21, d + dw + .21]), W / 2 - .23];
      for (let i = 0; i < cuts.length; i += 2) { const u0 = cuts[i], u1 = cuts[i + 1]; if (u1 - u0 < .3) continue;
        const mid = u1 - u0 > 2 ? [[u0, (u0 + u1) / 2 - .06], [(u0 + u1) / 2 + .06, u1]] : [[u0, u1]];
        for (const [c, d] of mid) lattice(p, c + .1, d - .1, y + .62, y + 1.5, 99, Z + .02);
        a.tint(COL.green, .12).push(M((u0 + u1) / 2, y + .37, Z)).box(u1 - u0, .32, .08, { seg: .9 }); a.pop(); }
      for (const d of doors) { a.tint(COL.gold, .05).push(M(d, y + 1.53, Z + .03)).prism([[-dw, .08], [-dw, -.12], [-dw * .7, -.03], [-dw * .35, -.07], [0, .01], [dw * .35, -.07], [dw * .7, -.03], [dw, -.12], [dw, .08]], .1, { b: .012 }); a.pop(); }
      if (s > 1) eave(p, W + .1, y + 2.2, Z - .1, Z + 1.0, .5, { wall: hw(y + 2) - .4 }); else eave(p, W + .5, y + 2.95, 9.1, Z + 1.35, 1.25, { ov: .95, lift: .34, wall: 8.6 });
      if (s < 5) for (const q of [-1, 1]) { // 小勾栏
        const L = W / 2 - 1.15, cx = q * (1.2 + L / 2); a.tint(COL.post, .08); for (const yy of [.28, .56]) { a.push(M(cx, y + yy, Z + .32)).box(L, .07, .07, { seg: 1.4, b: .01 }); a.pop(); }
        for (let i = 0; i <= 5; i++) { a.push(M(cx - L / 2 + L * i / 5, y + .34, Z + .32)).box(.075, .56, .075, { seg: 2, b: .01 }); a.pop(); } a.push(M(cx, y + .1, Z + .28)).box(L + .1, .12, .3, { seg: 1.2 }); a.pop(); }
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { w.tint(COL.plank, .1).push(M(s * (W / 2 - .02), 6.2, 9.78 - i * .5)).box(.1, 10.1, .48, { seg: 1 }); w.pop(); }
  }

  // —— 胡梯 ——
  { const p = P('stair', { ex: [-6, 0, 0] }), w = p.m('wood');
    const fl = (x, z0, y0, z1, y1, n, rail = 1) => { w.tint(COL.plankD, .1); for (const s of [-.62, .62]) w.beam(V(x + s, y0, z0), V(x + s, y1, z1), .12, .5, { seg: 1.3 }); for (let i = 1; i < n; i++) { const k = i / n; w.tint(COL.pale, .14).push(M(x, y0 + (y1 - y0) * k + .1, z0 + (z1 - z0) * k)).box(1.24, .1, .5, { seg: 1.3 }); w.pop(); }
      if (rail) for (const s of [-.62, .62]) { for (let i = 0; i <= 5; i++) { const k = i / 5; w.tint(COL.post, .1).push(M(x + s, y0 + (y1 - y0) * k + .75, z0 + (z1 - z0) * k)).box(.1, 1.4, .1, { seg: 2 }); w.pop(); } w.beam(V(x + s, y0 + 1.45, z0), V(x + s, y1 + 1.45, z1), .1, .12, { seg: 1.4 }); } };
    fl(-7.9, -8.3, 1.0, 1.2, YMID, 18); fl(-7.0, 8.0, YMID, 1.4, YDECK - .35, 13, 0); }

  // —— 平坐：台面、铺作、勾栏 ——
  { const p = P('deck', { ex: [0, 3, 0] }), w = p.m('wood'), a = p.m('lacq'), E = 9.9;
    for (let i = 0; i < 29; i++) { w.tint(COL.pale, .13).push(M(0, YDECK - .12, -E + .34 + i * .683)).box(2 * E, .24, .67, { seg: 1.25 }); w.pop(); }
    for (const [k, r] of Object.entries(SIDES)) { void k; const T = M(0, 0, 0, 0, r);
      a.push(T); a.tint(COL.beam, .06).push(M(0, YDECK - .3, E - .02)).box(2 * E + .16, .44, .24, { seg: 1.2 }); a.pop(); a.tint(COL.green, .08).push(M(0, YDECK - .62, E - .3)).box(2 * E - .4, .24, .26, { seg: 1.2 }); a.pop();
      const R = E - .22, n = 9; // 勾栏：望柱、寻杖、勾片
      for (let i = 0; i < n; i++) { const x = -R + 2 * R * i / n; a.tint(COL.post, .07).push(M(x, YDECK + .72, R)).box(.24, 1.45, .24, { seg: .8 }); a.pop(); const g = p.m('bronze').tint(COL.gold).push(T).push(M(x, YDECK + 1.44, R)); g.lathe([[.13, 0], [.15, .03], [.09, .07], [.15, .15], [.14, .24], [.06, .33], [0, .38]], 12); g.pop(); g.pop();
        const L = 2 * R / n, c = x + L / 2; a.tint(COL.post, .07).push(M(c, YDECK + 1.18, R, 0, 0, Math.PI / 2)).cyl(.075, L - .2, 10); a.pop();
        for (const y of [.16, .86]) { a.push(M(c, YDECK + y, R)).box(L - .22, .11, .12, { seg: 1.2 }); a.pop(); } a.push(M(c, YDECK + 1.0, R)).box(.14, .24, .12, { seg: 1 }); a.pop();
        const l = (L - .24) / 2, h = .58, y = YDECK + .51; a.tint(COL.green, .1); // 勾片造
        for (const q of [-1, 1]) for (const [x0, y0, x1, y1] of [[-.5, .5, -.12, .5], [-.12, .5, -.12, .1], [-.12, .1, .5, .1], [-.5, -.1, .12, -.1], [.12, -.1, .12, -.5], [-.3, .1, -.3, -.1], [.3, -.1, .3, .5], [-.3, -.1, -.3, -.5]]) a.beam(V(c + q * l / 2 + x0 * l, y + y0 * h, R), V(c + q * l / 2 + x1 * l + 1e-4, y + y1 * h + 1e-4, R), .06, .055, { up: V(0, 0, 1), seg: 3, b: .008 });
      }
      a.pop(); for (let i = 0; i < 8; i++) dougong(p, T.clone().multiply(M(-hw(16.9) + .6 + (2 * hw(16.9) - 1.2) * i / 7, 16.72, hw(17) - .08)), .92, 2);
    } }

  // —— 脱摘板屋 ——
  const RH = 35.5, RL = 8.1, RD = 8.7;
  const ry = (t, x) => RH - 5.1 * (.74 * (1 - Math.pow(Math.max(0, 1 - t), 1.5)) + .26 * t) + (.22 + .5 * t * t) * Math.pow(Math.abs(x) / RL, 2.6);
  { const p = P('pav', { shell: true, ex: [0, 11.5, 0] }), a = p.m('lacq'), w = p.m('wood'), q = 5.95;
    const ps = [[-q, -q], [q, -q], [-q, q], [q, q], [-q, 0], [q, 0]];
    for (const [x, z] of ps) { a.tint(COL.post, .06).push(M(x, (YDECK + 29.7) / 2, z)).cyl(.36, 29.7 - YDECK, 20, { r2: .32, grain: 'y' }); a.pop(); const s = p.m('stone').tint(COL.stone).push(M(x, YDECK, z)); s.lathe([[.62, 0], [.64, .1], [.52, .22], [.4, .25]], 20); s.pop(); }
    // 分段车削柱身，保住光照细分
    for (const s of [-1, 1]) {
      a.tint(COL.green, .06).push(M(0, 29.25, s * q)).box(2 * q + 1.2, .78, .42, { seg: 1.1, b: .04 }); a.pop(); a.tint(COL.beam, .05).push(M(0, 28.45, s * q)).box(2 * q, .34, .26, { seg: 1.1 }); a.pop(); a.push(M(0, 29.76, s * q)).box(2 * q + 1.4, .2, .72, { seg: 1.1 }); a.pop();
      a.tint(COL.green, .06).push(M(s * q, 29.25, 0)).box(.42, .78, 2 * q + 1.2, { seg: 1.1, b: .04 }); a.pop(); a.tint(COL.beam, .05).push(M(s * q, 29.76, 0)).box(.72, .2, 2 * q + 1.4, { seg: 1.1 }); a.pop();
      for (const x of [-1, 1]) { a.tint(COL.gold, .05).push(M(x * (q - 1.0), 28.55, s * q)).prism([[-x * .72, .3], [-x * .72, -.5], [-x * .4, -.36], [0, -.1], [x * .35, .06], [x * .8, .12], [x * .8, .3]], .16, { b: .02 }); a.pop(); }
      for (let i = 0; i < 7; i++) dougong(p, M(-q + 2 * q * i / 6, 29.86, s * q, 0, s > 0 ? 0 : Math.PI, 0), .95, 2);
      w.tint(COL.beam, .06); for (const [z, y] of [[s * (q + .82), ry((q + .82) / RD, 0) - .5], [s * 3.6, ry(3.6 / RD, 0) - .5]]) { const pts = []; for (let i = 0; i <= 14; i++) { const x = -RL + .35 + (2 * RL - .7) * i / 14; pts.push(V(x, y + ry(.7, x) - ry(.7, 0), z)); } w.strip(pts, V(0, 0, 1), .42, .42, { b: .04 }); }
      // 山面梁架
      w.tint(COL.beam, .06); w.push(M(s * q, 30.9, 0)).box(.5, .56, 9.2, { seg: 1.1 }); w.pop(); for (const z of [-3.6, 3.6]) { w.push(M(s * q, 31.9, z)).box(.4, 1.6, .4, { seg: 1 }); w.pop(); } w.push(M(s * q, 32.6, 0)).box(.46, .46, 7.6, { seg: 1.1 }); w.pop(); w.push(M(s * q, 33.7, 0)).box(.42, 1.9, .42, { seg: 1 }); w.pop();
      for (const z of [-1, 1]) w.beam(V(s * q, 32.8, z * 1.8), V(s * q, 34.4, z * .1), .26, .3, { seg: 1 });
    }
    const rp = []; for (let i = 0; i <= 14; i++) { const x = -RL + .35 + (2 * RL - .7) * i / 14; rp.push(V(x, ry(0, x) - .5, 0)); } w.strip(rp, V(0, 0, 1), .46, .46, { b: .04 }); }
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) { // 每坡九板，可逐块揭去
    const W = 2 * RL / 9, x0 = -RL + W * i, p = P(`roof${s > 0 ? 'S' : 'N'}${i}`, { shell: true, ex: [0, 11.5, s * 5] }), w = p.m('wood');
    const line = (x, off, t0 = .012, t1 = 1) => Array.from({ length: 11 }, (_, k) => { const t = t0 + (t1 - t0) * k / 10; return V(x, ry(t, x) + off, s * t * RD); });
    for (let j = 0; j < 3; j++) { const x = x0 + W * (j + .5) / 3; w.tint(COL.roof, .2).strip(line(x, 0, .012, 1 - rnd() * .012), V(s, 0, 0), W / 3 - .016, .14); w.tint(COL.plankD, .16).strip(line(x0 + W * (j + (j ? 0 : .06)) / 3, .12, .012, 1.005), V(s, 0, 0), .17, .12, { b: .025 }); }
    if (i === 8) w.tint(COL.plankD, .16).strip(line(RL - .05, .12), V(s, 0, 0), .17, .12, { b: .025 });
    for (const f of [.27, .77]) w.tint(COL.beam, .1).tube(line(x0 + W * f, -.2, .03, .985), .1, 8);
  }
  { const p = P('ridge', { shell: true, ex: [0, 14, 0] }), t = p.m('tile'), a = p.m('lacq'), pts = [], R2 = RL + .1; // 正脊、鸱尾、博风、悬鱼
    for (let i = 0; i <= 20; i++) { const x = -R2 + 2 * R2 * i / 20; pts.push(V(x, ry(0, x) + .42, 0)); }
    t.tint('#2f4a43', .05).strip(pts, V(0, 0, 1), .42, .7, { b: .06 }); t.tint('#53776a', .05).strip(pts.map(q => q.clone().add(V(0, .42, 0))), V(0, 0, 1), .6, .16, { b: .05 }); t.strip(pts.map(q => q.clone().add(V(0, -.34, 0))), V(0, 0, 1), .62, .14, { b: .04 });
    for (const s of [-1, 1]) {
      const cw = [[-.62, 0], [.55, 0], [.72, .5], [.66, 1.0], [.4, 1.5], [.0, 1.95], [-.55, 2.2], [-.98, 2.12], [-.7, 1.98], [-.42, 1.72], [-.72, 1.76], [-.98, 1.6], [-.66, 1.5], [-.4, 1.25], [-.72, 1.22], [-.92, 1.0], [-.62, .95], [-.5, .7], [-.86, .52]];
      t.tint('#3e6257', .05).push(M(s * (R2 - .15), ry(0, RL) + .12, 0)).prism(cw.map(([x, y]) => [x * s, y]), .46, { b: .07, smooth: .9 }); t.pop();
      for (const z of [-1, 1]) { t.tint(COL.gold).push(M(s * (R2 + .02), ry(0, RL) + .62, z * .24)).ball(.12, 12, 8); t.pop(); t.tint('#53776a'); const f = []; for (let i = 0; i <= 8; i++) f.push(V(s * (R2 + .3 - i * .02 - Math.pow(i / 8, 2) * .75), ry(0, RL) + .5 + i * .2, z * .235)); t.tube(f, u => .07 * (1 - u * .7), 6); }
      for (const z of [-1, 1]) { const l = []; for (let k = 0; k <= 16; k++) { const u = k / 16; l.push(V(s * (RL + .1), ry(u, RL) - .14, z * u * (RD + .12))); } a.tint(COL.post, .04).strip(l, V(0, 1, 0), .66, .13, { b: .03 }); t.tint('#2f4a43', .05).strip(l.map(q => q.clone().add(V(-s * .05, .42, 0))), V(s, 0, 0), .34, .2, { b: .05 });
        const g = p.m('bronze').tint(COL.gold); for (const u of [.22, .5, .78]) for (const [dy, dz] of [[.12, 0], [-.1, .13], [-.1, -.13]]) { g.push(M(s * (RL + .18), ry(u, RL) - .14 + dy, z * u * RD + dz, 0, 0, -s * Math.PI / 2)).lathe([[.075, 0], [.06, .04], [0, .06]], 10); g.pop(); } }
      const fish = [[0, .3], [.16, .1], [.14, -.18], [.34, -.4], [.42, -.72], [.24, -1.0], [.1, -1.12], [.26, -1.36], [.06, -1.32], [0, -1.5], [-.06, -1.32], [-.26, -1.36], [-.1, -1.12], [-.24, -1.0], [-.42, -.72], [-.34, -.4], [-.14, -.18], [-.16, .1]];
      a.tint(COL.gold, .04).push(M(s * (RL + .24), ry(0, RL) - .5, 0, 0, Math.PI / 2, 0)).prism(fish, .1, { b: .025, smooth: .8 }); a.pop();
    } }
  void TAU; void curve;
  return parts;
}
