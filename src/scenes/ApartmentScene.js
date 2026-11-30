// The apartment: mirror, TV feeds, figures, phone, warps, and the horror director.
APT.ApartmentScene = class extends APT.BaseScene {
  constructor() { super('ApartmentScene'); }

  create(data) {
    const ws = APT.world, entry = (data && data.entry) || 'load';
    const layout = APT.buildLayout(ws.stage, ws);
    this.initBase(layout);
    this.addGrime();

    let sp = layout.spawnBed;
    if (entry === 'door') sp = layout.spawnDoor;
    else if (entry === 'warp') sp = layout.rooms[APT.pick(['living', 'kitchen', 'bath', 'bed'])].entry;
    else if (entry === 'load' && ws.pos && ws.scene === 'ApartmentScene') sp = ws.pos;
    if (this.collidesAt(sp)) sp = layout.spawnBed;
    this.setupPlayer(sp.x, sp.y);
    if (entry === 'wake') this.player.dir = 0;

    this.setupLighting([0, 0.8, 0.84, 0.9, 0.95, 0.78][ws.stage], [0, 1, 0.95, 0.85, 0.55, 0.92][ws.stage]);
    this.director = new APT.HorrorDirector(this);

    // mirror reflection (masked by cropping to the glass)
    this.refl = this.add.sprite(0, 0, 'player', 0).setOrigin(0, 0).setDepth(2).setVisible(false);
    this.reflBuf = [];

    this.phoneRinging = false; this.figure = null; this.tvCam = null; this.tvGhost = null; this.tvCM = null; this.nearPhoto = false; this.tvFrame = 0; this.maraCd = 0;
    this.syncLoops();

    let card = null;
    if (entry === 'wake') {
      APT.Save.save(ws);
      const s = ws.stage;
      card = {
        title: s === 5 ? 'DAY 10,227' : 'DAY ' + ws.day,
        sub: s === 4 ? 'November 30  November 30  November 30' : 'November 30',
        thought: [null,
          ws.loop > 0 ? 'Morning. Déjà vu, sharp enough to taste.' : 'Morning. Coffee. News. Phone. Then back to bed. Same as always.',
          'You slept badly. You dreamed someone was knocking.',
          'The hallway... was it always this long?',
          'You don\'t think you woke up.',
          'It\'s quiet. The air smells like someone else\'s soap.'][s]
      };
    }
    this.startScene(entry, card);
    if (entry === 'warp' && ws.stage >= 3) this.time.delayedCall(900, () => APT.ui.thought('This isn\'t the hallway.', 2500));
  }

  collidesAt(p) { return this.collides(p.x - 5, p.y - 6, p.x + 5, p.y); }

  addGrime() {
    const st = this.stage, n = [0, 0, 8, 16, 28, 3][st];
    const rnd = APT.rng(99 + st), L = this.layout;
    for (let i = 0; i < n; i++) {
      const x = Math.floor(rnd() * L.w), y = Math.floor(rnd() * L.h);
      if (!L.grid[y][x]) continue;
      const k = st === 4 && rnd() < 0.4 ? 'crack' : 'stain' + Math.floor(rnd() * 3);
      this.add.image(x * 16, y * 16, k).setOrigin(0).setDepth(0.5).setAlpha(0.6 + rnd() * 0.4);
    }
  }

  // ---------- sound loops tied to world state ----------
  syncLoops() {
    const A = APT.audio, L = this.layout, ws = this.ws;
    const f = this.byId.fridge; if (f) A.loop('fridge', 'fridge', { x: f.x + 8, y: f.y + 28, room: 'kitchen' });
    ['kitchen', 'bath'].forEach(id => { const c = this.roomCenter(id); A.loop('hum_' + id, 'hum', { x: c.x, y: c.y, room: id }); });
    if (ws.tvOn && this.stage < 5) A.loop('tv', 'static', Object.assign({ bus: 'sfx' }, L.tvPos, { room: 'living' })); else A.stopLoop('tv');
    this.syncRadio();
  }
  syncRadio() {
    const r = this.byId.radio;
    if (this.ws.radioOn && r) APT.audio.loop('radio', 'radio', { x: r.x + 8, y: r.y + 20, room: 'living', bus: 'sfx' });
    else APT.audio.stopLoop('radio');
  }
  refreshObjects() { super.refreshObjects(); this.syncLoops(); }

  extraLights(t) {
    const out = [];
    if (this.ws.tvOn) out.push({ x: this.layout.tvPos.x, y: this.layout.tvPos.y + 6, r: 52, a: 0.35 + Math.random() * 0.25 });
    if (this.ws.radioOn) { const r = this.byId.radio; out.push({ x: r.x + 8, y: r.y + 6, r: 16, a: 0.4 }); }
    if (this.phoneRinging) { const n = this.byId.nightstand; out.push({ x: n.x + 7, y: n.y + 2, r: 18, a: (Math.floor(t / 300) % 2) ? 0.6 : 0.2 }); }
    return out;
  }

  // ---------- events used by dialogue / director ----------
  tvLive(mode) {
    const vw = 400, vh = 236, vx = (APT.GW - vw) / 2, vy = 70;
    const cam = this.cameras.add(vx, vy, vw, vh);
    cam.setZoom(2);
    cam.ignore([this.dark, ...Object.values(this.tints)]);
    let target = this.roomCenter('bed');
    if (mode === 'behind') {
      const p = this.player;
      target = { x: p.x, y: p.y - 4 };
      this.tvGhost = this.add.sprite(p.x + 4, p.y + 14, 'figure').setOrigin(0.5, 1).setDepth(p.y + 14);
      this.cameras.main.ignore(this.tvGhost);
    }
    cam.centerOn(target.x, target.y);
    if (cam.postFX && this.game.renderer.type === Phaser.WEBGL) {
      this.tvCM = cam.postFX.addColorMatrix();
      this.tvCM.grayscale(1); this.tvCM.brightness(mode === 'behind' ? 0.8 : 0.35, true);
      if (APT.settings.distortion) cam.postFX.addBarrel(1.12);
    }
    this.tvCam = cam;
    APT.ui.hud.showTV(vx, vy, vw, vh);
    APT.audio.loop('tvlive', 'static', { vol: 0.5, bus: 'sfx' });
  }
  tvBrighten() { if (this.tvCM) { this.tvCM.reset(); this.tvCM.grayscale(1); this.tvCM.brightness(0.95, true); } APT.audio.play('click', { vol: 0.5 }); }
  tvLiveEnd() {
    if (this.tvCam) { this.cameras.remove(this.tvCam); this.tvCam = null; this.tvCM = null; }
    if (this.tvGhost) { this.tvGhost.destroy(); this.tvGhost = null; }
    APT.ui.hud.hideTV();
    APT.audio.stopLoop('tvlive');
  }

  bedroomFigure() {
    const ws = this.ws;
    if (!ws.lights.bed) { ws.lights.bed = true; this.refreshObjects(); APT.audio.play('click', Object.assign({}, this.roomCenter('bed'))); }
    const p = this.layout.figureCorner;
    const spr = this.add.sprite(p.x, p.y, 'figure').setOrigin(0.5, 1).setDepth(p.y);
    this.flicker('bed', 1700);
    APT.audio.play('sting', { vol: 0.6 });
    this.figure = { spr, until: this.time.now + 1900 };
  }
  vanishFigure() {
    if (!this.figure) return;
    this.figure.spr.destroy(); this.figure = null;
    this.flicker('bed', 350);
    APT.audio.play('thud', { vol: 0.4 });
    if (this.ws.stage === 2) this.time.delayedCall(600, () => APT.ui.thought('There was someone in the corner. There was. Wasn\'t there?', 3200));
  }

  startRing() {
    const n = this.byId.nightstand;
    this.phoneRinging = true; this.ringUntil = this.time.now + 15000;
    APT.audio.loop('ring', 'ring', { x: n.x + 7, y: n.y + 10, room: 'bed', bus: 'sfx', vol: 1 });
  }
  stopRing(answered) {
    this.phoneRinging = false;
    APT.audio.stopLoop('ring');
    if (!answered) { this.ws.flags.missedCall = true; APT.ui.thought('The ringing stops.', 2000); }
  }

  shadowPass() {
    const h = this.layout.rooms.hall, p = this.player;
    const minX = (h.x + 1) * 16, maxX = (h.x + h.w - 1) * 16;
    let x = p.x + (Math.random() < 0.5 ? -1 : 1) * 130;
    if (x < minX || x > maxX) x = p.x + (x < minX ? 130 : -130);
    x = APT.clamp(x, minX, maxX);
    const spr = this.add.sprite(x, 11 * 16, 'figure').setOrigin(0.5, 1).setDepth(9500).setAlpha(0.55);
    APT.audio.play('distantSteps', { x, y: 12 * 16, room: 'hall', vol: 0.7 });
    this.tweens.add({ targets: spr, y: 14 * 16, duration: 750, onComplete: () => spr.destroy() });
  }

  moveFurniture() {
    const wv = this.cameras.main.worldView;
    const c = this.objects.filter(o => o.def.movable && o.visible && !Phaser.Geom.Rectangle.Overlaps(wv, o.sprite.getBounds()));
    if (!c.length) return;
    const o = APT.pick(c), cur = this.ws.moved[o.id] || 0;
    let n = Math.floor(Math.random() * o.def.movable.length);
    if (n === cur) n = (n + 1) % o.def.movable.length;
    this.ws.moved[o.id] = n;
    o.sync();
    APT.audio.play('creak', { x: o.x + 8, y: o.y + 16, room: this.roomAt(o.x + 8, o.y + 20) || 'living', vol: 0.5 });
  }

  warp() {
    const ids = ['living', 'kitchen', 'bath', 'bed', 'closet'].filter(i => i !== this.room && (i !== 'closet' || this.ws.closetOpen));
    const id = APT.pick(ids), e = this.layout.rooms[id].entry;
    this.player.teleport(e.x, e.y);
    this.cameras.main.centerOn(e.x, e.y - 8);
    this.room = id; this.roomTime = 0;
    APT.ui.fader.setAlpha(0.9); APT.ui.fadeIn(450);
    APT.audio.play('thud', { vol: 0.5 });
    if (!this.ws.today.warpMsg) { this.ws.today.warpMsg = true; this.time.delayedCall(500, () => APT.ui.thought('This isn\'t the room you walked into.', 2600)); }
  }

  toCorridor() { this.goto('NightmareScene', { entry: 'door' }); }

  sleep() {
    if (this.transitioning) return;
    this.transitioning = true;
    APT.ui.lock = true;
    APT.audio.play('breath', { vol: 0.4 });
    APT.ui.fadeOut(2400, () => {
      APT.audio.stopAllLoops();
      this.ws.nextDay();
      APT.Save.save(this.ws);
      APT.ui.lock = false;
      this.time.delayedCall(800, () => this.scene.restart({ entry: 'wake' }));
    });
  }

  onRoomChange(from, to) {
    if (this.figure && to !== 'bed') this.vanishFigure();
    this.director.onRoomChange(from, to);
  }

  updateMirror() {
    const m = this.layout.mirror, p = this.player, now = this.time.now, st = this.stage;
    this.reflBuf.push({ t: now, x: p.x, dir: p.dir, f: p.f });
    while (this.reflBuf.length > 2 && this.reflBuf[1].t < now - 1600) this.reflBuf.shift();
    const near = this.room === 'bath' && p.y < m.y + 70 && Math.abs(p.x - (m.x + 14)) < 40;
    if (!near || st === 5) { this.refl.setVisible(false); return; }
    let rec = this.reflBuf[this.reflBuf.length - 1];
    if (st >= 2) { for (let i = this.reflBuf.length - 1; i >= 0; i--) { if (this.reflBuf[i].t <= now - 1000) { rec = this.reflBuf[i]; break; } rec = this.reflBuf[i]; } }
    let dir = rec.dir === 3 ? 0 : rec.dir === 0 ? 3 : rec.dir, x = rec.x, f = rec.f;
    if (st === 3) dir = rec.dir;
    if (st === 4) { dir = 0; x = m.x + 14; f = 0; }
    this.refl.setFrame(dir * 4 + f);
    this.refl.setPosition(Math.round(APT.clamp(x - 8, m.x, m.x + m.w - 16)), m.y + 1);
    this.refl.setCrop(0, 0, 16, 11);
    this.refl.setAlpha(0.8).setVisible(true);
  }

  update(t, dms) {
    const { dt, busy } = this.baseUpdate(t, dms);
    if (!busy) this.director.update(dt);
    this.updateMirror();
    const ws = this.ws;

    // animated TV static
    if (ws.tvOn && this.stage < 5 && this.byId.tv) { this.tvFrame += dt; if (this.tvFrame > 0.08) { this.tvFrame = 0; this.byId.tv.sprite.setTexture(this.byId.tv.sprite.texture.key === 'tv_on' ? 'tv_on2' : 'tv_on'); } }

    // hums follow light state
    ['kitchen', 'bath'].forEach(id => APT.audio.setLoop('hum_' + id, { vol: ws.lights[id] ? 1 : 0 }));

    if (this.figure) {
      const f = this.figure.spr;
      if (t > this.figure.until || APT.dist(f.x, f.y, this.player.x, this.player.y) < 60) this.vanishFigure();
    }
    if (this.phoneRinging && t > this.ringUntil) this.stopRing(false);

    // EVENT 7 — the photograph changes after you walk past it
    if (this.stage >= 2 && this.stage <= 3) {
      const pp = this.layout.photoPt, d = APT.dist(this.player.x, this.player.y, pp.x, pp.y);
      if (d < 40) this.nearPhoto = true;
      else if (this.nearPhoto && d > 80) {
        this.nearPhoto = false;
        const next = ws.photo1 === 'family' ? 'noface' : (ws.photo1 === 'noface' && this.stage === 3 ? 'strangers' : null);
        if (next) { ws.photo1 = next; this.refreshObjects(); APT.audio.play('creak', { x: pp.x, y: pp.y, room: 'hall', vol: 0.35 }); }
      }
    }

    // stage 4: the apartment breathes
    if (this.stage === 4 && APT.settings.distortion) this.cameras.main.setZoom(APT.ZOOM + Math.sin(t / 1500) * 0.035);

    // Mara flinches away from you
    const mara = this.byId.mara;
    if (mara && t > this.maraCd && APT.dist(mara.x + 8, mara.y + 12, this.player.x, this.player.y) < 42) {
      this.maraCd = t + 5000;
      this.tweens.add({ targets: mara.sprite, x: mara.x - 2, duration: 50, yoyo: true, repeat: 3 });
      APT.audio.play('breath', { x: mara.x, y: mara.y, room: 'bed', vol: 0.5 });
    }
  }
};
