// Title screen: New Game / Continue / Settings. A door, light leaking under it.
APT.MenuScene = class extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  create() {
    const F = APT.FONT, meta = APT.Save.meta();
    this.cameras.main.setBackgroundColor('#000000');
    const g = this.add.graphics();
    g.fillStyle(0x0d0b09, 1).fillRect(400, 90, 160, 300);
    g.fillStyle(0x1a1410, 1).fillRect(412, 102, 136, 288);
    g.fillStyle(0x15100c, 1).fillRect(426, 120, 108, 100).fillRect(426, 240, 108, 130);
    g.fillStyle(0x6a5a30, 1).fillRect(524, 236, 8, 8);
    this.add.image(480, 160, 'plate_4B').setScale(4);
    this.under = this.add.rectangle(412, 390, 136, 4, 0xffd9a0, 0.8).setOrigin(0);
    this.shadow = this.add.rectangle(470, 390, 18, 4, 0x000000, 1).setOrigin(0);
    this.add.rectangle(0, 394, 960, 146, 0x050403).setOrigin(0);

    this.title = this.add.text(480, 52, 'THE APARTMENT', { fontFamily: F, fontSize: '64px', color: '#d8cfbe' }).setOrigin(0.5).setStroke('#000000', 8).setShadow(0, 0, '#6a0000', 18, true, true);
    this.grain = this.add.tileSprite(0, 0, 960, 540, 'noise').setOrigin(0).setAlpha(0.06).setBlendMode(Phaser.BlendModes.SCREEN);

    this.hasSave = APT.Save.hasSave();
    this.opts = ['New Game', 'Continue', 'Settings'];
    this.texts = this.opts.map((o, i) => this.add.text(480, 420 + i * 32, o, { fontFamily: F, fontSize: '26px', color: '#7a766e' }).setOrigin(0.5).setInteractive({ useHandCursor: true })
      .on('pointerover', () => { this.idx = i; this.render(); }).on('pointerdown', () => { APT.audio.init(); this.idx = i; this.select(); }));
    this.idx = this.hasSave ? 1 : 0;
    const found = meta.endings.length;
    this.add.text(480, 524, (found ? `endings found: ${found}/3` : '') + (meta.loops ? `     loops: ${meta.loops}` : ''), { fontFamily: F, fontSize: '16px', color: '#3a3630' }).setOrigin(0.5);
    this.add.text(12, 528, 'WASD move · E interact · SHIFT hurry · J journal · ESC pause', { fontFamily: F, fontSize: '14px', color: '#3a3630' }).setOrigin(0, 1);
    this.render();

    this.input.keyboard.addCapture('TAB,SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown', ev => this.onKey(ev.code));
    this.starting = false;
    this.cameras.main.fadeIn(1200);
  }

  render() {
    this.texts.forEach((t, i) => {
      const dis = i === 1 && !this.hasSave;
      t.setText(i === this.idx ? `— ${this.opts[i]} —` : this.opts[i]);
      t.setColor(dis ? '#2e2c28' : i === this.idx ? '#e0d8c8' : '#6a665e');
    });
  }

  onKey(k) {
    APT.audio.init();
    if (this.starting) return;
    if (this.settings) return this.settings.handleKey(k);
    if (k === 'KeyW' || k === 'ArrowUp') { this.idx = (this.idx + 2) % 3; APT.audio.play('tick', { vol: 2 }); }
    else if (k === 'KeyS' || k === 'ArrowDown') { this.idx = (this.idx + 1) % 3; APT.audio.play('tick', { vol: 2 }); }
    else if (k === 'KeyE' || k === 'Enter' || k === 'Space') return this.select();
    this.render();
  }

  select() {
    if (this.starting || this.settings) return;
    const o = this.opts[this.idx];
    if (o === 'Settings') { this.settings = new APT.SettingsPanel(this, 100, () => { this.settings = null; }); return; }
    if (o === 'Continue' && !this.hasSave) return;
    this.starting = true;
    APT.audio.play('door', {});
    if (o === 'New Game') { APT.world.reset(); APT.Save.clear(); }
    else APT.world.load(APT.Save.load());
    this.cameras.main.fadeOut(1400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => APT.startGame(this, o === 'New Game' ? 'wake' : 'load'));
  }

  update(t) {
    this.grain.setTilePosition(Math.random() * 128, Math.random() * 128);
    const f = Math.random() < 0.03 ? 0.15 : 0.8;
    this.under.setAlpha(f);
    this.shadow.x = 470 + Math.sin(t / 1700) * 40;
    this.shadow.setVisible(Math.sin(t / 5300) > -0.3);
    this.title.setAlpha(Math.random() < 0.02 ? 0.4 : 1);
  }
};

// Start (or resume) gameplay with the UI overlay.
APT.startGame = function (from, entry) {
  const ws = APT.world;
  from.scene.launch('UIScene');
  from.scene.start(ws.scene === 'NightmareScene' && entry === 'load' ? 'NightmareScene' : 'ApartmentScene', { entry });
};
