// A world object: sprite + optional collision + optional interaction (by dialogue key).
APT.Interactable = class {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.id = def.id;
    this.sprite = scene.add.image(def.x, def.y, 'px').setOrigin(0, 0);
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
    s.setPosition(x, y);
    const solid = this.val(d.solid);
    this.solid = (this.visible && solid) ? { x0: x + solid[0], y0: y + solid[1], x1: x + solid[0] + solid[2], y1: y + solid[1] + solid[3] } : null;
    if (d.depth !== undefined) s.setDepth(d.depth);
    else if (d.decal || d.wall) s.setDepth(1.5);
    else s.setDepth(y + s.height);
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
