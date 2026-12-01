// Fully procedural WebAudio soundscape: drones, positional one-shots and loops, silence.
APT.AudioManager = class {
  constructor() {
    this.ctx = null;
    this.loops = {};
    this.L = { x: 0, y: 0, room: null };
    this.silentUntil = 0;
  }

  get ok() { return !!this.ctx; }
  get now() { return this.ctx.currentTime; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = APT.settings.volume;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(c.destination);
    this.ambBus = c.createGain(); this.ambBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    // room reverb from a generated impulse response
    try {
      const L = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, L, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); }
      this.verb = c.createConvolver(); this.verb.buffer = ir;
      this.verbIn = this.gain(0.2); this.verbIn.connect(this.verb); this.verb.connect(this.master);
      this.sfxBus.connect(this.verbIn); this.ambBus.connect(this.verbIn);
    } catch (e) { this.verbIn = null; }
    // shared noise buffers
    const len = c.sampleRate * 2;
    this.white = c.createBuffer(1, len, c.sampleRate);
    const w = this.white.getChannelData(0);
    for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;
    this.brown = c.createBuffer(1, len * 2, c.sampleRate);
    const b = this.brown.getChannelData(0); let last = 0;
    for (let i = 0; i < len * 2; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    this.buildDrone();
  }

  setVolume(v) { if (this.ctx) this.master.gain.setTargetAtTime(v, this.now, 0.05); }

  // ---------- building blocks ----------
  osc(type, f) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  filt(type, f, q) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; }
  gain(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  noise(buf) {
    const s = this.ctx.createBufferSource(); s.buffer = buf || this.white; s.loop = true;
    return s;
  }
  env(param, t, a, peak, d) {
    param.cancelScheduledValues(t);
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(peak, t + a);
    param.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  startStop(src, t, dur) { src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05); }

  spatial(x, y, room) {
    if (x === undefined || x === null) return { g: 1, p: 0, m: false };
    const dx = x - this.L.x, dy = y - this.L.y;
    const d = Math.hypot(dx, dy);
    const g = Math.pow(APT.clamp(1 - d / 340, 0, 1), 1.6);
    return { g, p: APT.clamp(dx / 170, -0.9, 0.9), m: !!(room && this.L.room && room !== this.L.room) };
  }

  // Output chain: gain -> panner -> (lowpass if behind a wall) -> bus
  out(o) {
    const c = this.ctx, s = this.spatial(o.x, o.y, o.room);
    const g = this.gain((o.vol === undefined ? 1 : o.vol) * s.g);
    let node = g;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = s.p; g.connect(p); node = p; }
    if (s.m || o.muffle) { const lp = this.filt('lowpass', o.muffle ? 350 : 750); node.connect(lp); node = lp; }
    node.connect(o.bus || this.sfxBus);
    g._audible = s.g > 0.005;
    return g;
  }

  play(name, o) {
    if (!this.ctx) return;
    o = o || {};
    const fn = this.S[name];
    if (!fn) return;
    try { fn.call(this, o); } catch (e) { console.warn('sfx', name, e); }
  }

  // ---------- ambience ----------
  buildDrone() {
    const c = this.ctx, t = this.now;
    this.drone = this.gain(0); this.drone.connect(this.ambBus);
    const lp = this.filt('lowpass', 110, 1); lp.connect(this.drone);
    const a = this.osc('sine', 55), b = this.osc('sine', 55.6), d = this.osc('sawtooth', 27.5);
    const dg = this.gain(0.35); d.connect(dg); dg.connect(lp);
    a.connect(lp); b.connect(lp);
    const lfo = this.osc('sine', 0.07), lg = this.gain(40); lfo.connect(lg); lg.connect(lp.frequency);
    const rum = this.noise(this.brown), rg = this.gain(0.6); rum.connect(rg); rg.connect(lp);
    [a, b, d, lfo].forEach(o => o.start(t)); rum.start(t);
    // room tone (very quiet air)
    this.tone = this.gain(0); this.tone.connect(this.ambBus);
    const tn = this.noise(this.brown), tf = this.filt('lowpass', 500); tn.connect(tf); tf.connect(this.tone); tn.start(t);
  }

  setStage(stage) {
    if (!this.ctx) return;
    const dv = [0, 0.03, 0.06, 0.1, 0.16, 0.05][stage] || 0.05;
    const tv = [0, 0.05, 0.05, 0.04, 0.03, 0.02][stage] || 0.03;
    this.drone.gain.setTargetAtTime(dv, this.now, 2);
    this.tone.gain.setTargetAtTime(tv, this.now, 2);
    if (this.verbIn) this.verbIn.gain.setTargetAtTime([0, 0.16, 0.2, 0.28, 0.42, 0.14][stage] || 0.18, this.now, 1);
  }

  // Silence as a mechanic: everything ambient fades out, then slowly back.
  silence(sec) {
    if (!this.ctx) return;
    const t = this.now;
    this.silentUntil = t + sec;
    this.ambBus.gain.cancelScheduledValues(t);
    this.ambBus.gain.setTargetAtTime(0, t, 0.5);
    this.ambBus.gain.setTargetAtTime(1, t + sec, 1.5);
  }
  get silent() { return this.ctx && this.now < this.silentUntil; }

  setListener(x, y, room) { this.L.x = x; this.L.y = y; this.L.room = room; }

  // ---------- loops ----------
  loop(id, type, o) {
    if (!this.ctx || this.loops[id]) return this.loops[id];
    o = o || {};
    const c = this.ctx, t = this.now;
    const h = { id, type, o, vol: o.vol === undefined ? 1 : o.vol, srcs: [] };
    h.g = this.gain(0);
    let node = h.g;
    if (c.createStereoPanner) { h.p = c.createStereoPanner(); node.connect(h.p); node = h.p; }
    h.lp = this.filt('lowpass', 20000); node.connect(h.lp);
    h.lp.connect(o.bus === 'sfx' ? this.sfxBus : this.ambBus);
    const input = h.input = this.gain(1); input.connect(h.g);
    const add = s => { h.srcs.push(s); s.start(t); return s; };
    if (type === 'hum') {
      const f = this.filt('bandpass', 240, 2); f.connect(input);
      const s1 = this.osc('sawtooth', 120), s2 = this.osc('square', 60), g2 = this.gain(0.3);
      s1.connect(f); s2.connect(g2); g2.connect(f); add(s1); add(s2);
      h.base = 0.05;
    } else if (type === 'fridge') {
      const s1 = this.osc('sine', 55), s2 = this.osc('sine', 110), g2 = this.gain(0.4);
      s1.connect(input); s2.connect(g2); g2.connect(input); add(s1); add(s2); h.base = 0.06;
    } else if (type === 'static') {
      const n = this.noise(), f = this.filt('highpass', 1500); n.connect(f); f.connect(input); add(n); h.base = 0.06;
    } else if (type === 'radio') {
      const n = this.noise(), f = this.filt('bandpass', 2500, 1), ng = this.gain(0.15);
      n.connect(f); f.connect(ng); ng.connect(input); add(n);
      h.music = this.filt('lowpass', 1300); h.music.connect(input);
      h.next = t + 0.1; h.base = 0.12;
      h.tick = () => {
        const scale = [196, 220, 233, 261.6, 293.7, 311.1, 349.2];
        while (h.next < this.now + 0.3) {
          const n2 = this.osc('triangle', APT.pick(scale) * (Math.random() < 0.3 ? 0.5 : 1));
          const g = this.gain(0); n2.connect(g); g.connect(h.music);
          this.env(g.gain, h.next, 0.02, 0.5, 0.6);
          n2.start(h.next); n2.stop(h.next + 0.8);
          h.next += APT.pick([0.45, 0.45, 0.9, 0.3]);
        }
      };
    } else if (type === 'ring') {
      h.next = t + 0.05; h.base = 0.18;
      h.tick = () => {
        while (h.next < this.now + 0.3) {
          for (let i = 0; i < 12; i++) {
            const s = this.osc('square', i % 2 ? 660 : 880), g = this.gain(0);
            const st = h.next + i * 0.08;
            s.connect(g); g.connect(input);
            g.gain.setValueAtTime(0.25, st); g.gain.setValueAtTime(0, st + 0.075);
            s.start(st); s.stop(st + 0.08);
          }
          h.next += 2.6;
        }
      };
    } else if (type === 'buzz') { // corridor tube
      const f = this.filt('bandpass', 360, 4); f.connect(input);
      const s1 = this.osc('sawtooth', 120); s1.connect(f); add(s1); h.base = 0.04;
    }
    this.loops[id] = h;
    this.updateLoop(h, true);
    return h;
  }

  updateLoop(h, instant) {
    const s = this.spatial(h.o.x, h.o.y, h.o.room);
    const t = this.now, k = instant ? 0.01 : 0.12;
    h.g.gain.setTargetAtTime(h.base * h.vol * s.g, t, k);
    if (h.p) h.p.pan.setTargetAtTime(s.p, t, k);
    h.lp.frequency.setTargetAtTime(s.m ? 700 : 20000, t, k);
  }

  setLoop(id, props) { const h = this.loops[id]; if (h) Object.assign(h.o, props); if (h && props.vol !== undefined) h.vol = props.vol; }

  stopLoop(id) {
    const h = this.loops[id];
    if (!h) return;
    delete this.loops[id];
    const t = this.now;
    h.g.gain.setTargetAtTime(0, t, 0.08);
    h.tick = null;
    h.srcs.forEach(s => { try { s.stop(t + 0.4); } catch (e) { /* already stopped */ } });
    setTimeout(() => { try { h.lp.disconnect(); } catch (e) { /* noop */ } }, 800);
  }

  stopAllLoops() { Object.keys(this.loops).forEach(id => this.stopLoop(id)); }

  update() {
    if (!this.ctx) return;
    for (const id in this.loops) {
      const h = this.loops[id];
      if (h.tick) h.tick();
      this.updateLoop(h);
    }
  }
};

