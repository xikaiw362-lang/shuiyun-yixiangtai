// 昼夜机轮八重与司辰木人一百六十二。
// 第一层左摇铃、右扣钟、中击鼓；第二层报时初时正；第三层报刻；第四层击夜漏金钲；第五层报夜漏更筹。
import * as THREE from 'three';
import { Part, V, M, TAU, rr, reseed, curve } from './kit.js';
import { COL, ZJ, YDECK } from './tower.js';
import { hourName } from './astro.js';

export const ROBE = { fei: '#a8291c', zi: '#54305f', lv: '#3c6a4a' };
const SKIN = '#c99a72', INK = '#17140f', BOARD = '#e9dfc6';
// 一身木人：立于原点, 面向 +z, 高约 1.15
export function figure(m, robe, { lod = 1, board = 0, arms = 'fold', wing = .3, sash = COL.gold } = {}) {
  const S = lod > 1 ? 22 : lod ? 12 : 8;
  m.tint(robe, .08).lathe([[0, 0], [.2, 0], [.222, .02], [.205, .16], [.172, .36], [.14, .52], [.138, .57], [.158, .68], [.15, .76], [.095, .835], [.05, .86], [0, .865]], S, { rz: .78, crease: .8 });
  if (lod) { m.tint(sash).push(M(0, .535, 0)).lathe([[.139, 0], [.152, .012], [.152, .045], [.139, .057]], S, { rz: .8 }); m.pop(); m.tint(BOARD).push(M(0, .83, .006)).lathe([[.092, 0], [.074, .028], [.055, .035]], S, { rz: .85 }); m.pop();
    m.tint(INK); for (const s of [-1, 1]) { m.push(M(s * .075, .02, .13)).ball(.05, 8, 4, .6); m.pop(); } }
  m.tint(SKIN).push(M(0, .945, .004)).ball(.083, S, lod ? 8 : 5, 1.18); m.pop();
  if (lod) { m.push(M(0, .935, .088)).cube(.022, .045, .03, .5); m.pop(); m.tint(INK); for (const s of [-1, 1]) { m.push(M(s * .032, .962, .079)).cube(.024, .01, .01); m.pop(); m.push(M(s * .032, .981, .077)).cube(.034, .006, .01); m.pop(); } if (lod > 1) { m.push(M(0, .872, .078)).cube(.05, .07, .02, 1.6); m.pop(); } }
  // 展脚幞头
  m.tint(INK).push(M(0, .988, -.003)).lathe([[.088, 0], [.091, .02], [.088, .05], [.06, .062], [0, .064]], S, { rz: 1.02 }); m.pop();
  m.push(M(0, 1.075, -.03)).box(.125, .085, .085, { b: .025, seg: 1 }); m.pop();
  if (wing) for (const s of [-1, 1]) { m.push(M(s * (.06 + wing / 2), 1.035, -.075, 0, 0, s * -.05)).box(wing, .022, .012, { b: .004, seg: 1 }); m.pop(); }
  const arm = s => { const c = curve([V(s * .13, .755, .0), V(s * .205, .64, .05), V(s * .15, .575, .15), V(s * .035, .595, .2)], lod ? 7 : 4); m.tint(robe, .08).tube(c, t => .048 + .036 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .62), lod ? 9 : 6, { sq: .8 }); if (lod) { m.tint(SKIN).push(M(s * .028, .6, .215)).ball(.028, 7, 4); m.pop(); } };
  if (arms !== 'none') { if (arms !== 'left') arm(1); if (arms !== 'right') arm(-1); }
  if (board) { m.tint(BOARD).push(M(0, .56 + board * .32, .25)).box(board * .68, board, .022, { b: .008, seg: 1 }); m.pop(); m.tint(ROBE.fei); for (const s of [-1, 1]) { m.push(M(0, .56 + board * (.32 + s * .5), .25)).box(board * .74, .03, .034, { b: .006, seg: 1 }); m.pop(); } m.tint(COL.beam).push(M(0, .5, .235)).cube(.022, .3, .022); m.pop(); }
}

