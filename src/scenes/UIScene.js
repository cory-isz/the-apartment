// Overlay scene: dialogue, thoughts, prompts, journal, pause menu, fades, film grain.
APT.UIScene = class extends Phaser.Scene {
  constructor() { super('UIScene'); }

  create() {
    APT.ui = this;
    const F = APT.FONT;
    this.afterQ = [];
    this.lastClose = 0;
    this.lock = false; this.cardOn = false;
    this.gameActive = true;
    this.dlg = { open: false };
    this.journal = null; this.pauseMenu = null; this.settings = null;
    this.grain = this.add.tileSprite(0, 0, APT.GW, APT.GH, 'noise').setOrigin(0).setAlpha(0.05).setDepth(5).setBlendMode(Phaser.BlendModes.SCREEN);
    this.scan = this.add.tileSprite(0, 0, APT.GW, APT.GH, 'scan').setOrigin(0).setAlpha(0.08).setDepth(6);
    this.fader = this.add.rectangle(0, 0, APT.GW, APT.GH, 0x000000).setOrigin(0).setAlpha(1).setDepth(50);
    this.hud = new APT.HUD(this);

    // dialogue box
    const d = this.dlgC = this.add.container(0, 0).setDepth(55).setVisible(false);
    this.dlgBg = this.add.rectangle(100, 400, 760, 120, 0x070605, 0.95).setOrigin(0).setStrokeStyle(2, 0x6a5a42);
    this.dlgIn = this.add.rectangle(105, 405, 750, 110, 0x000000, 0).setOrigin(0).setStrokeStyle(1, 0x2e261c);
    this.dlgSpk = this.add.text(124, 0, '', { fontFamily: F, fontSize: '20px', color: '#d06050' });
    this.dlgTxt = this.add.text(124, 0, '', { fontFamily: F, fontSize: '25px', color: '#c8c4bc', wordWrap: { width: 712 }, lineSpacing: 5 });
    this.dlgArrow = this.add.text(836, 0, '▾', { fontFamily: F, fontSize: '21px', color: '#6a665e' }).setOrigin(1, 1);
    this.choiceT = [];
    for (let i = 0; i < 4; i++) this.choiceT.push(this.add.text(150, 0, '', { fontFamily: F, fontSize: '23px', color: '#8a867e' }));
    d.add([this.dlgBg, this.dlgIn, this.dlgSpk, this.dlgTxt, this.dlgArrow, ...this.choiceT]);
    this.tweens.add({ targets: this.dlgArrow, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });

    this.input.keyboard.addCapture('TAB,SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown', ev => this.onKey(ev.code));
  }

  // ---------- state ----------
  isBusy() { return this.dlg.open || !!this.journal || !!this.pauseMenu || !!this.settings || this.cardOn || this.lock; }
  after(fn) { if (this.dlg.open) this.afterQ.push(fn); else this.time.delayedCall(0, fn); }
  thought(t, ms) { this.hud.thought(t, ms); }
  setPrompt(l) {
    if (l && APT.world.stage === 4) l = ({ 'Bed': 'Bed (occupied)', 'Front Door': 'Way Out', 'Mirror': 'Them', 'Phone': 'It\'s you', 'Television': 'Watching', 'Refrigerator': 'Open', 'Light Switch': 'Light (please)', 'Family Photograph': 'Don\'t' })[l] || l;
    this.hud.setPrompt(l);
  }
  // corrupted lines: the text flashes something it shouldn't, then pretends it didn't
  maybeGlitch() {
    const d = this.dlg, e = d.entry, st = APT.world.stage;
    if (!e || e.s || e.doc || e.c || st < 3 || Math.random() > (st === 4 ? 0.22 : 0.1)) return;
    const orig = this.dlgTxt.text;
    this.dlgTxt.setText(APT.pick(['WAKE UP', 'it\'s behind you', 'you are not here', 'don\'t go to sleep', 'this isn\'t your home', '11/30 11/30 11/30 11/30', 'they can hear you'])).setColor('#b03030');
    APT.audio.play('staticBurst', { vol: 0.25 });
    if (this.gameScene && this.gameScene.glitch) this.gameScene.glitch(0.4);
    this.time.delayedCall(150, () => { if (this.dlg === d && d.entry === e) this.dlgTxt.setText(orig).setColor('#b8b4ac'); });
  }
  setGrain(stage) {
    this.grain.setAlpha([0, 0.04, 0.06, 0.09, 0.14, 0.05][stage] || 0.05);
    this.scan.setAlpha([0, 0.06, 0.08, 0.1, 0.14, 0.05][stage] || 0.06);
  }
  fadeOut(ms, cb) { this.tweens.killTweensOf(this.fader); this.tweens.add({ targets: this.fader, alpha: 1, duration: ms, onComplete: () => cb && cb() }); }
  fadeIn(ms, cb) { this.tweens.killTweensOf(this.fader); this.tweens.add({ targets: this.fader, alpha: 0, duration: ms, onComplete: () => cb && cb() }); }
  titleCard(title, sub, cb) { this.cardOn = true; this.hud.card(title, sub, () => { this.cardOn = false; cb && cb(); }); }

  // ---------- dialogue ----------
  say(lines, onDone) {
    if (this.dlg.open) { this.dlg.queue.push(...lines); return; }
    this.dlg = { open: true, queue: lines.slice(), onDone, choices: null, idx: 0, typing: false, frame: this.game.loop.frame };
    this.hud.setPrompt(null);
    this.nextEntry();
  }
  nextEntry() {
    const d = this.dlg;
    while (d.queue.length) {
      const e = d.queue.shift();
      if (typeof e === 'function') {
        let r; try { r = e(); } catch (err) { console.error('dialogue fn', err); }
        if (Array.isArray(r)) d.queue.unshift(...r);
        if (!d.open) return;
        continue;
      }
      if (e === null || e === undefined) continue;
      this.showEntry(typeof e === 'string' ? { t: e } : e);
      return;
    }
    this.closeDialog();
  }
  showEntry(e) {
    const d = this.dlg;
    d.entry = e; d.choices = null;
    this.dlgC.setVisible(true);
    this.dlgSpk.setText(e.s || '');
    if (e.t || !e.c) {
      d.full = e.t || ''; d.shown = 0; d.acc = 0; d.typing = d.full.length > 0;
      this.dlgTxt.setText('');
      this.dlgTxt.setColor(e.doc ? '#e2d6b4' : e.s ? '#d8d4cc' : '#b8b4ac');
      this.dlgTxt.setFontStyle(e.doc ? 'normal' : e.s ? 'normal' : 'italic');
    } else d.typing = false;
    this.choiceT.forEach(t => t.setText(''));
    if (!d.typing) this.showChoices();
    this.layout();
  }
  showChoices() {
    const d = this.dlg;
    if (d.entry && d.entry.c) { d.choices = d.entry.c; d.idx = 0; this.renderChoices(); }
    this.layout();
  }
  renderChoices() {
    const d = this.dlg;
    this.choiceT.forEach((t, i) => {
      const ch = d.choices && d.choices[i];
      t.setText(ch ? (i === d.idx ? '> ' : '  ') + ch.l : '');
      t.setColor(i === d.idx ? '#e8dcc8' : '#7a766e');
    });
  }
  layout() {
    const d = this.dlg, spk = !!this.dlgSpk.text;
    const full = new Phaser.GameObjects.Text(this, 0, 0, d.full || '', { fontFamily: APT.FONT, fontSize: '25px', wordWrap: { width: 712 }, lineSpacing: 5 });
    const textH = (d.full ? full.height : 0); full.destroy();
    const nCh = d.choices ? d.choices.length : 0;
    const h = 28 + (spk ? 22 : 0) + textH + (nCh ? 12 + nCh * 28 : 0) + 8;
    const top = 520 - h;
    this.dlgBg.setPosition(100, top).setSize(760, h);
    this.dlgIn.setPosition(105, top + 5).setSize(750, h - 10);
    let y = top + 16;
    this.dlgSpk.setPosition(124, y); if (spk) y += 22;
    this.dlgTxt.setPosition(124, y); y += textH + 12;
    this.choiceT.forEach((t, i) => t.setPosition(150, y + i * 28));
    this.dlgArrow.setPosition(842, top + h - 6).setVisible(!d.typing && !d.choices);
  }
  confirm() {
    const d = this.dlg;
    if (d.typing) { d.typing = false; this.dlgTxt.setText(d.full); this.showChoices(); this.maybeGlitch(); return; }
    if (d.choices) {
      const ch = d.choices[d.idx]; d.choices = null;
      this.choiceT.forEach(t => t.setText(''));
      APT.audio.play('tick', { vol: 2 });
      let r = null; try { r = ch.f ? ch.f() : null; } catch (err) { console.error('choice', err); }
      if (Array.isArray(r)) d.queue.unshift(...r);
      this.nextEntry(); return;
    }
    this.nextEntry();
  }
  closeDialog() {
    const d = this.dlg;
    d.open = false;
    this.dlgC.setVisible(false);
    this.lastClose = this.game.loop.time;
    try { d.onDone && d.onDone(); } catch (err) { console.error(err); }
    const q = this.afterQ; this.afterQ = [];
    q.forEach(f => { try { f(); } catch (err) { console.error('after', err); } });
  }

  // ---------- input routing (modal stack) ----------
  onKey(k) {
    if (this.settings) return this.settings.handleKey(k);
    if (this.pauseMenu) return this.pauseKey(k);
    if (this.journal) return this.journal.handleKey(k);
    if (this.dlg.open) {
      if (this.game.loop.frame === this.dlg.frame) return;
      if (k === 'KeyE' || k === 'Enter' || k === 'Space') this.confirm();
      else if (this.dlg.choices && (k === 'KeyW' || k === 'ArrowUp')) { this.dlg.idx = (this.dlg.idx + this.dlg.choices.length - 1) % this.dlg.choices.length; this.renderChoices(); }
      else if (this.dlg.choices && (k === 'KeyS' || k === 'ArrowDown')) { this.dlg.idx = (this.dlg.idx + 1) % this.dlg.choices.length; this.renderChoices(); }
      return;
    }
    if (this.cardOn || this.lock || !this.gameActive) return;
    if (k === 'Escape') this.openPause();
    else if (k === 'KeyJ' || k === 'Tab') this.openJournal();
  }

  openJournal() { this.hud.setPrompt(null); this.journal = new APT.Journal(this, 70, () => { this.journal = null; this.lastClose = this.game.loop.time; }); }

  openPause() {
    this.hud.setPrompt(null);
    const c = this.add.container(0, 0).setDepth(80), F = APT.FONT;
    c.add(this.add.rectangle(0, 0, APT.GW, APT.GH, 0x000000, 0.82).setOrigin(0));
    c.add(this.add.text(480, 140, 'PAUSED', { fontFamily: F, fontSize: '39px', color: '#a8a090' }).setOrigin(0.5));
    const opts = ['Resume', 'Journal', 'Save', 'Settings', 'Quit to title'];
    const texts = opts.map((o, i) => { const t = this.add.text(480, 220 + i * 40, o, { fontFamily: F, fontSize: '26px', color: '#7a766e' }).setOrigin(0.5); c.add(t); return t; });
    this.pauseMsg = this.add.text(480, 440, '', { fontFamily: F, fontSize: '18px', color: '#6a665e', fontStyle: 'italic' }).setOrigin(0.5); c.add(this.pauseMsg);
    this.pauseMenu = { c, texts, opts, idx: 0 };
    this.renderPause();
  }
  renderPause() { const p = this.pauseMenu; p.texts.forEach((t, i) => { t.setText((i === p.idx ? '> ' : '') + p.opts[i] + (i === p.idx ? ' <' : '')); t.setColor(i === p.idx ? '#e0d8c8' : '#6a665e'); }); }
  closePause() { if (!this.pauseMenu) return; this.pauseMenu.c.destroy(); this.pauseMenu = null; this.lastClose = this.game.loop.time; }
  pauseKey(k) {
    const p = this.pauseMenu;
    if (k === 'Escape') return this.closePause();
    if (k === 'KeyW' || k === 'ArrowUp') p.idx = (p.idx + p.opts.length - 1) % p.opts.length;
    else if (k === 'KeyS' || k === 'ArrowDown') p.idx = (p.idx + 1) % p.opts.length;
    else if (k === 'KeyE' || k === 'Enter' || k === 'Space') {
      const o = p.opts[p.idx];
      if (o === 'Resume') return this.closePause();
      if (o === 'Journal') { this.closePause(); return this.openJournal(); }
      if (o === 'Save') { const ok = this.saveGame(); this.pauseMsg.setText(ok ? 'The apartment will remember.' : 'Could not save (storage unavailable).'); }
      if (o === 'Settings') { this.settings = new APT.SettingsPanel(this, 90, () => { this.settings = null; }); }
      if (o === 'Quit to title') { this.closePause(); return this.quitToMenu(); }
    }
    APT.audio.play('tick', { vol: 2 });
    this.renderPause();
  }

  saveGame() {
    const g = this.gameScene;
    if (g && g.player) { APT.world.pos = { x: g.player.x, y: g.player.y }; APT.world.scene = g.scene.key; }
    const ok = APT.Save.save(APT.world);
    if (ok) this.hud.saved();
    return ok;
  }

  quitToMenu() {
    this.lock = true;
    this.fadeOut(800, () => {
      APT.audio.stopAllLoops();
      const g = this.gameScene;
      if (g) this.scene.stop(g.scene.key);
      this.scene.start('MenuScene');
    });
  }

  update(t, dms) {
    this.grain.setTilePosition(Math.random() * 128, Math.random() * 128);
    this.hud.update();
    const d = this.dlg;
    if (d.open && d.typing) {
      d.acc += (dms / 1000) * 48 * (APT.settings.textSpeed || 1);
      const n = Math.min(d.full.length, Math.floor(d.acc));
      if (n !== d.shown) {
        if (Math.floor(n / 3) !== Math.floor(d.shown / 3)) APT.audio.play('tick', { vol: 0.6 });
        d.shown = n; this.dlgTxt.setText(d.full.slice(0, n));
      }
      if (n >= d.full.length) { d.typing = false; this.showChoices(); this.maybeGlitch(); }
    }
  }
};
