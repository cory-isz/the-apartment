// Global namespace + shared helpers. Scripts are plain (non-module) so the game runs from file://.
window.APT = window.APT || {};
(function (A) {
  A.T = 16;            // tile size (px)
  A.GW = 960;          // canvas width
  A.GH = 540;          // canvas height
  A.ZOOM = 3;          // world camera zoom (view = 320x180 world px)
  A.FONT = '"Courier New", Courier, monospace';
  A.STAGES = ['', 'NORMAL', 'UNEASY', 'DISTORTED', 'NIGHTMARE', 'REVELATION'];
  A.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  A.lerp = (a, b, t) => a + (b - a) * t;
  A.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  A.rand = (a, b) => a + Math.random() * (b - a);
  A.pick = (arr, r) => arr[Math.floor((r ? r() : Math.random()) * arr.length)];
  // deterministic RNG (mulberry32) for stable per-stage decoration
  A.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  A.uiReady = () => !!(A.ui && A.ui.sys && A.ui.sys.isActive());
})(window.APT);
