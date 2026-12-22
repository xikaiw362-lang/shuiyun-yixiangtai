// 建模内核。所有形体都由这里的函数生成，没有外部模型文件。
// 每个顶点携带：位置、法线、木纹坐标(沿纹/横纹/横纹, 单位:尺)、颜色、棱边标记、随机种子。
import * as THREE from 'three';

let _seed = 7;
export const rnd = () => { _seed = (_seed * 16807) % 2147483647; return (_seed - 1) / 2147483646; };
export const reseed = s => { _seed = s; };
export const rr = (a, b) => a + (b - a) * rnd();
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s);

export const COUNT = { n: 0 }; // 构件计数
export class Mesher {
  constructor() {
    this.cap = 4096; this.icap = 12288; this.nv = 0; this.ni = 0;
    this.P = new Float32Array(this.cap * 3); this.N = new Int8Array(this.cap * 4);
    this.G = new Float32Array(this.cap * 3); this.C = new Uint8Array(this.cap * 4);
    this.I = new Uint32Array(this.icap);
    this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.flip = false;
    this.col = [1, 1, 1]; this.sd = .5; this.stack = [];
  }
  _grow() {
    this.cap *= 2; const g = (a, n, T) => { const b = new T(n); b.set(a); return b; };
    this.P = g(this.P, this.cap * 3, Float32Array); this.N = g(this.N, this.cap * 4, Int8Array);
    this.G = g(this.G, this.cap * 3, Float32Array); this.C = g(this.C, this.cap * 4, Uint8Array);
  }
  at(m) { this.m.copy(m); this._upd(); return this; }
  push(m) { this.stack.push(this.m.clone()); this.m.multiply(m); this._upd(); return this; }
  pop() { this.m.copy(this.stack.pop()); this._upd(); return this; }
  _upd() { this.nm.getNormalMatrix(this.m); this.flip = this.m.determinant() < 0; }
  tint(hex, vary = 0) {
    const c = new THREE.Color(hex); if (vary) { const k = 1 + rr(-vary, vary); c.multiplyScalar(k); }
    this.col = [c.r, c.g, c.b]; this.sd = rnd(); return this;
  }
  v(x, y, z, nx, ny, nz, gx, gy, gz, edge = 0) {
    if (this.nv >= this.cap) this._grow();
    const i = this.nv++, a = this.m.elements, n = this.nm.elements;
    this.P[i * 3] = a[0] * x + a[4] * y + a[8] * z + a[12];
    this.P[i * 3 + 1] = a[1] * x + a[5] * y + a[9] * z + a[13];
    this.P[i * 3 + 2] = a[2] * x + a[6] * y + a[10] * z + a[14];
    let X = n[0] * nx + n[3] * ny + n[6] * nz, Y = n[1] * nx + n[4] * ny + n[7] * nz, Z = n[2] * nx + n[5] * ny + n[8] * nz;
    const l = 127 / (Math.hypot(X, Y, Z) || 1);
    this.N[i * 4] = X * l; this.N[i * 4 + 1] = Y * l; this.N[i * 4 + 2] = Z * l; this.N[i * 4 + 3] = edge * 127;
    this.G[i * 3] = gx; this.G[i * 3 + 1] = gy; this.G[i * 3 + 2] = gz;
    // 颜色存成 sqrt 以保住暗部精度
    this.C[i * 4] = Math.min(255, Math.sqrt(this.col[0]) * 255); this.C[i * 4 + 1] = Math.min(255, Math.sqrt(this.col[1]) * 255);
    this.C[i * 4 + 2] = Math.min(255, Math.sqrt(this.col[2]) * 255); this.C[i * 4 + 3] = this.sd * 255;
    return i;
  }
  t(a, b, c) {
    if (this.ni + 3 > this.icap) { this.icap *= 2; const n = new Uint32Array(this.icap); n.set(this.I); this.I = n; }
    this.I[this.ni++] = a; this.I[this.ni++] = this.flip ? c : b; this.I[this.ni++] = this.flip ? b : c;
  }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }

  // 倒角方料。seg 为沿长向的细分步长(供顶点光照用), warp 可在局部空间弯曲形体。
  box(w, h, d, { b = .025, seg = 1.4, ax, warp } = {}) {
    COUNT.n++;
    const S = [w / 2, h / 2, d / 2]; b = Math.min(b, S[0] * .45, S[1] * .45, S[2] * .45);
    if (ax === undefined) ax = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
    const ay = (ax + 1) % 3, az = (ax + 2) % 3, sh = [rr(0, 40), rr(-1.2, 1.2), rr(.3, 1.6)];
    const cuts = S.map(s => { const L = 2 * (s - b), n = Math.max(1, Math.min(24, Math.round(L / seg))); return Array.from({ length: n + 1 }, (_, i) => -s + b + L * i / n); });
    const put = (p, n, e) => {
      let q = p; if (warp) { q = warp(p[0], p[1], p[2]); }
      return this.v(q[0], q[1], q[2], n[0], n[1], n[2], p[ax] + sh[0], p[ay] + sh[1], p[az] + sh[2], e);
    };
    for (let k = 0; k < 3; k++) {
      const u = (k + 1) % 3, v = (k + 2) % 3;
      for (const s of [-1, 1]) {
        const n = [0, 0, 0]; n[k] = s; const cu = cuts[u], cv = cuts[v], id = [];
        for (const a of cu) for (const c of cv) { const p = [0, 0, 0]; p[k] = s * S[k]; p[u] = a; p[v] = c; id.push(put(p, n, 0)); }
        const W = cv.length;
        for (let i = 0; i < cu.length - 1; i++) for (let j = 0; j < W - 1; j++) {
          const a = id[i * W + j], bb = id[(i + 1) * W + j], c = id[(i + 1) * W + j + 1], dd = id[i * W + j + 1];
          s > 0 ? this.q(a, bb, c, dd) : this.q(a, dd, c, bb);
        }
      }
      // 沿 k 向的四条倒角棱
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const nu = [0, 0, 0], nv = [0, 0, 0]; nu[u] = su; nv[v] = sv; let A = -1, B = -1;
        for (const a of cuts[k]) {
          const p1 = [0, 0, 0], p2 = [0, 0, 0]; p1[k] = p2[k] = a;
          p1[u] = su * S[u]; p1[v] = sv * (S[v] - b); p2[u] = su * (S[u] - b); p2[v] = sv * S[v];
          const i1 = put(p1, nu, 1), i2 = put(p2, nv, 1);
          if (A >= 0 && su * sv > 0) this.q(A, B, i2, i1);
          if (A >= 0 && su * sv < 0) this.q(A, i1, i2, B);
          A = i1; B = i2;
        }
      }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const a = put([x * S[0], y * (S[1] - b), z * (S[2] - b)], [x, 0, 0], 1), c = put([x * (S[0] - b), y * S[1], z * (S[2] - b)], [0, y, 0], 1), e = put([x * (S[0] - b), y * (S[1] - b), z * S[2]], [0, 0, z], 1);
      x * y * z > 0 ? this.t(a, c, e) : this.t(a, e, c);
    }
    return this;
  }
  // 从 p0 到 p1 的方料, up 指定截面 h 的朝向
  beam(p0, p1, w, h, o = {}) {
    const d = p1.clone().sub(p0), L = d.length(); d.normalize();
    const up = (o.up || V(0, 1, 0)).clone(); if (Math.abs(up.dot(d)) > .98) up.set(0, 0, 1);
    const s = V().crossVectors(up, d).normalize(), u = V().crossVectors(d, s).normalize();
    const m = new THREE.Matrix4().makeBasis(s, u, d).setPosition(p0.clone().add(p1).multiplyScalar(.5));
    this.push(m).box(w, h, L, { ax: 2, ...o }); return this.pop();
  }
  // 无倒角小方块(齿牙等大量重复件)
  cube(w, h, d, taper = 1) {
    COUNT.n++;
    const x = w / 2, y = h / 2, z = d / 2, T = taper;
    const P = (a, b, c) => { const k = b > 0 ? T : 1; return [a * x * k, b * y, c * z * k]; };
    for (const [n, f] of [[[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]]) {
      const i = f.map(p => { const c = P(...p); return this.v(c[0], c[1], c[2], ...n, c[1], c[0], c[2], .4); });
      this.q(...i);
    }
    return this;
  }
  // 绕 Y 车削。profile: [[r,y],...] 自下而上(外表面)。crease: 折角阈值
  lathe(prof, seg = 24, { arc = TAU, start = 0, crease = .6, edge = 0, grain = 'y', rx = 1, rz = 1, warp } = {}) {
    COUNT.n++;
    const n = prof.length, seN = [];
    for (let i = 0; i < n - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; seN.push([dy / l, -dr / l]); }
    const g0 = rr(0, 40);
    for (let i = 0; i < n - 1; i++) {
      const cur = seN[i], pv = seN[i - 1], nx = seN[i + 1];
      const mix = (a, b) => { if (!b) return a; const d = a[0] * b[0] + a[1] * b[1]; if (d < Math.cos(crease)) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
      const nA = mix(cur, pv), nB = mix(cur, nx), row = [];
      const short = Math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]) < .045 ? 1 : 0;
      for (let j = 0; j <= seg; j++) {
        const t = start + arc * j / seg, s = Math.sin(t), c = Math.cos(t);
        for (const [p, nn] of [[prof[i], nA], [prof[i + 1], nB]]) {
          let q = [p[0] * s * rx, p[1], p[0] * c * rz]; const gq = grain === 'y' ? [p[1] + g0, p[0] * s, p[0] * c] : [t * Math.max(p[0], .2) + g0, p[0], p[1]];
          if (warp) q = warp(q[0], q[1], q[2], t);
          row.push(this.v(q[0], q[1], q[2], nn[0] * s / rx, nn[1], nn[0] * c / rz, gq[0], gq[1], gq[2], Math.max(edge, short)));
        }
      }
      for (let j = 0; j < seg; j++) { const a = row[j * 2], b = row[j * 2 + 1], c = row[j * 2 + 3], d = row[j * 2 + 2]; this.q(a, d, c, b); }
    }
    return this;
  }
  cyl(r, h, seg = 20, { b = .02, r2 = r, ...o } = {}) { // 以原点为心, 轴沿 Y
    b = Math.min(b, r * .4, h * .4);
    return this.lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [r2 - b, h / 2], [0, h / 2]], seg, { crease: .3, ...o });
  }
  // 矩形截面圆环, 轴沿 Y。R 外径半径, w 径向阔, t 轴向厚
  ring(R, w, t, seg = 72, { b = .012, ...o } = {}) {
    b = Math.min(b, w * .3, t * .3); const r = R - w, y = t / 2;
    return this.lathe([[r + b, -y], [R - b, -y], [R, -y + b], [R, y - b], [R - b, y], [r + b, y], [r, y - b], [r, -y + b], [r + b, -y]], seg, { crease: .3, grain: 't', ...o });
  }
  ball(r, seg = 16, rows = 10, sy = 1, o = {}) {
    return this.lathe(Array.from({ length: rows + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / rows; return [Math.max(0, Math.cos(a)) * r, Math.sin(a) * r * sy]; }), seg, { crease: 2, ...o });
  }
  // 沿曲线放样的管。rad(t)->半径, prof(a,t)->截面缩放
  tube(pts, rad, seg = 10, { prof, cap = true, closed = false, up0, sq = 1 } = {}) {
    COUNT.n++;
    const n = pts.length, rf = typeof rad === 'function' ? rad : () => rad, T = [], g0 = rr(0, 40);
    for (let i = 0; i < n; i++) T.push(pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
    let N = (up0 || (Math.abs(T[0].y) > .9 ? V(1, 0, 0) : V(0, 1, 0))).clone(); N.addScaledVector(T[0], -N.dot(T[0])).normalize();
    const id = []; let len = 0;
    for (let i = 0; i < n; i++) {
      if (i) { N.addScaledVector(T[i], -N.dot(T[i])).normalize(); len += pts[i].distanceTo(pts[i - 1]); }
      const B = V().crossVectors(T[i], N), t = i / (n - 1), r = rf(t), row = [];
      for (let j = 0; j <= seg; j++) {
        const a = TAU * j / seg, k = r * (prof ? prof(a, t) : 1), c = Math.cos(a), s = Math.sin(a) * sq;
        const nx = N.x * c + B.x * s, ny = N.y * c + B.y * s, nz = N.z * c + B.z * s;
        row.push(this.v(pts[i].x + nx * k, pts[i].y + ny * k, pts[i].z + nz * k, nx, ny, nz, len + g0, c * r, s * r, 0));
      }
      id.push(row);
      if (i) for (let j = 0; j < seg; j++) this.q(id[i - 1][j], id[i - 1][j + 1], row[j + 1], row[j]);
    }
    if (cap && !closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) {
      const c = T[i].clone().multiplyScalar(s), k = this.v(pts[i].x, pts[i].y, pts[i].z, c.x, c.y, c.z, 0, 0, 0, 0), row = [];
      for (let j = 0; j <= seg; j++) { row.push(id[i][j]); }
      for (let j = 0; j < seg; j++) s > 0 ? this.t(k, row[j], row[j + 1]) : this.t(k, row[j + 1], row[j]);
    }
    return this;
  }
  // 沿曲线弯曲的矩形截面板条(屋面板、博风、弯臂)。side 为板宽方向
  strip(pts, side, w, h, { b = .02, wf } = {}) {
    COUNT.n++;
    const n = pts.length, g0 = rr(0, 40), g1 = rr(-1.2, 1.2), g2 = rr(.3, 1.6), rows = []; let len = 0;
    const sec = [], x = w / 2, y = h / 2, c = Math.min(b, x * .45, y * .45);
    const add = (_, A, nA, B, nB, e) => sec.push([A, nA, B, nB, e]);
    add(0, [x - c, y], [0, 1], [-x + c, y], [0, 1], 0); add(0, [-x + c, y], [0, 1], [-x, y - c], [-1, 0], 1);
    add(0, [-x, y - c], [-1, 0], [-x, -y + c], [-1, 0], 0); add(0, [-x, -y + c], [-1, 0], [-x + c, -y], [0, -1], 1);
    add(0, [-x + c, -y], [0, -1], [x - c, -y], [0, -1], 0); add(0, [x - c, -y], [0, -1], [x, -y + c], [1, 0], 1);
    add(0, [x, -y + c], [1, 0], [x, y - c], [1, 0], 0); add(0, [x, y - c], [1, 0], [x - c, y], [0, 1], 1);
    for (let i = 0; i < n; i++) {
      const T = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const S = side.clone().addScaledVector(T, -side.dot(T)).normalize(), U = V().crossVectors(T, S), k = wf ? wf(i / (n - 1)) : 1;
      if (i) len += pts[i].distanceTo(pts[i - 1]);
      const at = (q, nn, e) => this.v(pts[i].x + S.x * q[0] * k + U.x * q[1], pts[i].y + S.y * q[0] * k + U.y * q[1], pts[i].z + S.z * q[0] * k + U.z * q[1],
        S.x * nn[0] + U.x * nn[1], S.y * nn[0] + U.y * nn[1], S.z * nn[0] + U.z * nn[1], len + g0, q[0] * k + g1, q[1] + g2, e);
      rows.push(sec.map(([A, nA, B, nB, e]) => [at(A, nA, e), at(B, nB, e)]));
      if (i) for (let j = 0; j < 8; j++) this.q(rows[i - 1][j][0], rows[i - 1][j][1], rows[i][j][1], rows[i][j][0]);
    }
    for (const [i, s] of [[0, -1], [n - 1, 1]]) {
      const T = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize().multiplyScalar(s);
      const ids = rows[i].map(([a]) => this._cp(a, T));
      for (let j = 1; j < 7; j++) s > 0 ? this.t(ids[0], ids[j], ids[j + 1]) : this.t(ids[0], ids[j + 1], ids[j]);
    }
    return this;
  }
  _cp(i, n) { // 复制顶点并换法线(局部方向)
    if (this.nv >= this.cap) this._grow();
    const k = this.nv++, m = this.nm.elements;
    for (let j = 0; j < 3; j++) { this.P[k * 3 + j] = this.P[i * 3 + j]; this.G[k * 3 + j] = this.G[i * 3 + j]; }
    for (let j = 0; j < 4; j++) this.C[k * 4 + j] = this.C[i * 4 + j];
    const X = m[0] * n.x + m[3] * n.y + m[6] * n.z, Y = m[1] * n.x + m[4] * n.y + m[7] * n.z, Z = m[2] * n.x + m[5] * n.y + m[8] * n.z, l = 127 / (Math.hypot(X, Y, Z) || 1);
    this.N[k * 4] = X * l; this.N[k * 4 + 1] = Y * l; this.N[k * 4 + 2] = Z * l; this.N[k * 4 + 3] = 40;
    return k;
  }
  // 平面多边形拉伸(XY 平面, 沿 Z 厚 d), 带倒角。pts 逆时针
  prism(pts, d, { b = .02, holes = [], smooth = .5 } = {}) {
    COUNT.n++;
    const area = p => p.reduce((s, a, i) => { const c = p[(i + 1) % p.length]; return s + a[0] * c[1] - c[0] * a[1]; }, 0);
    const P = area(pts) < 0 ? pts.slice().reverse() : pts, H = holes.map(h => area(h) > 0 ? h.slice().reverse() : h), z = d / 2, g0 = rr(0, 40), g1 = rr(-1, 1);
    const norms = p => p.map((a, i) => { const c = p[(i + 1) % p.length], x = c[0] - a[0], y = c[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; });
    const inset = p => { const n = norms(p); return p.map((a, i) => { const m = n[(i + p.length - 1) % p.length], k = n[i], dd = 1 + m[0] * k[0] + m[1] * k[1]; const f = b / Math.max(dd, .35); return [a[0] - (m[0] + k[0]) * f, a[1] - (m[1] + k[1]) * f]; }); };
    const loops = [P, ...H], ins = loops.map(inset);
    const tris = THREE.ShapeUtils.triangulateShape(ins[0].map(p => new THREE.Vector2(...p)), ins.slice(1).map(h => h.map(p => new THREE.Vector2(...p))));
    const flat = ins.flat();
    for (const s of [1, -1]) {
      const id = flat.map(p => this.v(p[0], p[1], s * z, 0, 0, s, p[0] + g0, p[1] + g1, s * z, 0));
      for (const [a, c, e] of tris) s > 0 ? this.t(id[a], id[c], id[e]) : this.t(id[a], id[e], id[c]);
    }
    loops.forEach((p, li) => {
      const q = ins[li], n = norms(p), L = p.length;
      for (let i = 0; i < L; i++) {
        const j = (i + 1) % L, m = n[(i + L - 1) % L], k = n[i], o = n[j];
        const sm = (a, c) => { const dt = a[0] * c[0] + a[1] * c[1]; if (dt < Math.cos(smooth)) return a; const l = Math.hypot(a[0] + c[0], a[1] + c[1]); return [(a[0] + c[0]) / l, (a[1] + c[1]) / l]; };
        const na = sm(k, m), nb = sm(k, o);
        const w = (pt, zz, nn, nz, e) => this.v(pt[0], pt[1], zz, nn[0], nn[1], nz, pt[0] + g0, pt[1] + g1, zz, e);
        this.q(w(p[i], -z + b, na, 0, 0), w(p[j], -z + b, nb, 0, 0), w(p[j], z - b, nb, 0, 0), w(p[i], z - b, na, 0, 0));
        this.q(w(p[i], z - b, na, 0, 1), w(p[j], z - b, nb, 0, 1), w(q[j], z, [0, 0], 1, 1), w(q[i], z, [0, 0], 1, 1));
        this.q(w(q[i], -z, [0, 0], -1, 1), w(q[j], -z, [0, 0], -1, 1), w(p[j], -z + b, nb, 0, 1), w(p[i], -z + b, na, 0, 1));
      }
    });
    return this;
  }
  // 齿牙沿圆周排布, 轴 Y
  teeth(n, R, w, h, d, { taper = .7, side = 0, y = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n;
      this.push(side ? M(Math.sin(a) * R, y, Math.cos(a) * R, side < 0 ? Math.PI : 0, side < 0 ? -a : a, 0) : M(Math.sin(a) * R, y, Math.cos(a) * R, 0, a, 0).multiply(M(0, 0, 0, Math.PI / 2, 0, 0)));
      this.cube(w, h, d, taper); this.pop();
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.nv;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true)); // w = 棱边
    g.setAttribute('aGrain', new THREE.BufferAttribute(this.G.slice(0, n * 3), 3));
    g.setAttribute('aTint', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true));  // w = 种子
    const ao = new Uint8Array(n * 4).fill(255); // x: 合拢时天光 y: 敞开时天光 z: 棱边
    for (let i = 0; i < n; i++) ao[i * 4 + 2] = this.N[i * 4 + 3] * 2;
    g.setAttribute('aAO', new THREE.BufferAttribute(ao, 4, true));
    g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1));
    this.P = this.N = this.G = this.C = this.I = null;
    return g;
  }
}

// 组：一个可独立运动/拆解/隐去的部件，内含若干材质的网格
export class Part {
  constructor(name, { shell = false, ex = [0, 0, 0] } = {}) {
    this.name = name; this.shell = shell; this.ex = V(...ex); this.k = {}; this.obj = new THREE.Group(); this.obj.name = name;
    this.uni = { uFade: { value: 1 }, uOpen: { value: 0 } }; this.meshes = [];
  }
  m(kind) { return this.k[kind] ||= new Mesher(); }
  build(matFor) {
    for (const kind in this.k) {
      const me = this.k[kind]; if (!me.nv) continue;
      const mesh = new THREE.Mesh(me.geometry(), matFor(kind, this.uni));
      mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kind = kind; mesh.userData.part = this;
      this.obj.add(mesh); this.meshes.push(mesh);
    }
    this.k = null; return this;
  }
}
export const curve = (pts, n, closed = false) => new THREE.CatmullRomCurve3(pts, closed, 'centripetal').getPoints(n);
