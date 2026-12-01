// Shared gameplay scene: map, objects, collision, player, camera, lighting, interaction, transitions.
APT.BaseScene = class extends Phaser.Scene {
  initBase(layout) {
    const ws = APT.world;
    this.ws = ws; this.stage = ws.stage; this.layout = layout; this.grid = layout.grid;
    this.transitioning = false;
    this.followUntil = 0;
    const key = 'map_' + this.scene.key;
    APT.Art.drawMap(this, key, layout, this.stage);
    this.add.image(0, 0, key).setOrigin(0).setDepth(0);
    this.objects = layout.objects.map(d => new APT.Interactable(this, d));
    this.byId = {}; this.objects.forEach(o => { this.byId[o.id] = o; });
    this.rebuildSolids();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SHIFT');
    this.events.once('shutdown', () => { APT.audio.stopAllLoops(); });
  }

  rebuildSolids() { this.solids = this.objects.filter(o => o.solid).map(o => o.solid); }
  refreshObjects() { this.objects.forEach(o => o.sync()); this.rebuildSolids(); }

  isWall(tx, ty) { return !(this.grid[ty] && this.grid[ty][tx]); }
  collides(x0, y0, x1, y1) {
    const T = APT.T;
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y1 - 0.01) / T); ty++)
      for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.01) / T); tx++)
        if (this.isWall(tx, ty)) return true;
    for (const s of this.solids) if (x0 < s.x1 && x1 > s.x0 && y0 < s.y1 && y1 > s.y0) return true;
    return false;
  }
  roomAt(x, y) { const r = this.grid[Math.floor(y / APT.T)]; return (r && r[Math.floor(x / APT.T)]) || null; }
  roomCenter(id) { const r = this.layout.rooms[id]; if (!r) return { x: 0, y: 0 }; return { x: (r.x + r.w / 2) * APT.T, y: (r.y + r.h / 2) * APT.T, room: id }; }

  setupPlayer(x, y) {
    this.player = new APT.Player(this, x, y);
    const cam = this.cameras.main, T = APT.T;
    cam.setZoom(APT.ZOOM);
    const vw = APT.GW / APT.ZOOM, vh = APT.GH / APT.ZOOM;
    const mw = this.layout.w * T, mh = this.layout.h * T;
    const bw = Math.max(mw, vw), bh = Math.max(mh, vh);
    cam.setBounds((mw - bw) / 2, (mh - bh) / 2, bw, bh);
    cam.setRoundPixels(true);
    cam.startFollow(this.player.sprite, true, 0.14, 0.14, 0, 8);
    cam.centerOn(x, y - 8);
    this.room = this.roomAt(x, y - 3) || Object.keys(this.layout.rooms)[0];
    this.lastRoom = null; this.roomTime = 0;
  }

  // ---------- lighting ----------
  setupLighting(darkAlpha, maxI) {
    const vw = Math.ceil(APT.GW / APT.ZOOM) + 40, vh = Math.ceil(APT.GH / APT.ZOOM) + 40;
    this.dark = this.add.renderTexture(0, 0, vw, vh).setOrigin(0).setDepth(9000);
    this.brushG = this.make.image({ x: 0, y: 0, key: 'glow', add: false });
    this.brushR = this.make.image({ x: 0, y: 0, key: 'softrect', add: false });
    this.darkAlpha = APT.clamp(darkAlpha - (APT.settings.brightness || 0) * 0.06, 0.3, 0.99);
    this.maxI = maxI;
    this.lightState = {};
    this.tints = {};
    const st = this.stage;
    for (const id in this.layout.rooms) {
      const r = this.layout.rooms[id];
      if (r.light === 'none' || r.light === 'tube') continue;
      let col = { warm: 0xff9a40, fluor: 0xc8ffe0, bulb: 0xffc070 }[r.light];
      if (st === 3) col = 0x90ff90; if (st === 4) col = 0xff3020; if (st === 5) col = 0xd0e0ff;
      this.tints[id] = this.add.rectangle(r.x * APT.T, r.y * APT.T, r.w * APT.T, r.h * APT.T, col, 1).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(8999).setAlpha(0);
    }
    this.setupFX();
    this.setupDust();
  }

  setupFX() {
    const cam = this.cameras.main, st = this.stage;
    this.fx = {};
    this.hfx = null; this.warpAmt = 0; this.extraAberr = 0;
    if (!cam.postFX || this.game.renderer.type !== Phaser.WEBGL) return;
    cam.postFX.clear();
    if (APT.hasHorrorFX) {
      try {
        cam.removePostPipeline('HorrorFX');
        cam.setPostPipeline('HorrorFX');
        const pl = cam.getPostPipeline('HorrorFX');
        this.hfx = Array.isArray(pl) ? pl[0] : pl;
      } catch (e) { this.hfx = null; }
    }
    this.fx.cm = cam.postFX.addColorMatrix();
    this.fx.cm.saturate([0, -0.12, -0.32, -0.55, -0.72, -0.85][st]);
    if (APT.settings.distortion) this.fx.barrel = cam.postFX.addBarrel(1);
    cam.postFX.addVignette(0.5, 0.5, [0, 0.95, 0.88, 0.78, 0.66, 0.9][st], [0, 0.3, 0.42, 0.55, 0.72, 0.35][st]);
  }

  // hallucination: brief lens warp + shake
  pulse(strength) {
    this.glitch(0.5 * strength);
    if (!APT.settings.distortion) return;
    const cam = this.cameras.main;
    cam.shake(380, 0.0016 * strength);
    if (this.fx && this.fx.barrel) {
      this.tweens.killTweensOf(this.fx.barrel);
      this.fx.barrel.amount = 1;
      this.tweens.add({ targets: this.fx.barrel, amount: 1 + 0.14 * strength, duration: 450, yoyo: true, ease: 'Sine.easeInOut' });
    }
  }

  // screen tearing / colour split burst (decays in updateFX)
  glitch(a) { this.warpAmt = Math.max(this.warpAmt || 0, a); }

  updateFX(dt) {
    this.warpAmt = Math.max(0, (this.warpAmt || 0) - dt * 1.3);
    if (!this.hfx) return;
    const on = APT.settings.distortion;
    this.hfx.aberr = on ? [0, 0, 0.0012, 0.0024, 0.0042, 0.0008][this.stage] + (this.extraAberr || 0) : 0;
    this.hfx.warp = on ? Math.min(1.5, this.warpAmt) : 0;
  }

  // drifting dust, only visible where there is light (drawn under the darkness layer)
  setupDust() {
    this.dust = [];
    for (let i = 0; i < 28; i++) {
      this.dust.push({ s: this.add.image(0, 0, 'px').setTint(0xd8d0c0).setDepth(8990).setAlpha(APT.rand(0.15, 0.45)),
        x: APT.rand(0, 340), y: APT.rand(0, 200), vx: APT.rand(-3, 3), vy: APT.rand(-2, 4), ph: APT.rand(0, 6) });
    }
  }
  updateDust(dt, t) {
    if (!this.dust) return;
    const wv = this.cameras.main.worldView;
    for (const d of this.dust) {
      d.x = (d.x + (d.vx + Math.sin(t / 1300 + d.ph) * 2) * dt + 340) % 340;
      d.y = (d.y + d.vy * dt + 200) % 200;
      d.s.setPosition(wv.x - 10 + d.x, wv.y - 10 + d.y);
    }
  }

  flicker(id, ms) {
    const L = this.lightState[id] || (this.lightState[id] = { until: 0 });
    L.until = this.time.now + ms;
    if (this.layout.rooms[id]) APT.audio.play('click', Object.assign({ vol: 0.3 }, this.roomCenter(id)));
  }

  lightIntensity(id, t) {
    const r = this.layout.rooms[id];
    const L = this.lightState[id] || (this.lightState[id] = { until: 0 });
    const on = !!this.ws.lights[id] && r.light !== 'none';
    let I = on ? this.maxI : 0;
    if (L.until > t) I = Math.random() < 0.45 ? (on ? I * 0.08 : this.maxI * 0.7) : I;
    else if (on && r.light === 'fluor' && this.stage >= 2 && Math.random() < 0.0015 * this.stage) L.until = t + APT.rand(60, 260);
    if (on && this.stage === 4) I *= 0.75 + Math.random() * 0.25;
    return I;
  }

  extraLights() { return []; }

  updateLighting(t) {
    const cam = this.cameras.main, wv = cam.worldView, T = APT.T;
    const ox = wv.x - 20, oy = wv.y - 20;
    const d = this.dark;
    d.setPosition(ox, oy);
    d.clear();
    d.fill(0x000000, APT.clamp(this.darkAlpha + (this.stage === 4 ? Math.sin(t / 900) * 0.025 : 0), 0, 1));
    for (const id in this.layout.rooms) {
      const r = this.layout.rooms[id];
      if (r.light === 'tube') continue;
      const I = this.lightIntensity(id, t);
      if (this.tints[id]) this.tints[id].setAlpha(I * 0.055);
      if (I < 0.02) continue;
      const rects = [r].concat(r.extra || []);
      for (const q of rects) {
        this.brushR.setScale((q.w * T + 20) / 64, (q.h * T + 20) / 64).setAlpha(Math.min(1, I * 0.94));
        d.erase(this.brushR, (q.x + q.w / 2) * T - ox, (q.y + q.h / 2) * T - oy);
      }
    }
    for (const l of this.extraLights(t)) {
      this.brushG.setScale(l.r * 2 / 128).setAlpha(l.a);
      d.erase(this.brushG, l.x - ox, l.y - oy);
    }
    const p = this.player;
    let pr = this.stage === 4 ? 46 : 58;
    if (this.stage >= 3) pr *= 0.93 + Math.random() * 0.07;
    this.brushG.setScale(pr * 2 / 128).setAlpha(this.stage >= 3 && Math.random() < 0.01 ? 0.45 : 0.8);
    d.erase(this.brushG, p.x - ox, p.y - 8 - oy);
  }

  // ---------- interaction ----------
  findTarget() {
    const p = this.player, f = p.facing;
    const qx = p.x + f[0] * 10, qy = p.y - 3 + f[1] * 10;
    let best = null, bd = Infinity;
    for (const o of this.objects) {
      if (!o.interactive) continue;
      const dd = Math.min(o.reach(qx, qy), o.reach(p.x, p.y - 3) + 4);
      if (dd < bd) { bd = dd; best = o; }
    }
    return bd <= 12 ? best : null;
  }

  onStep() {
    const r = this.layout.rooms[this.room];
    APT.audio.play('step', { vol: 0.32, surf: r ? r.surf : 'wood' });
    if (this.followUntil > this.time.now / 1000) {
      const p = this.player, f = p.facing;
      this.time.delayedCall(230, () => APT.audio.play('step', { x: p.x - f[0] * 40, y: p.y - f[1] * 40, vol: 0.5, surf: r ? r.surf : 'wood' }));
    }
  }

  // ---------- flow ----------
  startScene(entry, wakeCard) {
    const ui = APT.ui;
    ui.gameScene = this; ui.gameActive = true; ui.lock = false;
    ui.setGrain(this.stage);
    APT.audio.setStage(this.stage);
    if (wakeCard) { ui.fader.setAlpha(1); ui.titleCard(wakeCard.title, wakeCard.sub, () => { ui.fadeIn(1600); if (wakeCard.thought) this.time.delayedCall(1200, () => ui.thought(wakeCard.thought, 3500)); }); }
    else ui.fadeIn(700);
  }

  goto(key, data) {
    if (this.transitioning) return;
    this.transitioning = true;
    APT.ui.lock = true;
    APT.ui.fadeOut(650, () => { APT.audio.stopAllLoops(); APT.ui.lock = false; this.scene.start(key, data); });
  }

  ending(type) {
    if (this.transitioning) return;
    this.transitioning = true;
    APT.ui.lock = true;
    APT.audio.play('sting', { vol: 0.8 });
    APT.ui.fadeOut(2600, () => {
      APT.audio.stopAllLoops();
      APT.ui.lock = false;
      this.scene.stop('UIScene');
      this.scene.start('EndingScene', { type });
    });
  }

  baseUpdate(t, dms) {
    const dt = Math.min(0.05, dms / 1000);
    const ui = APT.ui;
    const busy = !APT.uiReady() || ui.isBusy() || this.transitioning;
    const k = this.keys;
    const eP = Phaser.Input.Keyboard.JustDown(k.E);
    const input = busy ? null : {
      left: k.A.isDown || k.LEFT.isDown, right: k.D.isDown || k.RIGHT.isDown,
      up: k.W.isDown || k.UP.isDown, down: k.S.isDown || k.DOWN.isDown, run: k.SHIFT.isDown
    };
    this.player.update(dt, input);
    const r = this.roomAt(this.player.x, this.player.y - 3);
    if (r && r !== this.room) { const from = this.room; this.lastRoom = from; this.room = r; this.roomTime = 0; this.onRoomChange(from, r); }
    this.roomTime += dt;
    if (!busy) {
      const target = this.findTarget();
      ui.setPrompt(target ? target.label : null);
      if (eP && target && this.game.loop.time - ui.lastClose > 200) APT.Dialogue.interact(this, target);
      this.ws.playTime += dt;
    }
    this.updateLighting(t);
    this.updateFX(dt);
    this.updateDust(dt, t);
    APT.audio.setListener(this.player.x, this.player.y, this.room);
    APT.audio.update();
    return { dt, busy };
  }

  onRoomChange() { }
};