const CELL = [96, 144], COLS = 21; // 牌面字图集
export function labels(night) {
  const L = []; for (let h = 0; h < 24; h++) L.push(hourName(h)); L.push('初刻', '一刻', '二刻', '三刻'); for (const n of night) L.push(n.t); return L;
}
export function drawAtlas(cv, L, font) {
  const g = cv.getContext('2d'); g.fillStyle = '#efe6cf'; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  L.forEach((t, i) => { const x = (i % COLS + .5) * CELL[0], y = Math.floor(i / COLS) * CELL[1], n = t.length, s = n < 3 ? 66 : n < 4 ? 46 : 36; g.font = `${s}px ${font}`; g.fillStyle = i < 24 && i % 2 ? '#9c2417' : '#17140f'; [...t].forEach((c, j) => g.fillText(c, x, y + CELL[1] / 2 + (j - (n - 1) / 2) * s * .98 + 2)); });
}
class Signs { constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  add(m, w, h, k) { const N = this.p.length / 3, nn = V(0, 0, 1).transformDirection(m), a = .06, c = k % COLS, r = Math.floor(k / COLS), W = COLS * CELL[0], H = CELL[1] * 4; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { const q = V(x * w / 2, y * h / 2, 0).applyMatrix4(m); this.p.push(q.x, q.y, q.z); this.n.push(nn.x, nn.y, nn.z); this.u.push((c + (x > 0 ? 1 - a : a)) * CELL[0] / W, 1 - (r + (y > 0 ? a : 1 - a)) * CELL[1] / H); }); this.i.push(N, N + 1, N + 2, N, N + 2, N + 3); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; } }

// 夜漏：日入、昏、五更各五筹、待旦十刻、晓、日出，随节气伸缩
export function nightWatches([rise, set]) {
  const q = .01, dusk = set + 2.5 * q, dawn = 1 + rise - 2.5 * q, wait = dawn - 10 * q, L = [{ t: '日入', at: set, c: 'fei' }, { t: '昏', at: dusk, c: 'lv' }], N = '一二三四五';
  for (let g = 0; g < 5; g++) for (let c = 0; c < 5; c++) L.push({ t: c ? `${N[g]}更${N[c]}籌` : `${N[g]}更`, at: dusk + (wait - dusk) * (g * 5 + c) / 25, c: c ? 'lv' : 'fei' });
  const T = '一二三四五六七八九'; for (let i = 0; i < 9; i++) L.push({ t: '待旦' + T[i], at: wait + i * q * 10 / 9, c: 'lv' });
  L.push({ t: '曉', at: dawn, c: 'lv' }, { t: '日出', at: 1 + rise, c: 'fei' }); return L;
}

