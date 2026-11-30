// The building corridor outside 4B. It grows with every knock, and becomes the nightmare's spine.
APT.NightmareScene = class extends APT.BaseScene {
  constructor() { super('NightmareScene'); }

  create(data) {
    const ws = APT.world, entry = (data && data.entry) || 'door', st = ws.stage;
    const layout = APT.buildCorridor(st, ws);
    this.initBase(layout);
    let sp = layout.spawn;
    if (entry === 'load' && ws.pos && ws.scene === 'NightmareScene') sp = ws.pos;
    this.setupPlayer(sp.x, sp.y);
    this.setupLighting([0, 0.72, 0.76, 0.86, 0.96, 0.72][st], 1);
    this.tubes = layout.lights.map(l => Object.assign({ until: 0 }, l));
    this.tubeSprites = this.objects.filter(o => o.def.tube !== undefined);
    this.ambT = APT.rand(5, 10);
    this.stillT = 0;
    this.fig = null; this.figGone = true; this.figT0 = 0;
    if (st >= 3) this.followUntil = Infinity;
    APT.audio.loop('buzz', 'buzz', { x: sp.x, y: sp.y - 30, room: 'corr' });

    if (st === 4 || st === 3) {
      this.fig = this.add.sprite(sp.x + (st === 4 ? 220 : 520), 4 * 16 + 14, 'figure').setOrigin(0.5, 1).setDepth(9500).setAlpha(0.5);
      this.figGone = false;
    }
    this.startScene(entry, null);
    this.time.delayedCall(800, () => {
      if (ws.knocksUnseen > 0) { APT.ui.thought('Nobody\'s there.' + (st <= 3 ? ' The hallway is longer than it was.' : ''), 3200); ws.knocksUnseen = 0; }
      else if (st === 1 && !ws.seen.corr1) { ws.seen.corr1 = true; APT.ui.thought('The building hallway. Quiet. Everyone\'s asleep.', 3000); }
      else if (st === 4 && !ws.seen.corr4) { ws.seen.corr4 = true; APT.ui.thought('It goes on much further than it should. At the very end: a red light.', 3500); }
    });
  }

  extraLights(t) {
    const out = [], p = this.player, st = this.stage;
    this.tubes.forEach((l, i) => {
      if (l.dead) return;
      if (st === 4 && p.x > l.x + 48 && l.x > this.layout.spawn.x + 40) {
        l.dead = true; APT.audio.play('pop', { x: l.x, y: l.y - 30, vol: 0.6 });
        const s = this.tubeSprites.find(o => o.def.tube === i); if (s) s.sprite.setTexture('tube_dead');
        return;
      }
      let I = 1;
      const fp = [0, 0.002, 0.004, 0.01, 0.03, 0.002][st];
      if (l.until > t) I = Math.random() < 0.5 ? 0.1 : 1;
      else if (Math.random() < fp) l.until = t + APT.rand(80, 500);
      if (st === 4 && l.x > p.x + 60) I *= 0.5;
      out.push({ x: l.x, y: l.y, r: 72, a: 0.85 * I });
    });
    if (st === 4) out.push({ x: this.layout.exitX + 8, y: 2 * 16 + 4, r: 40, a: 0.5 });
    return out;
  }

  toApartment(warp) { this.goto('ApartmentScene', { entry: warp ? 'warp' : 'door' }); }

  update(t, dms) {
    const { dt, busy } = this.baseUpdate(t, dms);
    const p = this.player, st = this.stage;

    // nearest live tube hums
    let best = null, bd = Infinity;
    this.tubes.forEach(l => { if (!l.dead) { const d = Math.abs(l.x - p.x); if (d < bd) { bd = d; best = l; } } });
    if (best) APT.audio.setLoop('buzz', { x: best.x, y: best.y - 30, vol: 1 }); else APT.audio.setLoop('buzz', { vol: 0 });

    // the figure at the end of the hall keeps its distance... unless you stand still
    if (this.fig && !this.figGone) {
      if (st === 4) {
        const target = p.x + 150;
        this.stillT = p.moving ? 0 : this.stillT + dt;
        if (this.fig.x < target && p.moving) this.fig.x = target;
        else if (this.stillT > 3 && this.fig.x - p.x > 80) this.fig.x -= dt * 8;
        if (this.fig.x > this.layout.exitX - 30) this.hideFig();
      } else if (p.x > this.fig.x - 200 || t > 9000 + (this.figT0 || (this.figT0 = t))) this.hideFig();
    }

    if (!busy) {
      this.ambT -= dt;
      if (this.ambT <= 0) {
        this.ambT = APT.rand(8, 18) / (st >= 3 ? 1.5 : 1);
        const n = APT.pick(st >= 3 ? ['knock3', 'voices', 'pipe', 'breath'] : ['voices', 'pipe', 'distantSteps']);
        APT.audio.play(n, { x: p.x + APT.rand(-100, 100), y: 2 * 16, muffle: n !== 'breath', vol: 0.7 });
      }
    }
  }

  hideFig() {
    this.figGone = true;
    this.tweens.add({ targets: this.fig, alpha: 0, duration: 300, onComplete: () => this.fig.destroy() });
    const near = this.tubes.find(l => Math.abs(l.x - this.fig.x) < 60);
    if (near) near.until = this.time.now + 600;
  }
};
