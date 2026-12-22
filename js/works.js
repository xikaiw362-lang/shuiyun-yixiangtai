// 枢轮、天衡、壶、升水轮、天柱。尺寸取自《新仪象法要》卷下。
// 「一枢轮直径一丈一尺，以七十二辐双植于一毂，为三十六洪，束以三辋，每洪夹持受水壶一」
import * as THREE from 'three';
import { Part, Mesher, V, M, TAU, rr, reseed, curve } from './kit.js';
import { COL } from './tower.js';

export const W = { x: 0, y: 7, z: -4.3, R: 5.5 };           // 枢轮心
const DEG10 = TAU / 36, RB = 4.97;                          // 一辐之距；受水壶所在半径
const O = { hengX: 1.6, hengY: 13.7, lockX: 5.0, lockY: 14.05, shuX: 7.2, shuY: 6.5, sheX: 7.9, sheY: 5.45, tiaoX: 5.95 };

function tank(p, x, y, z, w, h, d, { level = .75, t = .14, col = COL.plank, band = true } = {}) { // 木壶, y 为底
  const m = p.m('wood'), n = Math.max(2, Math.round(h / .5));
  for (let i = 0; i < n; i++) { const yy = y + h * (i + .5) / n, hh = h / n + .004;
    for (const s of [-1, 1]) { m.tint(col, .12).push(M(x, yy, z + s * (d / 2 - t / 2))).box(w, hh, t, { seg: 1 }); m.pop(); m.tint(col, .12).push(M(x + s * (w / 2 - t / 2), yy, z)).box(t, hh, d - 2 * t, { seg: .8 }); m.pop(); } }
  m.tint(COL.plankD).push(M(x, y + .06, z)).box(w, .12, d, { seg: 1.2 }); m.pop();
  for (const s of [-1, 1]) { m.push(M(x, y + h / 2, z + s * (d / 2 - t - .02))).box(w - 2 * t, h - .1, .05, { seg: 1.2, b: .005 }); m.pop(); m.push(M(x + s * (w / 2 - t - .02), y + h / 2, z)).box(.05, h - .1, d - 2 * t, { seg: 1.2, b: .005 }); m.pop(); } // 内衬，免得漏水
  if (band) { const b = p.m('iron').tint('#6b665e'); for (const f of [.16, .84]) for (const s of [-1, 1]) { b.push(M(x, y + h * f, z + s * (d / 2 + .015))).box(w + .06, .12, .035, { seg: 1.2, b: .008 }); b.pop(); b.push(M(x + s * (w / 2 + .015), y + h * f, z)).box(.035, .12, d + .06, { seg: 1.2, b: .008 }); b.pop(); } }
  if (level) { const q = p.m('water').tint('#5f8f88'); const Y = y + h * level, a = w / 2 - t, c = d / 2 - t, k = 6; for (let i = 0; i < k; i++) { const v = (u, zz) => q.v(x + u, Y, z + zz, 0, 1, 0, u, zz, 0), u0 = -a + 2 * a * i / k, u1 = -a + 2 * a * (i + 1) / k; q.q(v(u0, c), v(u1, c), v(u1, -c), v(u0, -c)); } }
}
const pipe = (p, pts, r, kind = 'bronze', col = '#b08a55') => { p.m(kind).tint(col).tube(curve(pts, 22), r, 12); };
const Rz = M(0, 0, 0, Math.PI / 2, 0, 0); // 车削轴 Y → Z