// ---------- one-shot sound recipes ----------
APT.AudioManager.prototype.S = {
  step(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const f = { wood: 520, tile: 1500, carpet: 300, concrete: 850 }[o.surf] || 520;
    const n = this.noise(), bp = this.filt('bandpass', f * APT.rand(0.85, 1.15), 1.2), g = this.gain(0);
    n.connect(bp); bp.connect(g); g.connect(out);
    this.env(g.gain, t, 0.004, 0.22, 0.07); this.startStop(n, t, 0.1);
    const th = this.osc('sine', 75), tg = this.gain(0); th.connect(tg); tg.connect(out);
    this.env(tg.gain, t, 0.004, 0.12, 0.06); th.start(t); th.stop(t + 0.1);
  },
  knock3(o) {
    const out = this.out(o); if (!out._audible) return;
    for (let i = 0; i < 3; i++) {
      const t = this.now + 0.05 + i * 0.38;
      const s = this.osc('sine', 130), g = this.gain(0);
      s.frequency.setValueAtTime(130, t); s.frequency.exponentialRampToValueAtTime(55, t + 0.1);
      s.connect(g); g.connect(out); this.env(g.gain, t, 0.003, 0.9, 0.2); s.start(t); s.stop(t + 0.3);
      const n = this.noise(), lp = this.filt('lowpass', 500), ng = this.gain(0);
      n.connect(lp); lp.connect(ng); ng.connect(out); this.env(ng.gain, t, 0.002, 0.5, 0.06); this.startStop(n, t, 0.1);
    }
  },
  creak(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const s = this.osc('sawtooth', 85), bp = this.filt('bandpass', 650, 7), g = this.gain(0);
    s.frequency.setValueAtTime(80, t); s.frequency.linearRampToValueAtTime(110, t + 0.6); s.frequency.linearRampToValueAtTime(70, t + 1.4);
    const trem = this.osc('square', 21), tg = this.gain(0.4); trem.connect(tg); tg.connect(g.gain);
    s.connect(bp); bp.connect(g); g.connect(out);
    this.env(g.gain, t, 0.4, 0.07, 1.0); s.start(t); s.stop(t + 1.6); trem.start(t); trem.stop(t + 1.6);
  },
  pipe(o) {
    const t = this.now, out = this.out(Object.assign({ muffle: true }, o)); if (!out._audible) return;
    const base = APT.rand(180, 260);
    [1, 1.58, 2.64, 3.6].forEach((m, i) => {
      const s = this.osc('sine', base * m), g = this.gain(0); s.connect(g); g.connect(out);
      this.env(g.gain, t + i * 0.01, 0.005, 0.12 / (i + 1), APT.rand(1.5, 3)); s.start(t); s.stop(t + 3.2);
    });
    const th = this.osc('sine', 60), tg = this.gain(0); th.connect(tg); tg.connect(out);
    this.env(tg.gain, t, 0.005, 0.3, 0.25); th.start(t); th.stop(t + 0.4);
  },
  distantSteps(o) {
    const out = this.out(Object.assign({ muffle: true }, o)); if (!out._audible) return;
    const n = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const t = this.now + i * APT.rand(0.5, 0.65);
      const s = this.osc('sine', 62), g = this.gain(0); s.connect(g); g.connect(out);
      this.env(g.gain, t, 0.005, 0.45, 0.14); s.start(t); s.stop(t + 0.25);
    }
  },
  voices(o) {
    const t = this.now, out = this.out(Object.assign({ muffle: true }, o)); if (!out._audible) return;
    const n = this.noise(), f1 = this.filt('bandpass', 600, 6), f2 = this.filt('bandpass', 1500, 8), g = this.gain(0);
    n.connect(f1); n.connect(f2); f1.connect(g); f2.connect(g); g.connect(out);
    let tt = t;
    g.gain.setValueAtTime(0, t);
    while (tt < t + 3.5) {
      const len = APT.rand(0.08, 0.26);
      g.gain.setTargetAtTime(APT.rand(0.6, 1.4), tt, 0.02);
      g.gain.setTargetAtTime(0, tt + len, 0.03);
      f1.frequency.setTargetAtTime(APT.rand(450, 850), tt, 0.05);
      f2.frequency.setTargetAtTime(APT.rand(1100, 2100), tt, 0.05);
      tt += len + APT.rand(0.04, Math.random() < 0.15 ? 0.6 : 0.12);
    }
    this.startStop(n, t, 4);
  },
  breath(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(), bp = this.filt('bandpass', 950, 0.9), g = this.gain(0);
    n.connect(bp); bp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 2; i++) {
      const s = t + i * 3.4;
      g.gain.linearRampToValueAtTime(0.18, s + 0.9); g.gain.linearRampToValueAtTime(0.01, s + 1.4);
      g.gain.linearRampToValueAtTime(0.14, s + 2.0); g.gain.linearRampToValueAtTime(0.0001, s + 3.2);
    }
    this.startStop(n, t, 7);
  },
  whisper(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(), bp = this.filt('bandpass', 3200, 2.5), g = this.gain(0);
    n.connect(bp); bp.connect(g); g.connect(out);
    let tt = t; g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 6; i++) {
      const len = APT.rand(0.06, 0.18);
      g.gain.setTargetAtTime(0.22, tt, 0.02); g.gain.setTargetAtTime(0, tt + len, 0.03);
      bp.frequency.setTargetAtTime(APT.rand(2400, 4200), tt, 0.04);
      tt += len + APT.rand(0.04, 0.14);
    }
    this.startStop(n, t, 2);
  },
  sting(o) {
    const t = this.now, out = this.out(o);
    const lp = this.filt('lowpass', 420); lp.connect(out);
    [55, 58.3, 82.4, 87.3].forEach(f => {
      const s = this.osc('sawtooth', f), g = this.gain(0); s.connect(g); g.connect(lp);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
      s.start(t); s.stop(t + 5.1);
    });
  },
  click(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const s = this.osc('square', 1800), g = this.gain(0); s.connect(g); g.connect(out);
    this.env(g.gain, t, 0.001, 0.12, 0.02); s.start(t); s.stop(t + 0.05);
  },
  door(o) {
    this.S.creak.call(this, Object.assign({}, o, { vol: (o.vol || 1) * 0.8 }));
    const t = this.now + 0.7, out = this.out(o); if (!out._audible) return;
    const s = this.osc('sine', 70), g = this.gain(0); s.connect(g); g.connect(out);
    this.env(g.gain, t, 0.005, 0.6, 0.3); s.start(t); s.stop(t + 0.4);
  },
  coffee(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(), bp = this.filt('bandpass', 420, 5), g = this.gain(0);
    n.connect(bp); bp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0, t);
    for (let tt = t; tt < t + 3; tt += APT.rand(0.05, 0.18)) {
      g.gain.setTargetAtTime(APT.rand(0.2, 0.6), tt, 0.01); g.gain.setTargetAtTime(0.02, tt + 0.04, 0.02);
      bp.frequency.setTargetAtTime(APT.rand(300, 700), tt, 0.02);
    }
    g.gain.setTargetAtTime(0, t + 3, 0.1);
    this.startStop(n, t, 3.4);
  },
  fridge(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(this.brown), lp = this.filt('lowpass', 400), g = this.gain(0);
    n.connect(lp); lp.connect(g); g.connect(out); this.env(g.gain, t, 0.05, 0.5, 0.5); this.startStop(n, t, 0.7);
  },
  flush(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(), bp = this.filt('bandpass', 2000, 1), g = this.gain(0);
    bp.frequency.setValueAtTime(2200, t); bp.frequency.exponentialRampToValueAtTime(250, t + 3);
    n.connect(bp); bp.connect(g); g.connect(out); this.env(g.gain, t, 0.2, 0.3, 2.8); this.startStop(n, t, 3.2);
  },
  tick(o) {
    const t = this.now, out = this.out(o);
    const s = this.osc('square', APT.rand(1100, 1300)), g = this.gain(0); s.connect(g); g.connect(out);
    this.env(g.gain, t, 0.001, 0.025, 0.012); s.start(t); s.stop(t + 0.03);
  },
  heartbeat(o) {
    const out = this.out(o);
    [0, 0.28].forEach((d, i) => {
      const t = this.now + d, s = this.osc('sine', 48), g = this.gain(0); s.connect(g); g.connect(out);
      this.env(g.gain, t, 0.01, i ? 0.4 : 0.6, 0.18); s.start(t); s.stop(t + 0.3);
    });
  },
  pop(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(), hp = this.filt('highpass', 2000), g = this.gain(0);
    n.connect(hp); hp.connect(g); g.connect(out); this.env(g.gain, t, 0.001, 0.4, 0.08); this.startStop(n, t, 0.15);
    this.S.click.call(this, o);
  },
  staticBurst(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const n = this.noise(), hp = this.filt('highpass', 900), g = this.gain(0);
    n.connect(hp); hp.connect(g); g.connect(out); this.env(g.gain, t, 0.01, 0.25, 0.5); this.startStop(n, t, 0.6);
  },
  swell(o) {
    const t = this.now, out = this.out(o);
    const n = this.noise(this.brown), lp = this.filt('lowpass', 70), g = this.gain(0);
    lp.frequency.setValueAtTime(70, t); lp.frequency.exponentialRampToValueAtTime(520, t + 1.6);
    n.connect(lp); lp.connect(g); g.connect(out);
    const s = this.osc('sine', 36), sg = this.gain(0); s.frequency.setValueAtTime(36, t); s.frequency.exponentialRampToValueAtTime(72, t + 1.6);
    s.connect(sg); sg.connect(out);
    [g, sg].forEach((x, i) => { x.gain.setValueAtTime(0.0001, t); x.gain.linearRampToValueAtTime(i ? 0.5 : 0.7, t + 1.55); x.gain.linearRampToValueAtTime(0.0001, t + 1.6); });
    this.startStop(n, t, 1.7); s.start(t); s.stop(t + 1.7);
  },
  thud(o) {
    const t = this.now, out = this.out(o); if (!out._audible) return;
    const s = this.osc('sine', 50), g = this.gain(0); s.connect(g); g.connect(out);
    this.env(g.gain, t, 0.005, 0.9, 0.5); s.start(t); s.stop(t + 0.6);
  }
};

APT.audio = new APT.AudioManager();
