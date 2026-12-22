// 声：水、木轮、铃、鼓、钟、钲。全部即时合成，须经点击方才出声。
export class Sound {
  constructor() { this.on = false; this.last = {}; }
  start() {
    if (!this.c) {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), g = this.g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = 0; g.connect(k).connect(c.destination);
      const L = c.sampleRate * 2, b = this.nb = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
      // 堂中余响
      const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let q = 0; q < 2; q++) { const a = ir.getChannelData(q); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3.2); }
      const rv = this.rv = c.createConvolver(), rg = c.createGain(); rv.buffer = ir; rg.gain.value = .22; rv.connect(rg).connect(g);
      // 流水
      const w = this.w = c.createGain(); w.gain.value = 0; w.connect(g); for (const [f, q, v, r] of [[520, .8, .5, .31], [1350, 1.4, .26, .47], [2900, 1.1, .1, .73]]) { const s = c.createBufferSource(), bp = c.createBiquadFilter(), a = c.createGain(), lf = c.createOscillator(), lg = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = .8 + r * .4; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; a.gain.value = v; lf.frequency.value = r * 2.7; lg.gain.value = f * .22; lf.connect(lg).connect(bp.frequency); lf.start(); s.connect(bp).connect(a).connect(w); s.start(0, r); }
    }
    this.c.resume(); this.on = true; this.g.gain.setTargetAtTime(.8, this.c.currentTime, .15);
  }
  stop() { this.on = false; if (this.c) this.g.gain.setTargetAtTime(0, this.c.currentTime, .1); }
  water(v) { if (this.c) this.w.gain.setTargetAtTime(v, this.c.currentTime, .5); }
  _tone(f, v, d, t = 0, type = 'sine', f2) { const c = this.c, o = c.createOscillator(), a = c.createGain(), s = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d * .5); a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(v, s + .003); a.gain.exponentialRampToValueAtTime(1e-4, s + d); o.connect(a); a.connect(this.g); a.connect(this.rv); o.start(s); o.stop(s + d + .05); }
  _noise(f, q, v, d, t = 0) { const c = this.c, n = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(), s = c.currentTime + t; n.buffer = this.nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(1e-4, s + d); n.connect(b).connect(a); a.connect(this.g); a.connect(this.rv); n.start(s, Math.random()); n.stop(s + d + .02); }
  hit(k, v = 1) {
    if (!this.on) return; const now = this.c.currentTime; if (now - (this.last[k] || -9) < .12) return; this.last[k] = now;
    if (k === 'tip') { this._noise(780, 5, .5 * v, .09); this._tone(260, .16 * v, .1, 0, 'triangle', 170); }
    if (k === 'lock') { this._noise(420, 3, .8 * v, .16); this._tone(118, .34 * v, .24, 0, 'sine', 62); this._noise(1500, 6, .2 * v, .05, .035); }
    if (k === 'gu') { this._tone(132, .5 * v, .55, 0, 'sine', 68); this._noise(240, 1.2, .45 * v, .1); }
    if (k === 'ling') for (let i = 0; i < 5; i++) for (const [m, a] of [[1, .09], [2.71, .05], [5.15, .02]]) this._tone(1480 * m, a * v * (1 - i * .12), .5, i * .115);
    if (k === 'zhong') for (const [m, a, d] of [[.5, .16, 5], [1, .2, 4.2], [1.19, .12, 3.4], [1.5, .07, 2.6], [2, .1, 2.4], [2.62, .05, 1.5], [3.9, .03, .8]]) this._tone(208 * m, a * v, d);
    if (k === 'zheng') for (const [m, a, d] of [[1, .13, 1.7], [1.47, .09, 1.3], [2.09, .08, 1.0], [2.56, .05, .8], [3.4, .04, .5]]) this._tone(415 * m, a * v, d, 0, 'sine', 415 * m * .985);
  }
}
