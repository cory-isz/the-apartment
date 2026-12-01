// Generates all textures procedurally, then goes to the menu.
APT.BootScene = class extends Phaser.Scene {
  constructor() { super('BootScene'); }
  create() {
    APT.Art.generate(this);
    const r = this.game.renderer;
    if (APT.HorrorFX && r.type === Phaser.WEBGL && r.pipelines) { try { r.pipelines.addPostPipeline('HorrorFX', APT.HorrorFX); APT.hasHorrorFX = true; } catch (e) { console.warn(e); } }
    this.scene.start('MenuScene');
  }
};