export function buildWorks() {
  reseed(23); const parts = {}; const P = (n, o) => (parts[n] = new Part(n, o));

  // —— 枢轮(连铁枢轴、地毂) ——
  { const p = P('wheel', { ex: [0, 0, -13] }), w = p.m('wood'), ir = p.m('iron'), br = p.m('bronze');
    w.tint(COL.plankD).push(Rz).lathe([[0, -1.05], [.42, -1.05], [.5, -.98], [.72, -.8], [.72, .8], [.5, .98], [.42, 1.05], [0, 1.05]], 28, { crease: .5 }); w.pop();
    for (const z of [-.86, -.34, .34, .86]) { ir.tint('#5d5850').push(M(0, 0, z)).push(Rz).ring(.78, .1, .12, 32); ir.pop(); ir.pop(); }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 36; i++) { w.tint(COL.pale, .12).push(M(0, 0, s * .62, 0, 0, i * DEG10)).push(M(2.98, 0, 0)).box(4.96, .125, .17, { seg: .9, warp: (x, y, z) => { const k = 1.25 - .32 * (x + 2.48) / 4.96; return [x, y * k, z * k]; } }); w.pop();
        br.tint('#a97a3c').push(M(5.42, 0, 0, 0, 0, -Math.PI / 2)).cyl(.085, .2, 10); br.pop(); w.pop(); }
      for (const [R, ww, t] of [[5.26, .3, .1], [3.75, .22, .1], [2.0, .22, .1]]) for (const q of [-1, 1]) { w.tint(COL.plank, .06).push(M(0, 0, s * .62 + q * .13)).push(Rz).ring(R, ww, t, 108); w.pop(); w.pop(); }
      br.tint('#a97a3c'); for (let i = 0; i < 36; i++) for (const R of [5.11, 3.64]) { br.push(M(Math.cos(i * DEG10) * R, Math.sin(i * DEG10) * R, s * .82, s * Math.PI / 2)).lathe([[.05, 0], [.04, .025], [0, .035]], 8); br.pop(); }
    }
    for (let i = 0; i < 36; i++) { w.tint(COL.plank, .1).push(M(0, 0, 0, 0, 0, i * DEG10)).push(M(3.64, 0, 0)).box(.13, .13, 1.06, { seg: 1 }); w.pop(); w.pop(); }
    ir.tint('#6d675d').push(M(0, 0, .25)).push(Rz).cyl(.17, 5.9, 16); ir.pop(); ir.pop(); // 铁枢轴长五尺九寸
    for (const z of [-2.05, 2.05]) { br.tint('#a97a3c').push(M(0, 0, z)).push(Rz).cyl(.27, .46, 20); br.pop(); br.pop(); }
    // 地毂
    w.tint(COL.plank).push(M(0, 0, 3.2)).push(Rz); w.ring(1.0, .26, .26, 48); w.cyl(.34, .5, 20); w.tint(COL.pale, .1).teeth(24, 1.07, .13, .26, .2, { taper: .75 }); w.pop(); for (let i = 0; i < 4; i++) { w.push(M(0, 0, 0, 0, 0, i * TAU / 4)).push(M(.55, 0, 0)).box(.62, .16, .16); w.pop(); w.pop(); } w.pop();
    p.obj.position.set(W.x, W.y, W.z); }

  // —— 受水壶三十六：长一尺、阔五寸、深四寸，侧置铁拨牙 ——
  { const m = new Mesher(), z = .92; m.tint('#a2713a', 0);
    m.push(M(0, -.18, 0)).box(.5, .035, z, { seg: .5, b: .008 }); m.pop(); for (const s of [-1, 1]) { m.push(M(s * .235, 0, 0)).box(.03, .4, z, { seg: .5, b: .008 }); m.pop(); m.push(M(0, 0, s * (z / 2 - .015))).box(.5, .4, .03, { seg: .5, b: .008 }); m.pop(); m.push(M(s * .245, .19, 0)).box(.05, .05, z + .03, { seg: .5, b: .012 }); m.pop(); }
    m.push(M(.5, -.1, 0)).box(.56, .07, .09, { b: .015, seg: 1 }); m.pop(); m.push(M(.77, -.1, 0)).box(.07, .09, .34, { b: .015, seg: 1 }); m.pop();
    parts._bowl = m;
    const q = new Mesher().tint('#6fa39b'); q.box(.44, 1, z - .06, { b: .004, seg: .5 }); parts._bw = q; }

  // —— 天柱：长一丈九尺五寸，上轮、中轮(六拨)、下轮 ——
  { const p = P('column', { ex: [0, 0, 0] }), w = p.m('wood'), ir = p.m('iron');
    w.tint(COL.plank).push(M(0, 11.05, 0)); for (let i = 0; i < 13; i++) { w.push(M(0, -9 + i * 1.5, 0)).cyl(.31, 1.5, 12, { b: .004 }); w.pop(); } w.pop();
    for (const y of [2.2, 5.2, 6.6, 9.4, 11.0, 15, 19.4]) { ir.tint('#5d5850').push(M(0, y, 0)).ring(.36, .07, .16, 24); ir.pop(); }
    ir.push(M(0, 1.35, 0)).lathe([[0, -.2], [.09, -.1], [.12, .1], [.26, .2]], 14); ir.pop();
    w.tint(COL.plank).push(M(0, 5.9, 0)); w.ring(1.0, .26, .26, 48); w.cyl(.42, .5, 16); w.tint(COL.pale, .1).teeth(24, 1.07, .13, .26, .2, { taper: .75 }); for (let i = 0; i < 4; i++) { w.push(M(0, 0, 0, 0, i * TAU / 4, 0)).push(M(.58, 0, 0)).box(.62, .16, .16); w.pop(); w.pop(); } w.pop();
    w.push(M(0, 10.2, 0)); w.tint(COL.plank).cyl(.48, .56, 16); w.ring(1.5, .2, .18, 48); for (let i = 0; i < 6; i++) { w.tint(COL.pale, .08).push(M(0, 0, 0, 0, i * TAU / 6, 0)).push(M(1.22, 0, 0)).box(1.7, .22, .24, { seg: .7 }); w.pop(); ir.push(M(0, 10.2, 0, 0, i * TAU / 6, 0)).push(M(2.2, 0, 0)).box(.36, .1, .1, { b: .02 }); ir.pop(); ir.pop(); w.pop(); } w.pop();
    w.push(M(0, 20.3, 0)); w.tint(COL.plank).cyl(.33, .3, 16); w.teeth(12, .35, .08, .1, .12, { taper: .75 }); w.pop();
  }
  { const p = P('columnBase'), s = p.m('stone').tint(COL.stone); s.push(M(0, 1.1, 0)).box(1.1, .22, 1.1, { b: .04, seg: .6 }); s.pop(); p.m('iron').tint('#5d5850').push(M(0, 1.24, 0)).cyl(.3, .1, 18); p.m('iron').pop();
    // 枢轴仰月承
    const w = p.m('wood'), b = p.m('bronze'); for (const z of [-6.35, -2.25]) { w.tint(COL.plank, .1); for (const q of [-1, 1]) { w.push(M(q * .42, 6.86, z)).box(.34, .36, .56, { seg: .5 }); w.pop(); } b.tint('#a97a3c').push(M(0, 7, z)).push(Rz).ring(.36, .09, .5, 28); b.pop(); b.pop(); } }

  // —— 退水壶：长一丈一尺四寸，东高三尺二寸，西高二尺五寸五分，中高一尺五寸五分 ——
  { const p = P('sump', { ex: [0, 0, -13] }), w = p.m('wood'), pr = []; for (let i = 0; i <= 24; i++) { const x = 5.7 - 11.4 * i / 24, u = x / 5.7; pr.push([x, 1.55 + (u > 0 ? 1.65 : 1.0) * Math.pow(Math.abs(u), 2.2)]); }
    const poly = [[-5.7, 0], [5.7, 0], ...pr];
    for (const s of [-1, 1]) { w.tint(COL.plank, .06).push(M(0, 1.04, W.z + s * .9)).prism(poly, .13, { b: .02 }); w.pop(); const ir = p.m('iron').tint('#5d5850'); for (const x of [-4.4, -1.5, 1.5, 4.4]) { const h = 1.55 + (x > 0 ? 1.65 : 1.0) * Math.pow(Math.abs(x) / 5.7, 2.2); ir.push(M(x, 1.04 + h / 2, W.z + s * .985)).box(.14, h - .1, .035, { b: .008 }); ir.pop(); } }
    w.tint(COL.plank).push(M(5.64, 2.64, W.z)).box(.13, 3.2, 1.7, { seg: .9 }); w.pop(); w.push(M(-5.64, 2.31, W.z)).box(.13, 2.55, 1.7, { seg: .9 }); w.pop(); w.tint(COL.plankD).push(M(0, 1.12, W.z)).box(11.3, .14, 1.7); w.pop();
    const q = p.m('water').tint('#4f7f78'); for (let i = 0; i < 16; i++) { const x0 = -5.5 + 11 * i / 16, x1 = x0 + 11 / 16, v = (x, z) => q.v(x, 1.78, W.z + z, 0, 1, 0, x, z, 0); q.q(v(x0, .82), v(x1, .82), v(x1, -.82), v(x0, -.82)); }
    pipe(p, [V(-1.6, 1.4, W.z - .9), V(-1.6, 1.4, -6.4), V(-1.6, 1.5, -7.7)], .16); }

  // —— 天池、平水壶、渴乌 ——
  { const p = P('tanks', { ex: [5, 0, -13] }), w = p.m('wood');
    tank(p, 7.75, 7.5, W.z, 2.2, 1.55, 1.9, { level: .72 }); tank(p, 7.55, 9.75, -7.2, 2.5, 1.6, 1.8, { level: .8, col: COL.pale });
    w.tint(COL.plankD, .1); for (const x of [6.95, 8.6]) for (const z of [-.86, .86]) { w.push(M(x, 4.27, W.z + z)).box(.26, 6.45, .26, { seg: 1 }); w.pop(); }
    for (const z of [-.86, .86]) for (const y of [2.6, 7.36]) { w.push(M(7.78, y, W.z + z)).box(1.9, .24, .2, { seg: .9 }); w.pop(); } for (const x of [6.95, 8.6]) { w.push(M(x, 7.36, W.z)).box(.2, .2, 1.8, { seg: .9 }); w.pop(); }
    for (const x of [6.5, 8.6]) for (const z of [-7.95, -6.45]) { w.push(M(x, 5.35, z)).box(.28, 8.7, .28, { seg: 1 }); w.pop(); } for (const z of [-7.95, -6.45]) { w.push(M(7.55, 9.62, z)).box(2.6, .24, .24, { seg: 1 }); w.pop(); w.push(M(7.55, 4.4, z)).box(2.3, .22, .2, { seg: 1 }); w.pop(); }
    pipe(p, [V(6.72, 8.1, W.z), V(6.3, 8.16, W.z), V(5.95, 7.96, W.z), V(5.62, 7.62, W.z)], .085); // 渴乌
    pipe(p, [V(7.5, 10.2, -6.4), V(7.5, 10.25, -5.7), V(7.55, 9.9, -5.0), V(7.6, 9.3, -4.75)], .1); }
  // 准水箭
  { const p = parts.tanks, b = p.m('bronze').tint(COL.gold); b.push(M(8.3, 9.3, W.z - .5)).box(.07, 1.7, .12, { b: .01 }); b.pop(); for (let i = 0; i < 8; i++) { b.push(M(8.3, 8.75 + i * .17, W.z - .43)).box(.09, .015, .03, { b: .003 }); b.pop(); } }

  // —— 枢衡、关舌、天条、天衡、左右天锁 ——
  { const p = P('shuheng', { ex: [2.5, 0, -13] }), ir = p.m('iron').tint('#75695a'), b = p.m('bronze'); // 首为格叉
    ir.box(2.3, .16, .16, { b: .02, seg: .6 }); for (const s of [-1, 1]) ir.beam(V(-1.1, 0, 0), V(-1.62, .28, s * .2), .1, .1, { b: .015 }); 
    for (const z of [-.13, .13]) { b.tint('#a97a3c').push(M(0, .06, z, Math.PI / 2)).cyl(.22, .07, 18); b.pop(); } b.push(M(1.32, -.3, 0)).lathe([[0, -.42], [.26, -.4], [.36, -.2], [.36, .1], [.2, .28], [.07, .32], [.05, .42]], 18); b.pop();
    p.obj.position.set(O.shuX, O.shuY, W.z); }
  { const p = P('guanshe', { ex: [2.5, 0, -13] }), ir = p.m('iron').tint('#75695a'); ir.beam(V(.5, 0, 0), V(-1.95, .06, 0), .15, .13, { b: .02, seg: .6 }); ir.push(M(-2.05, .1, 0)).box(.42, .08, .5, { b: .02 }); ir.pop(); p.m('bronze').tint('#a97a3c').push(M(0, 0, 0, Math.PI / 2)).cyl(.16, .36, 16); p.m('bronze').pop(); p.obj.position.set(O.sheX, O.sheY, W.z); }
  { const p = P('escFrame', { ex: [2.5, 0, -13] }), w = p.m('wood'); w.tint(COL.plankD, .1); for (const z of [-.5, .5]) { w.push(M(7.78, O.shuY - .02, W.z + z)).box(1.9, .24, .16, { seg: .9 }); w.pop(); w.push(M(7.78, O.sheY, W.z + z)).box(1.9, .24, .16, { seg: .9 }); w.pop(); }
    p.m('iron').tint('#6d675d').push(M(O.shuX, O.shuY, W.z, Math.PI / 2)).cyl(.06, 1.3, 10); p.m('iron').pop(); p.m('iron').push(M(O.sheX, O.sheY, W.z, Math.PI / 2)).cyl(.06, 1.3, 10); p.m('iron').pop(); }
  { const p = P('tiantiao', { ex: [2.5, 0, -13] }), ir = p.m('iron').tint('#83786a'); // 天条，即铁鹤膝：节节相连
    const n = 13, y0 = O.sheY + .12, y1 = O.hengY - .2; for (let i = 0; i < n; i++) { const L = (y1 - y0) / n, y = y0 + L * (i + .5); ir.push(M(O.tiaoX, y, W.z)).box(.055, L - .1, .055, { b: .01, seg: 1 }); ir.pop(); for (const s of [-1, 1]) { ir.push(M(O.tiaoX, y + s * (L / 2 - .035), W.z, i % 2 ? Math.PI / 2 : 0, 0, i % 2 ? 0 : Math.PI / 2)).ring(.075, .03, .035, 14); ir.pop(); } } }
  { const p = P('tianheng', { ex: [0, 2.5, -13] }), w = p.m('wood'), ir = p.m('iron').tint('#75695a'), b = p.m('bronze').tint('#a97a3c');
    const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(V(-2.35 + 7.5 * u, .1 * Math.sin(u * Math.PI), 0)); } w.tint(COL.post).strip(pts, V(0, 0, 1), .26, .36, { b: .035 });
    for (const x of [-2.25, -.5, .5, 2.4, 4.35, 5.05]) { b.push(M(x, .1 * Math.sin((x + 2.35) / 7.5 * Math.PI), 0)).box(.12, .4, .3, { b: .015 }); b.pop(); }
    ir.push(M(-1.42, -.62, 0)).box(.12, 1.05, .14, { b: .02, seg: .5 }); ir.pop(); ir.push(M(-1.42, -1.14, 0)).box(.12, .16, 1.5, { b: .02, seg: .8 }); ir.pop(); // 天关
    ir.push(M(4.95, -.35, 0)).box(.05, .5, .05, { b: .01 }); ir.pop(); b.push(M(4.95, -1.12, 0)).lathe([[0, -.55], [.36, -.52], [.5, -.25], [.5, .12], [.28, .38], [.09, .43], [.06, .55]], 22); b.pop(); // 天权
    b.push(M(0, .05, 0, Math.PI / 2)).cyl(.2, .5, 18); b.pop(); p.obj.position.set(O.hengX, O.hengY, W.z); }
  { const p = P('hengFrame', { ex: [0, 2.5, -13] }), w = p.m('wood'), ir = p.m('iron').tint('#6d675d'); w.tint(COL.plankD, .08); // 驼峰、铁颊、横桄
    for (const x of [-O.lockX, O.hengX, O.lockX]) { w.push(M(x, 14.62, W.z)).box(.4, .42, 4.3, { seg: .9 }); w.pop(); }
    for (const s of [-1, 1]) { ir.push(M(O.hengX, 14.05, W.z + s * .3)).box(.34, .95, .07, { b: .015 }); ir.pop(); w.tint(COL.beam).push(M(O.hengX, 14.95, W.z)).prism([[-.7, -.12], [.7, -.12], [.62, .06], [.36, .12], [.2, .34], [-.2, .34], [-.36, .12], [-.62, .06]], .5, { b: .03 }); w.pop(); w.tint(COL.plankD); }
    ir.push(M(O.hengX, 13.75, W.z, Math.PI / 2)).cyl(.07, .9, 10); ir.pop(); for (const q of [-1, 1]) { for (const s of [-1, 1]) { ir.push(M(q * O.lockX, 14.25, W.z + s * 1.15)).box(.26, .6, .07, { b: .015 }); ir.pop(); } ir.push(M(q * O.lockX, O.lockY, W.z, Math.PI / 2)).cyl(.07, 2.5, 10); ir.pop(); } }
  for (const q of [1, -1]) { const p = P(q > 0 ? 'lockL' : 'lockR', { ex: [q * 2, 2.5, -13] }), ir = p.m('iron').tint('#75695a'), b = p.m('bronze').tint('#a97a3c');
    for (const s of [-1, 1]) { const c = curve([V(0, 0, s * .95), V(-q * 1.4, .06, s * .95), V(-q * 2.9, -.55, s * .95), V(-q * 3.78, -1.45, s * .95), V(-q * 3.86, -1.72, s * .95)], 14); ir.strip(c, V(0, 0, 1), .11, .2, { b: .02 }); b.push(M(0, 0, s * .95, Math.PI / 2)).cyl(.19, .16, 16); b.pop(); }
    ir.push(M(-q * 3.86, -1.62, 0)).box(.12, .22, 2.0, { b: .025, seg: .6 }); ir.pop(); ir.push(M(-q * 1.4, .06, 0)).box(.1, .12, 1.9, { b: .02 }); ir.pop(); p.obj.position.set(q * O.lockX, O.lockY, W.z); }

  // —— 升水上下轮(直径五尺六寸)、河车(四尺八寸)、上下壶、天河 ——
  const noria = (p, n) => { const w = p.m('wood'), ir = p.m('iron').tint('#6d675d'); w.tint(COL.plankD).push(Rz).cyl(.3, .9, 16); w.pop();
    for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { w.tint(COL.pale, .12).push(M(0, 0, s * .26, 0, 0, i * TAU / 8)).push(M(1.32, 0, 0)).box(2.4, .13, .11, { seg: .9 }); w.pop(); w.pop(); } w.tint(COL.plank).push(M(0, 0, s * .26)).push(Rz).ring(2.55, .2, .12, 64); w.pop(); w.pop(); }
    for (let i = 0; i < n; i++) { w.tint(COL.plank, .14).push(M(0, 0, 0, 0, 0, i * TAU / n)).push(M(2.6, 0, 0, .28, 0, 0)); for (const [x, y, ww, h] of [[0, -.17, .5, .05], [-.23, 0, .05, .36], [.23, 0, .05, .36]]) { w.push(M(x, y, 0)).box(ww, h, .72, { b: .01 }); w.pop(); } for (const s of [-1, 1]) { w.push(M(0, 0, s * .35)).box(.5, .36, .04, { b: .01 }); w.pop(); } w.pop(); w.pop(); } void ir; };
  { const p = P('noriaLo', { ex: [-13, 0, -13] }); noria(p, 8); const w = p.m('wood').tint(COL.pale); w.push(M(0, 0, .38)).push(Rz).teeth(16, 2.62, .13, .42, .13); w.pop(); w.pop(); p.m('iron').tint('#6d675d').push(Rz).cyl(.1, 2.0, 12); p.m('iron').pop(); p.obj.position.set(-.8, 4.9, -8.35); }
  { const p = P('noriaHi', { ex: [-13, 0, -13] }); noria(p, 16); const w = p.m('wood'), z = -1.0; p.m('iron').tint('#6d675d').push(M(0, 0, -.5)).push(Rz).cyl(.1, 2.8, 12); p.m('iron').pop(); p.m('iron').pop();
    w.tint(COL.plank).push(M(0, 0, z)).push(Rz); w.ring(2.28, .24, .2, 56); w.cyl(.34, .36, 16); w.tint(COL.pale, .1).teeth(16, 2.4, .13, .3, .13); w.pop(); for (let i = 0; i < 8; i++) { w.tint(COL.pale, .1).push(M(0, 0, 0, 0, 0, i * TAU / 8)).push(M(1.15, 0, 0)).box(2.1, .15, .13, { seg: .9 }); w.pop(); w.push(M(1.75, 0, -.42)).push(Rz).cyl(.06, .75, 10); w.pop(); w.pop(); w.pop(); } w.pop(); p.obj.position.set(3.4, 8.9, -7.35); }
  { const p = P('noriaFix', { ex: [-13, 0, -13] }), w = p.m('wood');
    tank(p, -.8, 1.08, -8.35, 7.2, 2.0, 1.5, { level: .72 }); tank(p, 2.4, 5.55, -7.35, 7.0, 1.6, .98, { level: .72 });
    w.tint(COL.plank); for (const s of [-1, 1]) { w.push(M(5.35, 11.42, -6.72 + s * .33, 0, 0, -.02)).box(3.8, .5, .07, { seg: .9 }); w.pop(); } w.push(M(5.35, 11.2, -6.72, 0, 0, -.02)).box(3.8, .07, .7, { seg: .9 }); w.pop(); const q = p.m('water').tint('#6fa39b'); const v = (x, z) => q.v(x, 11.4 - (x - 5.35) * .02, -6.72 + z, 0, 1, 0, x, z, 0); q.q(v(3.5, .3), v(7.2, .3), v(7.2, -.3), v(3.5, -.3));
    w.tint(COL.plankD, .1); for (const x of [-.4, 5.4]) for (const z of [-7.85, -6.85]) { w.push(M(x, 3.35, z)).box(.24, 4.5, .24, { seg: 1 }); w.pop(); } for (const [x, y, z] of [[-.8, 4.9, -9.25], [-.8, 4.9, -7.75], [3.4, 8.9, -6.65], [3.4, 8.9, -8.75]]) for (const s of [-1, 1]) w.beam(V(x + s * .95, z < -7.8 || x < 0 ? 1.1 : 7.1, z), V(x + s * .06, y - .1, z), .2, .2, { seg: 1 });
    for (const z of [-6.65, -8.75]) { w.push(M(3.4, 8.72, z)).box(.44, .26, .24); w.pop(); } }
  return parts;
}
export default buildWorks;

