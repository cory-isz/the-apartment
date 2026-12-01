// Custom post-processing: chromatic aberration, wave warp and tearing. Driven per frame by the scene.
APT.HORROR_FRAG = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform float uTime;
uniform float uAberr;
uniform float uWarp;
varying vec2 outTexCoord;
float rand(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = outTexCoord;
  float band = floor(uv.y * 90.0);
  float tear = step(1.0 - 0.06 * uWarp, rand(vec2(band, floor(uTime * 24.0))));
  uv.x += tear * (rand(vec2(uTime, band)) - 0.5) * 0.05 * uWarp;
  uv.x += sin(uv.y * 28.0 + uTime * 3.0) * 0.0018 * uWarp;
  vec2 d = (uv - 0.5) * (uAberr + 0.01 * uWarp);
  vec4 c = texture2D(uMainSampler, uv);
  c.r = texture2D(uMainSampler, uv + d).r;
  c.b = texture2D(uMainSampler, uv - d).b;
  gl_FragColor = c;
}`;
if (window.Phaser && Phaser.Renderer && Phaser.Renderer.WebGL && Phaser.Renderer.WebGL.Pipelines.PostFXPipeline) {
  APT.HorrorFX = class extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
    constructor(game) { super({ game, name: 'HorrorFX', fragShader: APT.HORROR_FRAG }); this.aberr = 0; this.warp = 0; }
    onPreRender() {
      this.set1f('uTime', (this.game.loop.time / 1000) % 1000);
      this.set1f('uAberr', this.aberr);
      this.set1f('uWarp', this.warp);
    }
  };
}