export function buildJacks(night) {
  reseed(41); const parts = {}, P = (n, o) => (parts[n] = new Part(n, o)), L = labels(night), sg = new Signs();
  const p = P('jacks', { ex: [0, 0, 7] }), w = p.m('wood'), f = p.m('paint'), ir = p.m('iron'), br = p.m('bronze');
  const disc = (y, R, col = COL.plank, rim = .34, t = .14) => { w.push(M(0, y, 0)); w.tint(col, .06).ring(R, rim, t, 120); w.ring(R * .55, .16, t, 72); w.tint(COL.plankD).cyl(.42, .3, 20); for (let i = 0; i < 12; i++) { w.tint(COL.pale, .12).push(M(0, -.02, 0, 0, i * TAU / 12, 0)).push(M(R * .5, 0, 0)).box(R - .3, .1, .16, { seg: .8 }); w.pop(); w.pop(); } w.pop(); };
  ir.tint('#6d675d'); for (let i = 0; i < 8; i++) { ir.push(M(0, 1.85 + i * 1.2, 0)).cyl(.13, 1.2, 14, { b: .003 }); ir.pop(); } ir.push(M(0, 1.25, 0)).lathe([[0, -.1], [.08, -.05], [.13, .15]], 12); ir.pop();
  disc(1.3, 3.35, COL.plankD, .3, .1); disc(1.48, 4.0); disc(3.36, 3.35); disc(5.36, 3.6); disc(7.36, 3.65); disc(9.24, 3.35, COL.plank, .3, .12); disc(10.2, 3.3, COL.plank, .4, .18); disc(10.86, 1.85, COL.plank, .26, .14);
  br.tint('#a97a3c').push(M(0, 10.2, 0)).teeth(600, 3.33, .017, .09, .16, { taper: .6 }); br.pop(); br.push(M(0, 10.86, 0)).teeth(600, 1.87, .009, .06, .12, { taper: .6 }); br.pop(); // 六百牙距
  for (let i = 0; i < 96; i++) { const a = -(i + .5) / 96 * TAU; ir.push(M(Math.sin(a) * 3.2, 9.38, Math.cos(a) * 3.2)).cube(.05, i % 4 ? .16 : .26, .05); ir.pop(); } // 拨牙：刻短时长
  const at = (r, y, a, s) => M(Math.sin(a) * r, y, Math.cos(a) * r, 0, a, 0, s);
  for (let h = 0; h < 24; h++) { const m = at(3.46, 7.43, -(h + .5) / 24 * TAU, 1); f.push(m); figure(f, h % 2 ? ROBE.fei : ROBE.zi, { board: .44, wing: .24 }); f.pop(); sg.add(m.clone().multiply(M(0, .56 + .44 * .32, .2635)), .27, .4, h); }
  for (let i = 0; i < 96; i++) { const m = at(3.48, 5.43, -(i + .5) / 96 * TAU, .72); f.push(m); figure(f, ROBE.lv, { lod: 0, board: .3, wing: 0 }); f.pop(); sg.add(m.clone().multiply(M(0, .56 + .3 * .32, .2635)), .19, .27, 24 + i % 4); }
  night.forEach((n, i) => { const m = at(3.8, 1.55, -n.at * TAU, .92); f.push(m); figure(f, ROBE[n.c], { board: .42, wing: 0 }); f.pop(); sg.add(m.clone().multiply(M(0, .56 + .42 * .32, .2635)), .26, .38, 28 + i); });
  for (const n of night) { const a = -n.at * TAU; ir.push(M(Math.sin(a) * 3.2, 3.52, Math.cos(a) * 3.2)).cube(.06, .2, .06); ir.pop(); }
  p.obj.position.z = ZJ; parts._signs = sg.geo();

  { const q = P('jackBase'), w2 = q.m('wood'); w2.tint(COL.plankD, .08).push(M(0, 1.12, ZJ)).box(6, .2, .5); w2.pop(); q.m('iron').tint('#5d5850').push(M(0, 1.2, ZJ)).cyl(.28, .12, 16); q.m('iron').pop(); w2.push(M(0, 10.62, ZJ)).box(9.4, .22, .4, { seg: 1.2 }); w2.pop(); for (const s of [-1, 1]) { w2.push(M(s * 4.6, 6.1, ZJ)).box(.34, 10, .4, { seg: 1.2 }); w2.pop(); }
    // 天轴：上接浑象天运轮
    const i2 = q.m('iron').tint('#6d675d'); i2.push(M(0, 11.62, ZJ + 1.95, Math.PI / 2)).cyl(.05, 1.0, 10); i2.pop(); for (const z of [-.42, .42]) { q.m('bronze').tint('#a97a3c').push(M(0, 11.62, ZJ + 1.95 + z, Math.PI / 2)).cyl(.2, .1, 16); q.m('bronze').pop(); } }

  // —— 第一层三木人：铃、鼓、钟；第四层：钲 ——
  const Z = 9.12, Y = 9.38, perf = (n, x, y, robe, tool) => {
    const b = P(n, { ex: [0, 0, 13] }), a = P(n + 'Arm', { ex: [0, 0, 13] }), s = 1.06; b.m('paint').push(M(x, y, Z, 0, 0, 0, s)); figure(b.m('paint'), robe, { wing: .17, arms: 'right' }); b.m('paint').pop();
    const am = a.m('paint'), c = curve([V(0, 0, 0), V(-.1, -.1, .1), V(-.17, -.02, .22), V(-.24, .08, .3)], 8); am.push(M(0, 0, 0, 0, 0, 0, s)); am.tint(robe).tube(c, t => .05 + .03 * Math.sin(t * 2.6), 9); am.tint(SKIN).push(M(-.25, .09, .31)).ball(.032, 8, 5); am.pop(); am.pop(); tool(b, a, x, y); a.obj.position.set(x - .14, y + .8, Z); return b; };
  perf('ling', 2.95, Y, ROBE.fei, (b, a) => { const g = a.m('bronze').tint(COL.gold); g.push(M(-.265, .06, .33)).lathe([[.02, .06], [.03, .0], [.06, -.02], [.075, -.1], [.1, -.2], [.112, -.22], [.09, -.2], [.05, -.05]], 16); g.pop(); a.m('wood').tint(COL.beam).push(M(-.265, .13, .33)).cube(.025, .16, .025); a.m('wood').pop(); });
  perf('gu', .3, Y, ROBE.lv, (b, a, x, y) => { const d = b.m('lacq'), q = b.m('paint'), c = M(x - .72, y + .52, Z + .32, 0, .35, 0); d.push(c).push(M(0, 0, 0, Math.PI / 2)); d.tint('#8a2a1a').lathe([[.25, -.19], [.32, -.08], [.33, 0], [.32, .08], [.25, .19]], 26); d.pop(); d.pop(); q.push(c).push(M(0, 0, 0, Math.PI / 2)); q.tint(BOARD).push(M(0, .188, 0)).cyl(.25, .02, 26); q.pop(); q.push(M(0, -.188, 0)).cyl(.25, .02, 26); q.pop(); q.pop(); q.pop(); const g = b.m('bronze').tint(COL.gold); g.push(c).push(M(0, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const t = i * TAU / 18; g.push(M(Math.sin(t) * .262, s * .165, Math.cos(t) * .262)).ball(.017, 6, 4); g.pop(); } g.pop(); g.pop(); const v = b.m('wood').tint(COL.beam); for (const s of [-1, 1]) { v.push(M(x - .72 + s * .22, y + .12, Z + .32, 0, 0, s * -.2)).box(.06, .3, .3, { b: .01 }); v.pop(); }
    a.m('wood').tint(COL.pale).push(M(-.36, .13, .33, 0, 0, 1.2)).cyl(.014, .3, 8); a.m('wood').pop(); a.m('paint').tint(ROBE.fei).push(M(-.5, .18, .33)).ball(.042, 8, 6); a.m('paint').pop(); });
  perf('zhong', -2.65, Y, ROBE.zi, (b, a, x, y) => { const g = b.m('bronze').tint('#9a7238'); g.push(M(x - .66, y + .32, Z + .2)).lathe([[.225, 0], [.245, .02], [.23, .06], [.215, .2], [.2, .34], [.17, .46], [.1, .54], [0, .56]], 26); for (const h of [.1, .3, .42]) { g.push(M(0, h, 0)).ring(.238 - h * .09, .02, .022, 26); g.pop(); } g.push(M(0, .62, 0, Math.PI / 2)).ring(.07, .025, .03, 14); g.pop(); g.pop(); b.m('wood').tint(COL.beam).push(M(x - .5, y + 1.12, Z + .2)).box(1.3, .1, .1, { b: .015 }); b.m('wood').pop();
    a.m('wood').tint(COL.pale).push(M(-.34, .1, .33, 0, 0, 1.45)).cyl(.014, .28, 8); a.m('wood').pop(); a.m('wood').tint(COL.beam).push(M(-.46, .12, .33, 0, 0, Math.PI / 2)).cyl(.04, .1, 10); a.m('wood').pop(); });
  perf('zheng', .3, 3.44, ROBE.fei, (b, a, x, y) => { const g = b.m('bronze').tint(COL.gold); g.push(M(x - .72, y + .6, Z + .3, Math.PI / 2)).lathe([[0, -.03], [.27, -.03], [.29, 0], [.28, .035], [.25, .03], [.1, .035], [.08, .06], [0, .065]], 30); g.pop(); const v = b.m('wood').tint(COL.beam); v.push(M(x - .72, y + 1.0, Z + .24)).box(.78, .07, .07, { b: .012 }); v.pop(); for (const s of [-1, 1]) { v.push(M(x - .72 + s * .36, y + .5, Z + .24)).box(.06, 1.02, .06, { b: .01 }); v.pop(); } a.m('wood').tint(COL.pale).push(M(-.36, .1, .33, 0, 0, 1.4)).cyl(.014, .3, 8); a.m('wood').pop(); a.m('paint').tint(ROBE.fei).push(M(-.5, .12, .33)).ball(.04, 8, 6); a.m('paint').pop(); });

  // —— 三个与人等高的司天官(五尺二寸)，作比例 ——
  { const q = P('people'), m = q.m('paint'); for (const [x, y, z, r, c, s] of [[-5.0, YDECK, 6.9, 2.5, ROBE.lv, 4.65], [6.6, 1.06, 11.3, -.5, ROBE.fei, 4.7], [4.0, 1.06, 11.55, .55, ROBE.zi, 4.55]]) { m.push(M(x, y, z, 0, r, 0, s)); figure(m, c, { lod: 2, wing: .26 }); m.pop(); } }
  return { parts, L };
}
