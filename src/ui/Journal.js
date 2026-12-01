// Journal overlay: today's routine, carried items, and every note/clue discovered.
APT.Journal = class {
  constructor(scene, depth, onClose) {
    this.scene = scene; this.onClose = onClose;
    const ws = APT.world, F = APT.FONT;
    this.sel = Math.max(0, ws.notes.length - 1); this.scroll = 0;
    const c = this.c = scene.add.container(0, 0).setDepth(depth);
    const T = (x, y, s, size, col, o) => { const t = scene.add.text(x, y, s, Object.assign({ fontFamily: F, fontSize: Math.round(size * 1.3) + 'px', color: col }, o || {})); c.add(t); return t; };
    c.add(scene.add.rectangle(0, 0, APT.GW, APT.GH, 0x000000, 0.86).setOrigin(0));
    c.add(scene.add.rectangle(60, 40, 840, 460, 0x15120e, 1).setOrigin(0).setStrokeStyle(1, 0x3a3226));
    T(90, 58, 'JOURNAL', 26, '#c8b89a');
    T(90, 92, (ws.stage === 5 ? 'Day 10,227' : 'Day ' + ws.day) + ' — November 30', 15, '#7a6e5a');
    let y = 130;
    T(90, y, 'TODAY', 16, '#9a8a6a'); y += 28;
    this.objectives().forEach(([txt, done]) => { T(96, y, (done ? '[x] ' : '[ ] ') + txt, 15, done ? '#6a6458' : '#c8c0b0', { wordWrap: { width: 340 } }); y += 24; });
    y += 16; T(90, y, 'CARRYING', 16, '#9a8a6a'); y += 28;
    if (!ws.inventory.length) T(96, y, '— nothing —', 15, '#5a5448');
    ws.inventory.forEach(it => { T(96, y, '· ' + it.name, 15, '#c8c0b0', { wordWrap: { width: 340 } }); y += 24; });
    T(480, 130, 'NOTES', 16, '#9a8a6a');
    this.list = []; for (let i = 0; i < 7; i++) this.list.push(T(486, 158 + i * 22, '', 15, '#c8c0b0'));
    c.add(scene.add.rectangle(480, 318, 390, 1, 0x3a3226).setOrigin(0));
    this.body = T(486, 330, '', 15, '#d8d0c0', { wordWrap: { width: 380 }, lineSpacing: 3 });
    T(480, 478, 'W/S choose note    J / ESC close', 13, '#5a5448').setOrigin(0.5, 0);
    this.render();
  }
  objectives() {
    const ws = APT.world, r = ws.routine;
    switch (ws.stage) {
      case 1: return [['Make coffee', r.coffee], ['Watch the news', r.tv], ['Check your phone', r.phone], ['Go to bed', false]];
      case 2: return [['Something is different. Look around.', ws.dayCount >= 3], ['Go to bed', false]];
      case 3: return [['The apartment is changing. Find out how.', ws.dayCount >= 3], ['Go to bed', false]];
      case 4: return [['Wake up.', false], ['(the front door is open)', false]];
      default: {
        const o = [['Find out the truth.', ws.knowsTruth]];
        if (ws.knowsTruth) o.push(['Rest.', false]);
        if (ws.loopCount >= 3) o.push(['Call home.', false]);
        o.push(['Or leave.', false]);
        return o;
      }
    }
  }
  render() {
    const notes = APT.world.notes;
    if (this.sel < this.scroll) this.scroll = this.sel;
    if (this.sel >= this.scroll + 7) this.scroll = this.sel - 6;
    this.list.forEach((t, i) => {
      const n = notes[this.scroll + i];
      if (!n) { t.setText(i === 0 && !notes.length ? '— nothing yet —' : ''); t.setColor('#5a5448'); return; }
      const s = this.scroll + i === this.sel;
      t.setText((s ? '> ' : '  ') + n.title);
      t.setColor(n.odd ? (s ? '#d07070' : '#8a4a4a') : (s ? '#e8e0d0' : '#8a8274'));
    });
    const n = notes[this.sel];
    this.body.setText(n ? n.text : '');
    this.body.setColor(n && n.odd ? '#c06060' : '#d8d0c0');
    this.body.setFontStyle(n && n.odd ? 'italic' : 'normal');
  }
  handleKey(k) {
    const n = APT.world.notes.length;
    if ((k === 'KeyW' || k === 'ArrowUp') && n) { this.sel = (this.sel + n - 1) % n; this.render(); }
    else if ((k === 'KeyS' || k === 'ArrowDown') && n) { this.sel = (this.sel + 1) % n; this.render(); }
    else if (k === 'KeyJ' || k === 'Escape' || k === 'Tab' || k === 'KeyE') this.close();
  }
  close() { this.c.destroy(); this.onClose && this.onClose(); }
};