const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// 由「今日已过秒数」一个量驱动全机。一辐 = 86400/3600 = 24 秒
export const TICK = 24;
export function tickState(T) {
  const k = T / TICK, n = Math.floor(k), f = k - n;
  const fill = Math.min(1, f / .8), tip = sm(.8, .845, f) * (1 - sm(.9, .94, f)), trip = sm(.838, .862, f) * (1 - sm(.905, .935, f));
  let mv = Math.min(1, Math.max(0, (f - .86) / .055)); mv = mv * mv * (2.2 - 1.2 * mv);
  const rec = f > .915 ? -Math.exp(-(f - .915) * 90) * Math.sin((f - .915) * 420) * .035 : 0; // 落锁回弹
  return { n, f, fill, tip, trip, mv: mv + rec, bump: sm(.868, .885, f) * (1 - sm(.893, .905, f)) };
}
const _o = new THREE.Object3D(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
export function driveWorks(p, s, tm) {
  const ang = -(s.n + s.mv) * DEG10; p.wheel.obj.rotation.z = ang % TAU;
  p.column.obj.rotation.y = -(ang % TAU); // 地毂与天柱下轮皆二十四牙，一比一
  p.shuheng.obj.rotation.z = .27 * s.tip; p.guanshe.obj.rotation.z = .17 * s.trip; p.tiantiao.dy = -.36 * s.trip;
  p.tianheng.obj.rotation.z = -.083 * s.trip; p.lockL.obj.rotation.z = -.115 * s.trip; p.lockR.obj.rotation.z = .09 * s.bump;
  p.noriaLo.obj.rotation.z = -tm * .35; p.noriaHi.obj.rotation.z = tm * .35 + .196;
  if (!p.bowls) return;
  for (let i = 0; i < 36; i++) {
    const k = ((s.n - i) % 36 + 36) % 36, tilt = k === 0 ? -.46 * s.tip : k === 35 ? 0 : 0;
    _m1.makeRotationZ(i * DEG10); _m2.makeTranslation(RB - .25, 0, 0); _m1.multiply(_m2); _m2.makeRotationZ(tilt); _m1.multiply(_m2); _m2.makeTranslation(.25, 0, 0); _m1.multiply(_m2);
    p.bowls.setMatrixAt(i, _m1);
    let lv = k === 0 ? s.fill : Math.max(0, Math.min(1, 1 - (k + s.mv - 1.6) / 4)); if (k > 8) lv = 0;
    const h = Math.max(.002, lv * .3); _m2.makeTranslation(0, -.16 + h / 2, 0); _m1.multiply(_m2); _m2.makeScale(1, lv > .001 ? h : 0, 1); _m1.multiply(_m2); p.bowlWater.setMatrixAt(i, _m1);
  }
  p.bowls.instanceMatrix.needsUpdate = p.bowlWater.instanceMatrix.needsUpdate = true; void _o;
}
