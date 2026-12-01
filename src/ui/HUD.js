// Minimal HUD pieces: interaction prompt, thought subtitles, title cards, TV bezel, save indicator.
APT.HUD = class {
  constructor(scene) {
    const F = APT.FONT; this.scene = scene;
    this.prompt = scene.add.text(480, 368, '', { fontFamily: F, fontSize: '20px', color: '#8a8680' }).setOrigin(0.5).setDepth(20).setAlpha(0);
    this.thoughtT = scene.add.text(480, 330, '', { fontFamily: F, fontSize: '23px', color: '#b0aca4', fontStyle: 'italic', align: 'center', wordWrap: { width: 700 } }).setOrigin(0.5).setDepth(21).setAlpha(0).setShadow(0, 0, '#000', 6, true, true);
    this.cardTitle = scene.add.text(480, 236, '', { fontFamily: F, fontSize: '55px', color: '#b8b0a0' }).setOrigin(0.5).setDepth(60).setAlpha(0);
    this.cardSub = scene.add.text(480, 292, '', { fontFamily: F, fontSize: '23px', color: '#6a665e' }).setOrigin(0.5).setDepth(60).setAlpha(0);
    this.saveT = scene.add.text(930, 515, '', { fontFamily: F, fontSize: '17px', color: '#6a665e', fontStyle: 'italic' }).setOrigin(1, 1).setDepth(22).setAlpha(0);
    this.tv = scene.add.container(0, 0).setDepth(30).setVisible(false);
    this.curPrompt = null;
  }
  setPrompt(label) {
    if (label === this.curPrompt) return;
    this.curPrompt = label;
    this.scene.tweens.killTweensOf(this.prompt);
    if (label) { this.prompt.setText('E  ·  ' + label); this.scene.tweens.add({ targets: this.prompt, alpha: 0.85, duration: 200 }); }
    else this.scene.tweens.add({ targets: this.prompt, alpha: 0, duration: 200 });
  }
  thought(txt, ms) {
    const t = this.thoughtT, sc = this.scene;
    sc.tweens.killTweensOf(t);
    t.setText(txt);
    sc.tweens.add({ targets: t, alpha: 1, duration: 500, onComplete: () => sc.tweens.add({ targets: t, alpha: 0, delay: ms || 2500, duration: 900 }) });
  }
  card(title, sub, cb) {
    const sc = this.scene;
    this.cardTitle.setText(title); this.cardSub.setText(sub || '');
    sc.tweens.add({ targets: [this.cardTitle, this.cardSub], alpha: 1, duration: 1200, onComplete: () =>
      sc.tweens.add({ targets: [this.cardTitle, this.cardSub], alpha: 0, delay: 1600, duration: 1000, onComplete: cb }) });
  }
  saved(msg) {
    const sc = this.scene; sc.tweens.killTweensOf(this.saveT);
    this.saveT.setText(msg || 'saved.').setAlpha(1);
    sc.tweens.add({ targets: this.saveT, alpha: 0, delay: 1500, duration: 800 });
  }
  showTV(x, y, w, h) {
    const sc = this.scene, c = this.tv; c.removeAll(true);
    const b = 16, col = 0x161616;
    c.add(sc.add.rectangle(x - b, y - b, w + b * 2, b, col).setOrigin(0));
    c.add(sc.add.rectangle(x - b, y + h, w + b * 2, b + 10, col).setOrigin(0));
    c.add(sc.add.rectangle(x - b, y, b, h, col).setOrigin(0));
    c.add(sc.add.rectangle(x + w, y, b, h, col).setOrigin(0));
    c.add(sc.add.tileSprite(x, y, w, h, 'scan').setOrigin(0).setAlpha(0.35).setTileScale(1, 1));
    this.tvNoise = sc.add.tileSprite(x, y, w, h, 'noise').setOrigin(0).setAlpha(0.12);
    c.add(this.tvNoise);
    const live = sc.add.text(x + 10, y + 8, '● LIVE', { fontFamily: APT.FONT, fontSize: '18px', color: '#e03030' });
    c.add(live); c.add(sc.add.text(x + w - 10, y + 8, '03:00:00 AM', { fontFamily: APT.FONT, fontSize: '18px', color: '#d0d0d0' }).setOrigin(1, 0));
    sc.tweens.add({ targets: live, alpha: 0.2, yoyo: true, repeat: -1, duration: 500 });
    c.setVisible(true);
  }
  hideTV() { this.scene.tweens.killTweensOf(this.tv.list); this.tv.removeAll(true); this.tv.setVisible(false); this.tvNoise = null; }
  update() { if (this.tvNoise) this.tvNoise.setTilePosition(Math.random() * 128, Math.random() * 128); }
};
