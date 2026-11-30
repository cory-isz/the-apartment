// Settings panel (shared by main menu and pause menu). Key input is routed in by the owning scene.
APT.SettingsPanel = class {
  constructor(scene, depth, onClose) {
    this.scene = scene; this.onClose = onClose; this.idx = 0;
    const s = APT.settings;
    this.rows = [
      { l: 'Volume', v: () => '▮'.repeat(Math.round(s.volume * 10)) + '▯'.repeat(10 - Math.round(s.volume * 10)), a: d => { s.volume = APT.clamp(Math.round(s.volume * 10 + d) / 10, 0, 1); APT.audio.setVolume(s.volume); } },
      { l: 'Brightness', v: () => ['darkest', 'darker', 'default', 'brighter', 'brightest'][s.brightness + 2], a: d => { s.brightness = APT.clamp(s.brightness + d, -2, 2); } },
      { l: 'Distortion effects', v: () => s.distortion ? 'on' : 'off', a: () => { s.distortion = !s.distortion; } },
      { l: 'Text speed', v: () => ({ 0.6: 'slow', 1: 'normal', 1.8: 'fast' })[s.textSpeed] || 'normal', a: d => { const o = [0.6, 1, 1.8]; let i = o.indexOf(s.textSpeed); if (i < 0) i = 1; s.textSpeed = o[APT.clamp(i + d, 0, 2)]; } },
      { l: 'Back', back: true }
    ];
    this.c = scene.add.container(0, 0).setDepth(depth);
    this.c.add(scene.add.rectangle(0, 0, APT.GW, APT.GH, 0x000000, 0.9).setOrigin(0));
    this.c.add(scene.add.text(480, 120, 'SETTINGS', { fontFamily: APT.FONT, fontSize: '28px', color: '#b8b0a0' }).setOrigin(0.5));
    this.texts = this.rows.map((r, i) => { const t = scene.add.text(300, 200 + i * 44, '', { fontFamily: APT.FONT, fontSize: '20px', color: '#8a867e' }); this.c.add(t); return t; });
    this.c.add(scene.add.text(480, 460, 'W/S select   A/D change   ESC back', { fontFamily: APT.FONT, fontSize: '14px', color: '#5a5650' }).setOrigin(0.5));
    this.render();
  }
  render() {
    this.rows.forEach((r, i) => {
      const sel = i === this.idx;
      this.texts[i].setText((sel ? '> ' : '  ') + r.l + (r.back ? '' : '   ' + r.v()));
      this.texts[i].setColor(sel ? '#e0d8c8' : '#7a766e');
    });
  }
  handleKey(k) {
    const r = this.rows[this.idx];
    if (k === 'KeyW' || k === 'ArrowUp') this.idx = (this.idx + this.rows.length - 1) % this.rows.length;
    else if (k === 'KeyS' || k === 'ArrowDown') this.idx = (this.idx + 1) % this.rows.length;
    else if ((k === 'KeyA' || k === 'ArrowLeft') && r.a) r.a(-1);
    else if ((k === 'KeyD' || k === 'ArrowRight') && r.a) r.a(1);
    else if (k === 'KeyE' || k === 'Enter' || k === 'Space') { if (r.back) return this.close(); r.a(1); }
    else if (k === 'Escape') return this.close();
    APT.audio.play('tick', { vol: 2 });
    this.render();
  }
  close() { APT.Save.setSettings(APT.settings); this.c.destroy(); this.onClose && this.onClose(); }
};
