// Player: smooth top-down movement, tile + rect collision, 4-dir walk animation, footsteps.
APT.Player = class {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x; this.y = y;            // feet position
    this.vx = 0; this.vy = 0;
    this.dir = 0; this.f = 0;          // dir: 0 down,1 left,2 right,3 up
    this.animT = 0; this.stepT = 0;
    this.moving = false;
    this.hw = 5; this.hh = 6;          // hitbox half-width, height above feet
    this.sprite = scene.add.sprite(x, y, 'player', 0).setOrigin(0.5, 1);
  }

  get facing() { return [[0, 1], [-1, 0], [1, 0], [0, -1]][this.dir]; }
  get frame() { return this.dir * 4 + this.f; }

  blocked(x, y) { return this.scene.collides(x - this.hw, y - this.hh, x + this.hw, y); }

  update(dt, input) {
    let ix = 0, iy = 0, run = false;
    if (input) {
      ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      run = input.run;
    }
    if (ix && iy) { ix *= Math.SQRT1_2; iy *= Math.SQRT1_2; }
    const speed = (run ? 96 : 60) * (this.scene.speedMul || 1);
    const k = Math.min(1, dt * 14);
    this.vx += (ix * speed - this.vx) * k;
    this.vy += (iy * speed - this.vy) * k;
    if (Math.abs(this.vx) < 0.5 && !ix) this.vx = 0;
    if (Math.abs(this.vy) < 0.5 && !iy) this.vy = 0;

    if (ix || iy) {
      if (Math.abs(ix) > Math.abs(iy) + 0.01) this.dir = ix < 0 ? 1 : 2;
      else if (Math.abs(iy) > 0) this.dir = iy < 0 ? 3 : 0;
      else this.dir = ix < 0 ? 1 : 2;
    }

    const nx = this.x + this.vx * dt;
    if (!this.blocked(nx, this.y)) this.x = nx;
    else { if (ix && !iy) this.nudge(nx, this.y, false, speed * dt); this.vx = 0; }
    const ny = this.y + this.vy * dt;
    if (!this.blocked(this.x, ny)) this.y = ny;
    else { if (iy && !ix) this.nudge(this.x, ny, true, speed * dt); this.vy = 0; }

    const sp = Math.hypot(this.vx, this.vy);
    this.moving = sp > 8 && (ix || iy);
    if (this.moving) {
      this.animT += dt * (sp / 60) * 7;
      this.f = Math.floor(this.animT) % 4;
      this.stepT -= dt * (sp / 60);
      if (this.stepT <= 0) { this.stepT = 0.42; this.scene.onStep && this.scene.onStep(); }
    } else { this.f = 0; this.animT = 0; this.stepT = 0.05; }

    this.sprite.setFrame(this.frame);
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    this.sprite.setDepth(this.y);
  }

  // corner assist: slide around door frames when a move is blocked by a few pixels
  nudge(x, y, vertical, step) {
    for (let d = 1; d <= 7; d++) for (const sg of [1, -1]) {
      if (vertical ? !this.blocked(x + sg * d, y) : !this.blocked(x, y + sg * d)) {
        const m = Math.min(d, Math.max(0.5, step));
        if (vertical) { if (!this.blocked(this.x + sg * m, this.y)) this.x += sg * m; }
        else if (!this.blocked(this.x, this.y + sg * m)) this.y += sg * m;
        return;
      }
    }
  }

  teleport(x, y) { this.x = x; this.y = y; this.vx = this.vy = 0; this.sprite.setPosition(x, y).setDepth(y); }
};
