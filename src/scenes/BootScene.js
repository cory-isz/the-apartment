// Generates all textures procedurally, then goes to the menu.
APT.BootScene = class extends Phaser.Scene {
  constructor() { super('BootScene'); }
  create() {
    APT.Art.generate(this);
    this.scene.start('MenuScene');
  }
};
