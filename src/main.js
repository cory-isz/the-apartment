// Entry point.
APT.world = new APT.WorldState();
window.addEventListener('load', () => {
  APT.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: APT.GW,
    height: APT.GH,
    backgroundColor: '#000000',
    pixelArt: true,
    roundPixels: true,
    audio: { noAudio: true },
    fps: { target: 60 },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [APT.BootScene, APT.MenuScene, APT.ApartmentScene, APT.NightmareScene, APT.EndingScene, APT.UIScene]
  });
});
