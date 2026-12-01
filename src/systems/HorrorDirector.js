const st3 = s => s >= 3;
// Hidden psychological tension system: drives event timing, ambient sound and atmosphere.
APT.HorrorDirector = class {
  constructor(scene) {
    this.scene = scene;
    this.t = 0;
    this.tension = 0;
    this.boost = 0;
    this.lastEvent = -999;
    this.cd = {};
    this.evT = 3;
    this.ambT = APT.rand(4, 9);
  }

  get stage() { return APT.world.stage; }

  ctx() {
    const s = this.scene, p = s.player, f = p.facing;
    return {
      director: this, scene: s, ws: APT.world, stage: this.stage, layout: s.layout, room: s.room, t: this.t,
      px: p.x, py: p.y, fx: f[0], fy: f[1],
      distTo: pt => APT.dist(p.x, p.y, pt.x, pt.y),
      sfx: (n, o) => APT.audio.play(n, o || {}),
      thought: (txt, ms) => APT.ui.thought(txt, ms)
    };
  }

  eligible(e, ctx) {
    const ws = APT.world, st = this.stage;
    if (st < e.stages[0] || st > e.stages[1]) return false;
    if (e.once === 'game' && ws.seen['ev_' + e.id]) return false;
    if (e.once === 'day' && ws.today['ev_' + e.id]) return false;
    if ((this.cd[e.id] || -999) > this.t) return false;
    if (e.cond && !e.cond(ctx)) return false;
    return true;
  }

  fire(e, ctx) {
    const ws = APT.world;
    if (e.once === 'game') ws.seen['ev_' + e.id] = true;
    if (e.once === 'day') ws.today['ev_' + e.id] = true;
    this.cd[e.id] = this.t + (e.cd || e.cooldown || 0);
    if (e.id !== 'flicker') { this.lastEvent = this.t; this.boost = Math.max(0, this.boost - 15); }
    const go = () => { try { e.run(ctx); } catch (err) { console.warn('event', e.id, err); } };
    // anticipation: a low swell, then silence, then the event
    if (e.trigger === 'tick' && st3(this.stage) && !['flicker', 'silence', 'peripheral', 'knocks'].includes(e.id) && Math.random() < 0.4) {
      APT.audio.play('swell', { vol: 0.8 });
      this.scene.time.delayedCall(1650, () => { if (!this.scene.transitioning) go(); });
    } else go();
  }

  // minimum seconds between major events, per stage
  get gap() { return [999, 120, 32, 22, 13, 40][this.stage]; }

  update(dt) {
    this.t += dt;
    const ws = APT.world, s = this.scene;
    const dark = ws.lights[s.room] ? 0 : 12;
    const base = [0, 0, 22, 45, 70, 25][this.stage];
    this.tension = APT.clamp(base + Math.min(25, this.t / 8) + dark + this.boost, 0, 100);
    this.boost = Math.max(0, this.boost - dt * 0.5);

    this.ambT -= dt * (0.6 + this.tension / 120);
    if (this.ambT <= 0) { this.ambT = APT.rand(7, 18); if (!APT.audio.silent) this.ambient(); }

    this.evT -= dt;
    if (this.evT <= 0) {
      this.evT = 1;
      const ctx = this.ctx();
      const major = this.t - this.lastEvent >= this.gap;
      const p = 0.03 + (this.tension / 100) * 0.1;
      if (Math.random() < p) {
        const pool = APT.EVENTS.filter(e => e.trigger === 'tick' && (major || e.id === 'flicker') && this.eligible(e, ctx));
        const pick = this.weighted(pool);
        if (pick) this.fire(pick, ctx);
      }
    }
  }

  weighted(pool) {
    const tot = pool.reduce((a, e) => a + (e.w || 1), 0);
    let r = Math.random() * tot;
    for (const e of pool) { r -= (e.w || 1); if (r <= 0) return e; }
    return null;
  }

  onRoomChange(from, to) {
    const ctx = this.ctx();
    for (const e of APT.EVENTS) {
      if (e.trigger === 'leave' && e.room === from && this.eligible(e, ctx) && Math.random() < e.p) this.fire(e, ctx);
    }
    if (this.t - this.lastEvent < 8) return;
    for (const e of APT.EVENTS) {
      if (e.trigger === 'enter' && (e.room === to || (e.room === '*' && to !== 'hall')) && this.eligible(e, ctx) && Math.random() < e.p) { this.fire(e, ctx); break; }
    }
  }

  ambient() {
    const st = this.stage, s = this.scene, p = s.player;
    const pool = APT.AMBIENT.filter(a => st >= a.stages[0] && st <= a.stages[1]);
    const a = this.weighted(pool);
    if (!a) return;
    let o = { vol: a.vol || 0.8 };
    if (a.at === 'room') { const r = APT.pick(Object.keys(s.layout.rooms)); Object.assign(o, s.roomCenter(r), { room: r }); }
    else if (a.at === 'wall') Object.assign(o, { x: p.x + APT.rand(-120, 120), y: p.y + APT.rand(-80, 80), muffle: true });
    else if (a.at === 'above') Object.assign(o, { x: p.x + APT.rand(-60, 60), y: p.y - 40, muffle: true });
    else if (a.at === 'neighbor') Object.assign(o, { x: 24, y: s.layout.frontDoor ? s.layout.frontDoor.y : p.y, muffle: true });
    else if (a.at === 'near') Object.assign(o, { x: p.x - p.facing[0] * 20, y: p.y - p.facing[1] * 20 });
    APT.audio.play(a.n, o);
  }
};
