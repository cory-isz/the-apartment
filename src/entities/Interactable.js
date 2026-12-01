// A world object: sprite + optional collision + optional interaction (by dialogue key).
APT.Interactable = class {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.id = def.id;
    this.sprite = scene.add.image(def.x, def.y, 'px').setOrigin(0, 0);
    // soft contact shadow under free-standing furniture
    if (def.solid && !def.wall && !def.decal) this.shadow = scene.add.image(0, 0, 'softshadow').setOrigin(0.5, 0.5).setDepth(0.7).setAlpha(0.55);
    this.sync();
  }

  val(v) { return typeof v === 'function' ? v(APT.world) : v; }

  sync() {
    const d = this.def, ws = APT.world, s = this.sprite;
    const tex = this.val(d.tex);
    if (tex && s.texture.key !== tex) s.setTexture(tex);
    this.visible = d.visible ? !!d.visible(ws) : true;
    s.setVisible(this.visible);
    let x = d.x, y = d.y;
    if (d.movable && ws.moved[d.id] !== undefined) { const m = d.movable[ws.moved[d.id]] || [0, 0]; x += m[0]; y += m[1]; }
    this.x = x; this.y = y;
    const pad = APT.Art.padded.has(s.texture.key) ? 1 : 0;   // outlined textures carry a 1px border
    s.setPosition(x - pad, y - pad);
    const solid = this.val(d.solid);
    this.solid = (this.visible && solid) ? { x0: x + solid[0], y0: y + solid[1], x1: x + solid[0] + solid[2], y1: y + solid[1] + solid[3] } : null;
    if (d.depth !== undefined) s.setDepth(d.depth);
    else if (d.decal || d.wall) s.setDepth(1.5);
    else s.setDepth(y + s.height - pad * 2);
    if (this.shadow) {
      const r = this.solid;
      this.shadow.setVisible(!!r);
      if (r) this.shadow.setPosition((r.x0 + r.x1) / 2, r.y1 - 1).setScale((r.x1 - r.x0 + 8) / 32, Math.max(6, (r.y1 - r.y0) * 0.6) / 16);
    }
    const ipt = d.ipt !== undefined ? this.val(d.ipt) : undefined;
    this.ipt = ipt ? { x: ipt[0], y: ipt[1] } : null;
    this.interactive = this.visible && !!d.key && ipt !== null;
  }

  // distance from a point to this object's interaction target
  reach(px, py) {
    if (!this.interactive) return Infinity;
    if (this.ipt) return Math.max(0, Math.hypot(px - this.ipt.x, py - this.ipt.y) - 8);
    const r = this.solid || { x0: this.x, y0: this.y, x1: this.x + this.sprite.width, y1: this.y + this.sprite.height };
    const dx = Math.max(r.x0 - px, 0, px - r.x1), dy = Math.max(r.y0 - py, 0, py - r.y1);
    return Math.hypot(dx, dy);
  }

  get label() { return this.val(this.def.label); }
};
