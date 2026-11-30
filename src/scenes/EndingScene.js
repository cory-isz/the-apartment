// Endings: text slides, records progress, returns to menu (or begins the loop again).
APT.ENDINGS = {
  escape: { title: 'ENDING I — ESCAPE', lines: [
    'You walk down the stairs. Four flights. Then forty. Then you stop counting.',
    'The lobby door opens onto a bright, loud street. Cars you don\'t recognise. A glowing rectangle in every hand.',
    'Nobody looks at you. Nobody steps around you, either.',
    'You try to remember which way home is, and realise you have no idea what home was.',
    'Behind you, on the fourth floor, the light in 4B goes out. Someone up there sleeps through the night.',
    '@truth'] },
  acceptance: { title: 'ENDING II — ACCEPTANCE', lines: [
    'You lie down in a bed that isn\'t yours.',
    'For the first time, you let yourself notice it: the sweet smell of gas. The heavy, honeyed sleepiness.',
    'Three knocks at the door. Mr. Okafor, from 4A. He smelled it too. He knocked, and knocked.',
    'You didn\'t answer. You were already asleep.',
    'It\'s all right. You can stop making coffee now. You can stop waking up.',
    'In the morning, Mara Quinn wakes up in 4B, and the apartment is quiet. Just an apartment.',
    'She leaves the chair where it is.'] },
  loop: { title: 'ENDING III — LOOP', lines: [
    'Somewhere in the apartment, a phone picks up. You hear your own breathing on the line.',
    '"If you\'re hearing this," you say, "don\'t go to sleep."',
    'You\'ve said it before. Forty-one times. Forty-two, now.',
    'The calendar turns back. The coffee un-brews. The hallway folds shut like a book.',
    'It\'s morning. It\'s November 30th. Everything is normal.',
    'Everything is normal.'] }
};

APT.EndingScene = class extends Phaser.Scene {
  constructor() { super('EndingScene'); }
  init(data) { this.type = data.type || 'escape'; }
  create() {
    const F = APT.FONT, E = APT.ENDINGS[this.type], ws = APT.world;
    APT.audio.stopAllLoops();
    APT.audio.setStage(this.type === 'acceptance' ? 0 : 1);
    const meta = APT.Save.meta();
    if (!meta.endings.includes(this.type)) meta.endings.push(this.type);
    if (this.type === 'loop') meta.loops = (meta.loops || 0) + 1;
    APT.Save.setMeta(meta);
    APT.Save.clear();
    this.lines = E.lines.map(l => l === '@truth' ? (ws.knowsTruth ? 'You know what you are now. You walk anyway.' : 'You never found out why. Maybe that is the kindest version.') : l);
    this.i = -1;
    this.txt = this.add.text(480, 250, '', { fontFamily: F, fontSize: '22px', color: '#c8c0b0', align: 'center', wordWrap: { width: 720 }, lineSpacing: 8 }).setOrigin(0.5).setAlpha(0);
    this.titleT = this.add.text(480, 250, E.title, { fontFamily: F, fontSize: '30px', color: '#a89880' }).setOrigin(0.5).setAlpha(0);
    this.sub = this.add.text(480, 300, '', { fontFamily: F, fontSize: '15px', color: '#5a564e', align: 'center' }).setOrigin(0.5).setAlpha(0);
    this.hint = this.add.text(480, 510, 'E', { fontFamily: F, fontSize: '13px', color: '#3a3630' }).setOrigin(0.5).setAlpha(0);
    this.busy = false;
    this.input.keyboard.on('keydown', ev => { if (['KeyE', 'Enter', 'Space'].includes(ev.code)) this.advance(); });
    this.time.delayedCall(1200, () => this.advance());
    this.meta = meta;
  }
  advance() {
    if (this.busy) return;
    this.busy = true;
    this.i++;
    if (this.i < this.lines.length) {
      this.tweens.add({ targets: this.txt, alpha: 0, duration: 500, onComplete: () => {
        this.txt.setText(this.lines[this.i]);
        this.tweens.add({ targets: [this.txt, this.hint], alpha: 1, duration: 1100, onComplete: () => { this.busy = false; } });
      } });
      APT.audio.play(this.type === 'loop' && this.i === this.lines.length - 1 ? 'knock3' : 'tick', { vol: 1 });
      return;
    }
    if (this.i === this.lines.length) {
      this.tweens.add({ targets: [this.txt, this.hint], alpha: 0, duration: 800, onComplete: () => {
        this.sub.setText(`endings found: ${this.meta.endings.length}/3` + (this.type === 'loop' ? '\n\npress E to begin again' : '\n\npress E'));
        this.tweens.add({ targets: [this.titleT, this.sub], alpha: 1, duration: 2000, onComplete: () => { this.busy = false; } });
      } });
      return;
    }
    this.cameras.main.fadeOut(1500);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.type === 'loop') { APT.world.reset(); APT.startGame(this, 'wake'); }
      else this.scene.start('MenuScene');
    });
  }
};
