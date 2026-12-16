/* Choo-Choo Control Center — tiny synthesized sound engine (no audio files needed). */
(function () {
  'use strict';
  const TT = (window.TT = window.TT || {});

  const VOLUME = 0.55;
  const LANE_NOTES = [523.25, 659.25, 783.99, 880.0]; // C5 E5 G5 A5 — always sounds nice together
  const SPARKLE_NOTES = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

  const A = {
    ctx: null,
    master: null,
    noiseBuf: null,
    enabled: true,
    last: Object.create(null),

    /* Must be called from a user gesture (tap / key). Safe to call many times. */
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
          this.ctx = new AC();
        } catch (e) {
          return;
        }
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 12;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.25;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? VOLUME : 0;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
    },

    setEnabled(on) {
      this.enabled = !!on;
      if (this.master) this.master.gain.setTargetAtTime(on ? VOLUME : 0, this.ctx.currentTime, 0.05);
    },

    /* Rate limiter so a toddler mashing buttons never turns into a wall of noise. */
    ok(key, gap) {
      if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return false;
      const now = this.ctx.currentTime;
      const l = this.last[key];
      if (l !== undefined && now - l < gap) return false;
      this.last[key] = now;
      return true;
    },

    env(g, t, attack, peak, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    },

    tone(freq, dur, type, vol, delay, freqEnd) {
      const c = this.ctx;
      const t = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      this.env(g, t, Math.min(0.02, dur * 0.3), vol, dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.05);
    },

    noise(dur, freq, q, vol, delay, type) {
      const c = this.ctx;
      const t = c.currentTime + (delay || 0);
      const s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = c.createGain();
      this.env(g, t, 0.01, vol, dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t, Math.random() * 0.4);
      s.stop(t + dur + 0.05);
    },

    /* ---------- the sounds ---------- */

    boop(lane) {
      if (!this.ok('boop' + lane, 0.09)) return;
      const f = LANE_NOTES[lane % LANE_NOTES.length];
      this.tone(f, 0.22, 'triangle', 0.32);
      this.tone(f * 2, 0.12, 'sine', 0.08);
    },

    sparkle() {
      if (!this.ok('sparkle', 0.06)) return;
      const f = SPARKLE_NOTES[(Math.random() * SPARKLE_NOTES.length) | 0];
      this.tone(f, 0.18, 'sine', 0.12);
    },

    /* Diesel / bullet train horn: a friendly major chord, "toot-toot". */
    horn(pitch) {
      if (!this.ok('horn', 0.3)) return;
      const p = pitch || 1;
      const c = this.ctx;
      const base = c.currentTime;
      const parts = [[0, 0.2], [0.28, 0.42]];
      for (const part of parts) {
        const t = base + part[0];
        const len = part[1];
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 1500;
        f.Q.value = 1;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
        g.gain.setValueAtTime(0.16, t + len - 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        f.connect(g);
        g.connect(this.master);
        for (const fr of [311.13, 392.0, 466.16]) {
          const o = c.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = fr * p;
          o.connect(f);
          o.start(t);
          o.stop(t + len + 0.05);
        }
      }
    },

    /* Steam whistle: "whoo-whoo". */
    whistle() {
      if (!this.ok('horn', 0.3)) return;
      this.tone(784, 0.32, 'triangle', 0.15);
      this.tone(988, 0.32, 'triangle', 0.11);
      this.tone(784, 0.5, 'triangle', 0.15, 0.38);
      this.tone(988, 0.5, 'triangle', 0.11, 0.38);
    },

    toot(type) {
      if (type === 'steam') this.whistle();
      else this.horn(type === 'bullet' ? 1.26 : 1);
    },

    /* "Ding-ding" — the train is about to leave. */
    bell() {
      if (!this.ok('bell', 0.35)) return;
      for (const d of [0, 0.24]) {
        this.tone(1318.5, 0.6, 'sine', 0.22, d);
        this.tone(2637, 0.3, 'sine', 0.06, d);
      }
    },

    /* Happy arrival jingle. */
    chime() {
      if (!this.ok('chime', 0.3)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.16, i * 0.08));
    },

    /* Steam "chuff-chuff" when leaving. */
    chuff() {
      if (!this.ok('chuff', 0.6)) return;
      for (let i = 0; i < 4; i++) this.noise(0.13, 700, 0.9, 0.28, i * 0.19);
    },

    pop() {
      if (!this.ok('pop', 0.07)) return;
      this.tone(520 + Math.random() * 200, 0.09, 'sine', 0.13, 0, 1300);
    },

    boing() {
      if (!this.ok('boing', 0.35)) return;
      this.tone(150, 0.45, 'triangle', 0.3, 0, 620);
    },

    clunk() {
      if (!this.ok('clunk', 0.2)) return;
      this.noise(0.09, 500, 1, 0.45, 0, 'lowpass');
      this.tone(110, 0.14, 'square', 0.07);
    },

    giggle() {
      if (!this.ok('giggle', 0.5)) return;
      [880, 1046.5, 932.3, 1174.7, 1046.5].forEach((f, i) => this.tone(f, 0.09, 'sine', 0.13, i * 0.075));
    },

    /* Metallic "clink-clank" of a coupling opening. */
    clank() {
      if (!this.ok('clank', 0.15)) return;
      this.tone(1250, 0.07, 'square', 0.05);
      this.tone(830, 0.12, 'square', 0.05, 0.05);
      this.noise(0.07, 3200, 1.5, 0.22, 0, 'highpass');
    },

    /* A wagon rolling away: "wheee". */
    whee() {
      if (!this.ok('whee', 0.25)) return;
      this.tone(330, 0.45, 'sine', 0.14, 0, 760);
      this.tone(660, 0.3, 'triangle', 0.05, 0.05, 1200);
    },

    dingDong() {
      if (!this.ok('dingdong', 0.6)) return;
      this.tone(659.25, 0.55, 'sine', 0.2);
      this.tone(523.25, 0.8, 'sine', 0.2, 0.32);
    }
  };

  TT.audio = A;
})();
