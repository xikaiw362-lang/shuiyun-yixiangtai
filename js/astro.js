// 天象推算：太阳、月亮、五星(黄道坐标)、昼夜时刻、时辰名。精度约数角分到半度，足够摆放珠子。
const R = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
export const LAT = 34.8 * R, EPS = 23.4393 * R;             // 汴京纬度、黄赤交角
const EL = { // JPL 近似轨道根数(1800–2050)：a e I L ϖ Ω 及每世纪变率
  水: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 3.7e-7, 1.906e-5, -.00594749, 149472.67411175, .16047689, -.12534081],
  金: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 3.9e-6, -4.107e-5, -.0007889, 58517.81538729, .00268329, -.27769418],
  地: [1.00000261, .01671123, -1.531e-5, 100.46457166, 102.93768193, 0, 5.62e-6, -4.392e-5, -.01294668, 35999.37244981, .32327364, 0],
  火: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 1.847e-5, 7.882e-5, -.00813131, 19140.30268499, .44441088, -.29257343],
  木: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -1.1607e-4, -1.3253e-4, -.00183714, 3034.74612775, .21252668, .20469106],
  土: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -5.0991e-4, .00193609, 1222.49362201, -.41897216, -.28867794],
};
const helio = (k, T) => {
  const e = EL[k], v = i => e[i] + e[i + 6] * T, a = v(0), ec = v(1), I = v(2) * R, L = v(3), w = v(4), O = v(5) * R, om = w * R - O, Mm = mod(L - w + 180, 360) - 180;
  let E = Mm * R; for (let i = 0; i < 8; i++) E -= (E - ec * Math.sin(E) - Mm * R) / (1 - ec * Math.cos(E));
  const x = a * (Math.cos(E) - ec), y = a * Math.sqrt(1 - ec * ec) * Math.sin(E), cO = Math.cos(O), sO = Math.sin(O), co = Math.cos(om), so = Math.sin(om), cI = Math.cos(I);
  return [(co * cO - so * sO * cI) * x + (-so * cO - co * sO * cI) * y, (co * sO + so * cO * cI) * x + (-so * sO + co * cO * cI) * y, so * Math.sin(I) * x + co * Math.sin(I) * y];
};
export function sky(date) { // 返回各曜当日黄经黄纬(当日平春分点, 弧度)
  const jd = date.getTime() / 864e5 + 2440587.5, T = (jd - 2451545) / 36525, p = T * 1.39697 * R, E = helio('地', T), out = {};
  const put = (n, x, y, z) => { out[n] = { lon: mod(Math.atan2(y, x) + p, 2 * Math.PI), lat: Math.atan2(z, Math.hypot(x, y)) }; };
  put('日', -E[0], -E[1], -E[2]); for (const k of ['水', '金', '火', '木', '土']) { const h = helio(k, T); put(k, h[0] - E[0], h[1] - E[1], h[2] - E[2]); }
  const d = jd - 2451545, L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * R, F = (93.272 + 13.22935 * d) * R, D = (297.85 + 12.190749 * d) * R, Ms = (357.529 + .98560028 * d) * R;
  out.月 = { lon: mod((L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + .658 * Math.sin(2 * D) - .186 * Math.sin(Ms) + .214 * Math.sin(2 * M) - .114 * Math.sin(2 * F)) * R, 2 * Math.PI), lat: (5.128 * Math.sin(F) + .281 * Math.sin(M + F) + .278 * Math.sin(M - F)) * R };
  return out;
}
export const ecl2eq = (lon, lat, eps = EPS) => { const x = Math.cos(lat) * Math.cos(lon), y = Math.cos(lat) * Math.sin(lon), z = Math.sin(lat), Y = y * Math.cos(eps) - z * Math.sin(eps), Z = y * Math.sin(eps) + z * Math.cos(eps); return [mod(Math.atan2(Y, x), 2 * Math.PI), Math.asin(Z)]; };
export const eq2ecl = (ra, de, eps = EPS) => { const x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de), Y = y * Math.cos(eps) + z * Math.sin(eps), Z = -y * Math.sin(eps) + z * Math.cos(eps); return [mod(Math.atan2(Y, x), 2 * Math.PI), Math.asin(Z)]; };
// 日出日没(占全日之比, 地方平时, 近似)
export const daylight = dec => { const c = (Math.sin(-.833 * R) - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec)), h = Math.acos(Math.max(-1, Math.min(1, c))) / (2 * Math.PI); return [.5 - h, .5 + h]; };
// 太阳方向：东 +x, 上 +y, 南 +z
export const sunDir = (T, dec) => { const H = (T / 86400 - .5) * 2 * Math.PI, cd = Math.cos(dec), a = cd * Math.cos(H), s = Math.sin(dec); return [-cd * Math.sin(H), a * Math.cos(LAT) + s * Math.sin(LAT), a * Math.sin(LAT) - s * Math.cos(LAT)]; };
const ZHI = '子丑寅卯辰巳午未申酉戌亥', KE = ['初刻', '一刻', '二刻', '三刻'];
export const shichen = T => { const h = Math.floor(mod(T, 86400) / 3600), q = Math.floor(mod(T, 3600) / 900); return { z: ZHI[Math.floor((h + 1) / 2) % 12], b: h % 2 ? '初' : '正', k: KE[q], h, q }; };
export const hourName = h => ZHI[Math.floor((h + 1) / 2) % 12] + (h % 2 ? '初' : '正');
const TERM = '春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒 立春 雨水 惊蛰'.split(' ');
export const term = lon => { const d = lon / R, i = Math.floor((d + .5) / 15) % 24; return { name: TERM[i], days: Math.max(0, Math.round((d - i * 15) / .9856)) }; };
// 某黄经处所入宿度(古度), yr 为星位历元
export function lodge(lon, mansions, yr) {
  const [ra] = ecl2eq(lon, 0), a = (yr - 2000) * 50.29 / 3600 * R; let best = [99, ''];
  for (const [n, r, d] of mansions) { const [l, b] = eq2ecl(r * R, d * R), [q] = ecl2eq(l + a, b), k = mod(ra - q, 2 * Math.PI); if (k < best[0]) best = [k, n]; }
  return { name: best[1], deg: best[0] / (2 * Math.PI) * 365.2575 };
}
