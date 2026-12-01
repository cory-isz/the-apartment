// Entry point.
APT.world = new APT.WorldState();
function boot() {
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
}
// installable app: register the offline cache when served over http(s)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// wait for the pixel font so Phaser text renders with it (fallback after 2s)
window.addEventListener('load', () => {
  let done = false; const go = () => { if (!done) { done = true; boot(); } };
  if (document.fonts && document.fonts.load) document.fonts.load('20px VT323').then(go, go);
  else go();
  setTimeout(go, 2000);
});
