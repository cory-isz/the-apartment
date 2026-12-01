// Procedural pixel art. Every sprite and the tile map are drawn into canvas textures at boot.
APT.Art = (function () {
  const T = 16;

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
    const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
    const b = Math.min(255, Math.round((n & 255) * f));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function canvas(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    const R = (c, x, y, ww, hh) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    draw(R, ctx, w, h);
    tex.refresh();
    return tex;
  }

  // 1px dark outline around opaque pixels (alpha >= 160), written into transparent neighbours
  function outlineRegion(ctx, x0, y0, w, h) {
    const img = ctx.getImageData(x0, y0, w, h), d = img.data, a = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (a[i] >= 128) continue;
      const solid = (x > 0 && a[i - 1] >= 160) || (x < w - 1 && a[i + 1] >= 160) || (y > 0 && a[i - w] >= 160) || (y < h - 1 && a[i + w] >= 160);
      if (solid) { d[i * 4] = 11; d[i * 4 + 1] = 9; d[i * 4 + 2] = 8; d[i * 4 + 3] = 235; }
    }
    ctx.putImageData(img, x0, y0);
  }
  const padded = new Set();
  // outlined sprite: canvas padded by 1px on every side (Interactable offsets it back by 1px)
  function canvasOutlined(scene, key, w, h, draw) {
    padded.add(key);
    return canvas(scene, key, w + 2, h + 2, (R, ctx) => { ctx.save(); ctx.translate(1, 1); draw(R, ctx, w, h); ctx.restore(); outlineRegion(ctx, 0, 0, w + 2, h + 2); });
  }

  // 3x5 micro font for door plates / exit signs
  const FONT = {
    '4': ['101', '101', '111', '001', '001'], 'A': ['010', '101', '111', '101', '101'],
    'B': ['110', '101', '110', '101', '110'], 'C': ['011', '100', '100', '100', '011'],
    'D': ['110', '101', '101', '101', '110'], 'E': ['111', '100', '110', '100', '111'],
    'F': ['111', '100', '110', '100', '100'], 'G': ['011', '100', '101', '101', '011'],
    'H': ['101', '101', '111', '101', '101'], 'X': ['101', '101', '010', '101', '101'],
    'I': ['111', '010', '010', '010', '111'], 'T': ['111', '010', '010', '010', '010'], '?': ['111', '001', '010', '000', '010']
  };
  function microText(R, str, x, y, c) {
    for (let i = 0; i < str.length; i++) {
      const g = FONT[str[i]]; if (!g) continue;
      for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) if (g[yy][xx] === '1') R(c, x + i * 4 + xx, y + yy, 1, 1);
    }
  }

  // ---------- characters ----------
  function drawPerson(R, ox, oy, dir, f, p) {
    const r = (c, x, y, w, h) => R(c, ox + x, oy + y, w, h);
    const st = f === 1 ? 1 : f === 3 ? -1 : 0;
    r('rgba(0,0,0,0.35)', 4, 14, 8, 2);
    if (dir === 0 || dir === 3) {
      r(p.pants, 5, 11, 2, st > 0 ? 2 : 3); r(p.pants, 9, 11, 2, st < 0 ? 2 : 3);
      r(p.shoe, 5, st > 0 ? 13 : 14, 2, 1); r(p.shoe, 9, st < 0 ? 13 : 14, 2, 1);
    } else {
      r(p.pants, 6 + st, 11, 2, 3); r(p.pants, 8 - st, 11, 2, 3);
      r(p.shoe, 6 + st, 14, 2, 1); r(p.shoe, 8 - st, 14, 2, 1);
    }
    r(p.shirt, 5, 6, 6, 5); r(p.shirtD, 5, 10, 6, 1);
    if (dir === 0 || dir === 3) {
      r(p.shirtD, 4, 7 + (st > 0 ? 1 : 0), 1, 4); r(p.shirtD, 11, 7 + (st < 0 ? 1 : 0), 1, 4);
      r(p.skin, 4, 11 + (st > 0 ? 1 : 0), 1, 1); r(p.skin, 11, 11 + (st < 0 ? 1 : 0), 1, 1);
    } else {
      const ax = dir === 1 ? 7 + st : 8 - st; r(p.shirtD, ax, 7, 2, 4); r(p.skin, ax, 11, 2, 1);
    }
    r(p.skin, 5, 1, 6, 5);
    r(p.hair, 5, 0, 6, 2);
    if (dir === 0) { r(p.hair, 4, 1, 1, 3); r(p.hair, 11, 1, 1, 3); r(p.eye, 6, 3, 1, 1); r(p.eye, 9, 3, 1, 1); }
    if (dir === 3) { r(p.hair, 5, 0, 6, 5); r(p.hair, 4, 1, 1, 4); r(p.hair, 11, 1, 1, 4); }
    if (dir === 1) { r(p.hair, 7, 0, 5, 4); r(p.hair, 11, 1, 1, 4); r(p.eye, 6, 3, 1, 1); }
    if (dir === 2) { r(p.hair, 4, 0, 5, 4); r(p.hair, 4, 1, 1, 4); r(p.eye, 9, 3, 1, 1); }
  }

  function photo(R, kind) {
    R('#4a3418', 0, 0, 12, 10);
    if (kind === 'blank') { R('#020202', 1, 1, 10, 8); return; }
    R('#b8a88a', 1, 1, 10, 8); R('#8a9aa8', 1, 1, 10, 3);
    const fig = (x, h, s, hair, face) => { R(s, x, 9 - h, 2, h - 2); R(face || '#d8b898', x, 9 - h - 2, 2, 2); if (hair) R(hair, x, 9 - h - 2, 2, 1); };
    if (kind === 'family') { fig(2, 5, '#7a3a3a', '#5a3a20'); fig(5, 6, '#4a5a70', '#2b2320'); fig(8, 4, '#7a7a3a', '#6a4a20'); }
    if (kind === 'noface') { fig(2, 5, '#7a3a3a', '#5a3a20'); fig(5, 6, '#4a5a70', null, '#efe9e2'); fig(8, 4, '#7a7a3a', '#6a4a20'); }
    if (kind === 'strangers') { fig(2, 6, '#3a5a3a', '#111'); fig(4, 5, '#6a3a6a', '#aa8844'); fig(7, 6, '#2a2a4a', '#111'); fig(9, 3, '#8a6a3a', '#aa8844'); }
    if (kind === 'mara') { R('#6a6a72', 1, 1, 10, 6); R('#2a2a30', 7, 2, 2, 2); R('#e8e8e8', 8, 2, 1, 1); fig(3, 5, '#a04040', '#3a2418'); }
    if (kind === 'grad1') { fig(5, 6, '#202020', '#202020'); }
    if (kind === 'grad2') { fig(5, 6, '#202020', '#202020'); R('#000', 9, 3, 1, 2); R('#fff', 9, 3, 1, 1); }
    if (kind === 'grad3') { fig(5, 6, '#202020', '#202020'); for (let i = 0; i < 9; i++) { R('#000', 1 + i, 4, 1, 1); } }
    if (kind === 'gradm') { fig(5, 6, '#3a2a5a', '#3a2418'); }
  }

  // ---------- map ----------
  const PAL = {
    living: { floor: 'wood', a: '#6e4a30', b: '#5a3b26', wall: '#8c7a5c', wall2: '#7d6c50', pat: 'stripe' },
    hall: { floor: 'wood', a: '#563a28', b: '#47301f', wall: '#7a6a4e', wall2: '#6c5d43', pat: 'stripe' },
    kitchen: { floor: 'checker', a: '#c9c1a7', b: '#8d8572', wall: '#a7a68a', wall2: '#96957a', pat: 'tile' },
    bath: { floor: 'tile', a: '#b9c5c9', b: '#8a979c', wall: '#aab7bb', wall2: '#93a1a5', pat: 'tile' },
    bed: { floor: 'carpet', a: '#5b4b5c', b: '#4c3e4d', wall: '#6d6b8b', wall2: '#5f5d7b', pat: 'stripe' },
    closet: { floor: 'concrete', a: '#5d5b57', b: '#4d4b47', wall: '#5c5852', wall2: '#4f4b45', pat: 'plain' },
    hidden: { floor: 'lino', a: '#4f5a3a', b: '#434d30', wall: '#6b7a50', wall2: '#5b6842', pat: 'dots' },
    corr: { floor: 'corr', a: '#5a2626', b: '#461c1c', wall: '#5f6a4c', wall2: '#535d42', pat: 'stripe' }
  };
  function pal(room, stage) {
    const p = Object.assign({}, PAL[room] || PAL.hall);
    if (stage === 3) {
      if (room === 'living') Object.assign(p, { wall: '#7a8a6a', wall2: '#6a7a5a', pat: 'dots' });
      if (room === 'kitchen') Object.assign(p, { wall: '#8a7a9a', wall2: '#7a6a8a' });
    }
    if (stage === 5 && room !== 'corr') {
      Object.assign(p, { wall: '#b4b4b0', wall2: '#a6a6a2', pat: 'plain' });
      if (room !== 'bath' && room !== 'kitchen') Object.assign(p, { floor: 'laminate', a: '#8f8676', b: '#7e7666' });
      if (room === 'kitchen') Object.assign(p, { a: '#a8a8a8', b: '#8a8a8a' });
    }
    const f = [1, 1, 0.94, 0.84, 0.62, 0.95][stage] || 1;
    for (const k of ['a', 'b', 'wall', 'wall2']) p[k] = shade(p[k], f);
    return p;
  }

  function floorCell(R, x0, y0, p, rnd, gx, gy) {
    R(p.a, x0, y0, T, T);
    const tv = rnd();
    if (tv < 0.3) R('rgba(0,0,0,0.05)', x0, y0, T, T); else if (tv > 0.8) R('rgba(255,240,220,0.03)', x0, y0, T, T);
    if (p.floor === 'wood' || p.floor === 'laminate') {
      const ph = p.floor === 'wood' ? 4 : 8;
      for (let r = 0; r < T / ph; r++) {
        R(p.b, x0, y0 + r * ph + ph - 1, T, 1);
        const off = ((gy * 4 + r) * 11 + gx * 5) % 16;
        R(p.b, x0 + off, y0 + r * ph, 1, ph - 1);
      }
      for (let i = 0; i < 3; i++) R(shade(p.b, 0.9), x0 + Math.floor(rnd() * 16), y0 + Math.floor(rnd() * 16), 2, 1);
    } else if (p.floor === 'checker') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((gx * 2 + i + gy * 2 + j) % 2) R(p.b, x0 + i * 8, y0 + j * 8, 8, 8);
    } else if (p.floor === 'tile') {
      R(p.b, x0, y0, T, 1); R(p.b, x0, y0 + 8, T, 1); R(p.b, x0, y0, 1, T); R(p.b, x0 + 8, y0, 1, T);
    } else if (p.floor === 'carpet' || p.floor === 'concrete' || p.floor === 'lino') {
      for (let i = 0; i < 16; i++) R(rnd() < 0.5 ? p.b : shade(p.a, 1.1), x0 + Math.floor(rnd() * 16), y0 + Math.floor(rnd() * 16), 1, 1);
      if (p.floor === 'lino') { R(shade(p.b, 0.95), x0, y0, T, 1); R(shade(p.b, 0.95), x0, y0, 1, T); }
      if (p.floor === 'concrete' && rnd() < 0.15) { let cx = x0 + 3 + Math.floor(rnd() * 8), cy = y0 + 2; for (let i = 0; i < 8; i++) { R(shade(p.b, 0.7), cx, cy, 1, 1); cx += rnd() < 0.5 ? 1 : 0; cy += 1; } }
    } else if (p.floor === 'corr') {
      for (let yy = 0; yy < T; yy++) for (let xx = 0; xx < T; xx++) {
        const ax = (gx * T + xx), ay = (gy * T + yy);
        if ((ax + ay) % 8 === 0 || (ax - ay + 1024) % 8 === 0) R(p.b, x0 + xx, y0 + yy, 1, 1);
      }
      R('#7a5a2a', x0 + 4, y0 + 4, 1, 1); R('#7a5a2a', x0 + 12, y0 + 12, 1, 1);
    }
  }

  function wallFront(R, x0, y0, p, rnd, stage) {
    R(p.wall, x0, y0, T, T);
    if (p.pat === 'stripe') for (let i = 1; i < T; i += 4) R(p.wall2, x0 + i, y0, 1, T);
    if (p.pat === 'tile') { for (let i = 0; i < T; i += 4) { R(p.wall2, x0, y0 + i, T, 1); R(p.wall2, x0 + i, y0, 1, T); } }
    if (p.pat === 'dots') for (let i = 2; i < T; i += 4) for (let j = 3; j < T; j += 5) R(p.wall2, x0 + i, y0 + j, 1, 1);
    R('rgba(255,245,225,0.07)', x0, y0 + 2, T, 3);
    R('rgba(0,0,0,0.10)', x0, y0 + 9, T, 2); R('rgba(0,0,0,0.18)', x0, y0 + 11, T, 2);
    R(shade(p.wall, 0.45), x0, y0, T, 2); R(shade(p.wall, 1.18), x0, y0 + 2, T, 1);
    R('#2b2119', x0, y0 + 13, T, 3); R('#4a3a2a', x0, y0 + 13, T, 1); R('#1a130d', x0, y0 + 15, T, 1);
    if (stage >= 2 && rnd() < 0.18) { ctxBlot(R, x0 + rnd() * 10, y0 + 3 + rnd() * 6, 'rgba(60,45,25,0.28)', 3 + rnd() * 3); }
    if (stage >= 3 && rnd() < 0.3) { const px = x0 + Math.floor(rnd() * 11), py = y0 + 3 + Math.floor(rnd() * 6); R(shade(p.wall, 1.25), px, py, 4, 5); R(shade(p.wall, 0.6), px + 1, py + 4, 3, 1); }
    if (stage === 4) {
      const n = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) { const dx = Math.floor(rnd() * 15), len = 3 + Math.floor(rnd() * 12); R('rgba(0,0,0,0.85)', x0 + dx, y0 + 2, 1, len); R('rgba(0,0,0,0.85)', x0 + dx, y0 + 1 + len, 2, 1); }
      if (rnd() < 0.35) R('rgba(0,0,0,0.6)', x0, y0, T, 6 + Math.floor(rnd() * 6));
    }
  }
  function ctxBlot(R, x, y, c, s) { x = Math.floor(x); y = Math.floor(y); s = Math.floor(s); R(c, x, y + 1, s, s - 1); R(c, x + 1, y, s - 2, s + 1); }

  function drawMap(scene, key, layout, stage) {
    const { w, h, grid } = layout;
    const rnd = APT.rng(1234 + stage * 77 + w);
    const isFloor = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !!grid[y][x];
    return canvas(scene, key, w * T, h * T, (R) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = x * T, y0 = y * T, id = grid[y][x];
        if (id) { floorCell(R, x0, y0, pal(id, stage), rnd, x, y); continue; }
        if (isFloor(x, y + 1)) {
          wallFront(R, x0, y0, pal(grid[y + 1][x], stage), rnd, stage);
          // a wall piece with floor above and below is beside a doorway: draw a wooden frame on the door side
          if (isFloor(x, y - 1)) {
            const jc = stage === 5 ? '#d8d6d0' : stage === 4 ? '#1e140e' : '#5a3d26', jh = stage === 5 ? '#f0eee8' : '#7a5636';
            if (isFloor(x + 1, y)) { R(jc, x0 + T - 3, y0, 3, T); R(jh, x0 + T - 3, y0, 1, T); }
            if (isFloor(x - 1, y)) { R(jc, x0, y0, 3, T); R(jh, x0 + 2, y0, 1, T); }
          }
          continue;
        }
        R(stage === 4 ? '#050404' : '#141010', x0, y0, T, T);
        const e = stage === 4 ? '#1a1212' : '#2c2420';
        if (isFloor(x - 1, y)) R(e, x0, y0, 1, T);
        if (isFloor(x + 1, y)) R(e, x0 + T - 1, y0, 1, T);
        if (isFloor(x, y - 1)) R(e, x0, y0, T, 1);
      }
      // floor edge shadows (ambient occlusion) + nightmare bleed
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!grid[y][x]) continue;
        const x0 = x * T, y0 = y * T;
        const a = stage === 4 ? 0.55 : 0.22;
        if (!isFloor(x - 1, y)) R(`rgba(0,0,0,${a})`, x0, y0, stage === 4 ? 6 : 3, T);
        if (!isFloor(x + 1, y)) R(`rgba(0,0,0,${a})`, x0 + T - (stage === 4 ? 6 : 3), y0, stage === 4 ? 6 : 3, T);
        if (!isFloor(x, y - 1)) R(`rgba(0,0,0,${a + 0.1})`, x0, y0, T, 4);
        if (stage === 4 && rnd() < 0.05) ctxBlot(R, x0 + rnd() * 8, y0 + rnd() * 8, 'rgba(0,0,0,0.55)', 6 + rnd() * 6);
      }
    });
  }

  // ---------- object sprites ----------
  function generate(scene) {
    const C = (k, w, h, f) => canvas(scene, k, w, h, f);
    const CO = (k, w, h, f) => canvasOutlined(scene, k, w, h, f);
    C('px', 1, 1, R => R('#fff', 0, 0, 1, 1));

    // player sheet: 4 dirs x 4 frames
    const pp = { skin: '#e0bf9f', hair: '#2b2320', eye: '#120d0d', shirt: '#667282', shirtD: '#4a5462', pants: '#2e3440', shoe: '#151515' };
    const pt = C('player', 64, 64, (R, ctx) => { for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) { drawPerson(R, f * 16, d * 16 + 1, d, f, pp); outlineRegion(ctx, f * 16, d * 16, 16, 16); } });
    for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) pt.add(d * 4 + f, 0, f * 16, d * 16, 16, 16);

    CO('figure', 16, 26, R => {
      R('rgba(0,0,0,0.4)', 3, 24, 10, 2);
      R('#060606', 4, 6, 8, 14); R('#060606', 5, 20, 2, 5); R('#060606', 9, 20, 2, 5);
      R('#060606', 3, 7, 1, 13); R('#060606', 12, 7, 1, 13);
      R('#0d0d0d', 5, 0, 6, 2); R('#cfc8c0', 5, 2, 6, 4); R('#b8b0a8', 5, 5, 6, 1);
    });
    CO('mara', 16, 18, R => {
      R('rgba(0,0,0,0.35)', 2, 16, 12, 2);
      R('#3a2418', 4, 0, 8, 8); R('#d0b8a0', 6, 3, 4, 3); R('#3a2418', 6, 3, 4, 1);
      R('#7a8a9a', 3, 7, 10, 6); R('#3a4a6a', 4, 12, 8, 4); R('#1a1a1a', 4, 15, 3, 1); R('#1a1a1a', 9, 15, 3, 1);
      R('#d0b8a0', 7, 10, 2, 2); R('#9fe0ff', 8, 10, 1, 1);
    });

    // doors & walls
    const door = (k, body, panel, extra) => C(k, 16, 28, R => {
      R('#22160e', 0, 0, 16, 28); R(body, 2, 2, 12, 26); R(panel, 4, 5, 8, 8); R(panel, 4, 16, 8, 9);
      R('#c9a84a', 11, 15, 2, 2); if (extra) extra(R);
    });
    door('door_front', '#5a3a24', '#4c311e', R => R('#111', 7, 3, 2, 1));
    door('door_front_dark', '#2a1a14', '#221410', R => { R('#3a0808', 5, 18, 3, 10); R('#3a0808', 9, 22, 2, 6); });
    door('door_apt', '#4a3a28', '#3f3122');
    C('stair_chained', 16, 28, R => {
      R('#22160e', 0, 0, 16, 28); R('#5a5e60', 2, 2, 12, 26); R('#4a4e50', 3, 12, 10, 1);
      for (let i = 0; i < 12; i++) { R('#9a9a90', 2 + i, 8 + i, 2, 1); R('#9a9a90', 13 - i, 8 + i, 2, 1); }
      R('#b0903a', 6, 14, 4, 4); R('#222', 7, 16, 2, 1);
    });
    C('stair_open', 16, 28, R => { R('#22160e', 0, 0, 16, 28); R('#020202', 2, 2, 12, 26); R('#5a5e60', 2, 2, 3, 26); R('#1a1a1a', 6, 24, 8, 1); R('#141414', 6, 20, 8, 1); });
    C('exit_on', 18, 7, R => { R('#c02020', 0, 0, 18, 7); microText(R, 'EXIT', 1, 1, '#ffe8e8'); });
    C('exit_off', 18, 7, R => { R('#301010', 0, 0, 18, 7); microText(R, 'EXIT', 1, 1, '#5a3030'); });
    C('tube', 14, 3, R => { R('#555', 0, 0, 14, 3); R('#e8f0e8', 1, 1, 12, 1); });
    C('tube_dead', 14, 3, R => { R('#333', 0, 0, 14, 3); R('#444', 1, 1, 12, 1); });
    C('notice', 12, 12, R => { R('#6a4a2a', 0, 0, 12, 12); R('#b08a5a', 1, 1, 10, 10); R('#e0dccc', 3, 2, 6, 8); for (let i = 0; i < 3; i++) R('#777', 4, 4 + i * 2, 4, 1); R('#c03030', 5, 2, 2, 1); });
    ['4A', '4B', '4C', '4D', '4E', '4F', '4G', '4H', '4?'].forEach(l => C('plate_' + l, 9, 7, R => { R('#3a2c10', 0, 0, 9, 7); R('#b89a50', 0, 0, 9, 6); microText(R, l, 1, 0, '#2a1e08'); }));

    C('switch_on', 6, 8, R => { R('#d8d0c0', 0, 0, 6, 8); R('#a8a090', 0, 7, 6, 1); R('#f0ece0', 2, 1, 2, 3); R('#888', 2, 4, 2, 1); });
    C('switch_off', 6, 8, R => { R('#d8d0c0', 0, 0, 6, 8); R('#a8a090', 0, 7, 6, 1); R('#888', 2, 3, 2, 1); R('#f0ece0', 2, 4, 2, 3); });
    CO('coatrack', 16, 28, R => { R('rgba(0,0,0,0.3)', 3, 26, 10, 2); R('#3a2818', 7, 4, 2, 23); R('#3a2818', 4, 26, 8, 2); R('#4a3a5a', 3, 5, 5, 12); R('#2a2a2a', 9, 4, 4, 9); R('#5a4020', 6, 2, 4, 2); });
    CO('coatrack_y', 16, 28, R => { R('rgba(0,0,0,0.3)', 3, 26, 10, 2); R('#3a2818', 7, 4, 2, 23); R('#3a2818', 4, 26, 8, 2); R('#d8c040', 3, 5, 6, 13); });
    C('mat', 16, 8, R => { R('#4a4030', 0, 0, 16, 8); R('#5a5040', 1, 1, 14, 6); R('#3a3020', 3, 3, 10, 1); });
    C('clock', 10, 10, R => { R('#3a2a1a', 1, 0, 8, 10); R('#3a2a1a', 0, 1, 10, 8); R('#e8e0d0', 1, 1, 8, 8); R('#111', 5, 2, 1, 3); R('#111', 5, 5, 3, 1); });
    C('clock_digital', 12, 6, R => { R('#111', 0, 0, 12, 6); microText(R, '', 1, 1, '#f33'); R('#f33', 2, 2, 1, 2); R('#f33', 4, 2, 1, 1); R('#f33', 4, 4, 1, 1); R('#f33', 6, 2, 2, 1); R('#f33', 6, 4, 2, 1); R('#f33', 9, 2, 2, 3); });
    C('window', 14, 12, R => { R('#2a2420', 0, 0, 14, 12); R('#0e1a2a', 1, 1, 12, 10); R('#2a2420', 6, 1, 2, 10); for (let i = 0; i < 6; i++) R('#1e3048', 2 + (i * 5) % 11, 1 + (i * 3) % 8, 1, 3); });
    C('window_face', 14, 12, R => { R('#2a2420', 0, 0, 14, 12); R('#0e1a2a', 1, 1, 12, 10); R('#2a2420', 6, 1, 2, 10); R('#b8b0a8', 9, 4, 3, 4); R('#000', 9, 5, 1, 1); R('#000', 11, 5, 1, 1); });
    ['family', 'noface', 'strangers', 'blank', 'mara', 'grad1', 'grad2', 'grad3', 'gradm'].forEach(k => C('photo_' + k, 12, 10, R => photo(R, k)));
    C('wallcam', 6, 6, R => { R('#222', 0, 1, 6, 4); R('#111', 1, 4, 3, 2); R('#f22', 4, 2, 1, 1); });

    // living room
    const tv = (k, scr) => CO(k, 32, 24, R => {
      R('rgba(0,0,0,0.3)', 1, 21, 30, 3); R('#3b2a1e', 0, 12, 32, 10); R('#2c1f15', 0, 20, 32, 2); R('#2c1f15', 2, 14, 12, 5); R('#2c1f15', 18, 14, 12, 5);
      R('#2a2a2a', 5, 0, 22, 13); R('#111', 7, 2, 18, 9); scr(R);
    });
    tv('tv_off', R => R('#1a2026', 8, 3, 6, 2));
    tv('tv_on', R => { R('#8aa0aa', 7, 2, 18, 9); for (let i = 0; i < 40; i++) R(Math.random() < 0.5 ? '#e0f0f0' : '#304048', 7 + Math.floor(Math.random() * 18), 2 + Math.floor(Math.random() * 9), 1, 1); });
    tv('tv_on2', R => { R('#7a909a', 7, 2, 18, 9); for (let i = 0; i < 40; i++) R(Math.random() < 0.5 ? '#e0f0f0' : '#304048', 7 + Math.floor(Math.random() * 18), 2 + Math.floor(Math.random() * 9), 1, 1); });
    CO('tv_modern', 32, 24, R => { R('rgba(0,0,0,0.3)', 1, 21, 30, 3); R('#d8d8d4', 0, 13, 32, 9); R('#b8b8b4', 0, 20, 32, 2); R('#0a0a0a', 2, 1, 28, 12); R('#1a1a1e', 3, 2, 26, 10); R('#111', 14, 0, 4, 2); R('#f22', 16, 0, 1, 1); });
    CO('couch', 48, 22, R => { R('rgba(0,0,0,0.3)', 1, 19, 46, 3); R('#6a3e3a', 3, 0, 42, 13); R('#7a4a44', 4, 1, 19, 10); R('#7a4a44', 25, 1, 19, 10); R('#4e2c29', 0, 12, 48, 8); R('#5e3632', 0, 12, 48, 2); R('#4e2c29', 0, 0, 5, 20); R('#4e2c29', 43, 0, 5, 20); });
    CO('couch_grey', 48, 22, R => { R('rgba(0,0,0,0.3)', 1, 19, 46, 3); R('#7a7c80', 3, 0, 42, 13); R('#8a8c90', 4, 1, 19, 10); R('#8a8c90', 25, 1, 19, 10); R('#5a5c60', 0, 12, 48, 8); R('#6a6c70', 0, 12, 48, 2); R('#5a5c60', 0, 0, 5, 20); R('#5a5c60', 43, 0, 5, 20); R('#c8b8a0', 8, 3, 8, 6); });
    CO('ctable', 32, 14, R => { R('rgba(0,0,0,0.3)', 1, 12, 30, 2); R('#5a3c26', 0, 0, 32, 9); R('#3e281a', 0, 9, 32, 3); R('#e8e0d0', 6, 2, 3, 3); R('#8a2a2a', 18, 2, 8, 5); R('#c8c0a0', 19, 3, 6, 3); });
    C('rug', 64, 40, R => { R('#6a3030', 0, 0, 64, 40); R('#8a5a3a', 2, 2, 60, 36); R('#6a3030', 4, 4, 56, 32); for (let i = 0; i < 6; i++) R('#7a4434', 8 + i * 9, 10, 4, 20); });
    C('rug_small', 32, 24, R => { R('#3a3f5a', 0, 0, 32, 24); R('#4a4f6a', 2, 2, 28, 20); R('#3a3f5a', 4, 4, 24, 16); });
    CO('shelf', 32, 28, R => {
      R('rgba(0,0,0,0.3)', 1, 26, 30, 2); R('#4a3020', 0, 0, 32, 27); R('#2a1a10', 2, 2, 28, 23);
      const cols = ['#7a2a2a', '#2a4a6a', '#6a6a2a', '#3a5a3a', '#5a3a5a', '#8a6a3a'];
      for (let s = 0; s < 3; s++) { let x = 3; while (x < 28) { const wv = 2 + ((x * 7 + s * 3) % 3); R(cols[(x + s * 5) % cols.length], x, 3 + s * 8, Math.min(wv, 29 - x), 6); x += wv + 1; } R('#4a3020', 2, 9 + s * 8, 28, 1); }
    });
    C('outline', 32, 28, R => { R('rgba(200,190,160,0.16)', 0, 14, 32, 13); R('rgba(0,0,0,0.25)', 0, 14, 32, 1); R('rgba(0,0,0,0.25)', 0, 26, 32, 1); R('rgba(0,0,0,0.25)', 0, 14, 1, 13); R('rgba(0,0,0,0.25)', 31, 14, 1, 13); });
    const radio = (k, dial) => CO(k, 16, 22, R => { R('rgba(0,0,0,0.3)', 2, 20, 12, 2); R('#4a3020', 2, 10, 12, 4); R('#3a2418', 3, 14, 2, 7); R('#3a2418', 11, 14, 2, 7); R('#6b4a2a', 1, 2, 14, 9); for (let i = 0; i < 4; i++) R('#3a2a18', 2, 4 + i * 2, 7, 1); R(dial, 10, 4, 4, 4); R('#222', 11, 0, 1, 2); });
    radio('radio', '#c9b26a'); radio('radio_on', '#ffd27a');
    CO('plant', 16, 22, R => { R('rgba(0,0,0,0.3)', 3, 20, 10, 2); R('#8a4a2a', 4, 14, 8, 7); R('#6a3a20', 4, 14, 8, 1); R('#3d5a2e', 2, 4, 6, 10); R('#2c4422', 7, 1, 6, 12); R('#3d5a2e', 9, 6, 5, 8); R('#4d6a3e', 5, 3, 3, 4); });
    CO('lamp', 12, 28, R => { R('rgba(0,0,0,0.3)', 2, 26, 8, 2); R('#333', 3, 24, 6, 3); R('#555', 5, 6, 2, 18); R('#c8b080', 1, 0, 10, 7); R('#a89060', 1, 6, 10, 1); });

    // kitchen
    CO('fridge', 16, 30, R => { R('rgba(0,0,0,0.3)', 0, 28, 16, 2); R('#d8d4c8', 0, 0, 16, 28); R('#b8b4a8', 13, 0, 3, 28); R('#9a968a', 0, 10, 16, 1); R('#888', 2, 4, 1, 4); R('#888', 2, 13, 1, 6); R('#555', 0, 27, 16, 1); R('#e8d040', 6, 14, 3, 3); R('#40a0e0', 9, 17, 2, 2); });
    CO('fridge_open', 16, 30, R => { R('rgba(0,0,0,0.3)', 0, 28, 16, 2); R('#050505', 2, 0, 14, 28); R('#151515', 3, 9, 12, 1); R('#151515', 3, 17, 12, 1); R('#d8d4c8', 0, 0, 3, 28); R('#b8b4a8', 2, 0, 1, 28); });
    const counter = (k, top) => CO(k, 16, 22, R => { R('rgba(0,0,0,0.3)', 0, 20, 16, 2); R('#bdb6a2', 0, 0, 16, 8); R('#9a937f', 0, 7, 16, 1); R('#7a5a3a', 0, 8, 16, 13); R('#5a4028', 7, 9, 1, 11); R('#c9a84a', 5, 13, 1, 2); R('#c9a84a', 9, 13, 1, 2); if (top) top(R); });
    counter('counter');
    counter('counter_coffee', R => { R('#1e1e1e', 4, 0, 8, 6); R('#3a3a3a', 5, 3, 5, 3); R('#f22', 10, 1, 1, 1); R('#5a3a20', 5, 4, 5, 2); });
    counter('counter_sink', R => { R('#9aa4a8', 3, 1, 10, 5); R('#7a8488', 4, 2, 8, 3); R('#ccc', 7, 0, 2, 2); });
    CO('stove', 16, 22, R => { R('rgba(0,0,0,0.3)', 0, 20, 16, 2); R('#3a3a3a', 0, 0, 16, 8); [[3, 2], [10, 2], [3, 5], [10, 5]].forEach(([x, y]) => { R('#222', x - 1, y - 1, 4, 3); R('#555', x, y, 2, 1); }); R('#d0ccc0', 0, 8, 16, 13); R('#222', 3, 12, 10, 6); R('#888', 2, 9, 2, 1); R('#888', 6, 9, 2, 1); R('#888', 10, 9, 2, 1); });
    C('calendar', 10, 12, R => { R('#e8e4d8', 0, 0, 10, 12); R('#a02020', 0, 0, 10, 3); for (let y = 4; y < 12; y += 2) for (let x = 1; x < 10; x += 2) R('#999', x, y, 1, 1); R('#c00', 7, 9, 2, 2); });
    C('calendar_old', 10, 12, R => { R('#c8b888', 0, 0, 10, 12); R('#6a4a20', 0, 0, 10, 3); for (let y = 4; y < 12; y += 2) for (let x = 1; x < 10; x += 2) R('#7a6a4a', x, y, 1, 1); R('#800', 7, 9, 2, 2); });
    CO('ktable', 32, 20, R => { R('rgba(0,0,0,0.3)', 1, 18, 30, 2); R('#8a6a48', 0, 0, 32, 13); R('#7a5a38', 0, 4, 32, 1); R('#5a4028', 0, 13, 32, 3); R('#4a3020', 1, 16, 2, 3); R('#4a3020', 29, 16, 2, 3); R('#e8e4d8', 6, 4, 5, 4); R('#e8e4d8', 20, 5, 3, 3); });
    const chair = (k, f) => CO(k, 16, 16, R => { R('rgba(0,0,0,0.3)', 2, 14, 12, 2); f(R); });
    chair('chair_up', R => { R('#6a4a30', 3, 2, 10, 8); R('#4a3020', 3, 9, 10, 4); R('#5a3a24', 3, 9, 10, 1); R('#3a2418', 3, 13, 2, 2); R('#3a2418', 11, 13, 2, 2); });
    chair('chair_down', R => { R('#4a3020', 3, 0, 10, 4); R('#6a4a30', 3, 4, 10, 8); R('#3a2418', 3, 12, 2, 3); R('#3a2418', 11, 12, 2, 3); });
    chair('chair_left', R => { R('#6a4a30', 3, 6, 10, 6); R('#4a3020', 11, 0, 2, 12); R('#3a2418', 3, 12, 2, 3); R('#3a2418', 11, 12, 2, 3); });
    chair('chair_right', R => { R('#6a4a30', 3, 6, 10, 6); R('#4a3020', 3, 0, 2, 12); R('#3a2418', 3, 12, 2, 3); R('#3a2418', 11, 12, 2, 3); });
    chair('chair_tied', R => { R('#6a4a30', 3, 2, 10, 8); R('#4a3020', 3, 9, 10, 4); R('#3a2418', 3, 13, 2, 2); R('#3a2418', 11, 13, 2, 2); R('#d8d8d0', 2, 4, 12, 1); R('#d8d8d0', 7, 0, 1, 5); });

    // bathroom
    C('mirror', 28, 12, R => { R('#4a5a62', 0, 0, 28, 12); R('#5a6a72', 0, 0, 28, 5); for (let i = 0; i < 6; i++) R('rgba(255,255,255,0.12)', 18 + i, 1 + i, 2, 1); });
    C('mirror_fog', 28, 12, R => { R('#8a9aa0', 0, 0, 28, 12); R('#3a4a52', 2, 3, 2, 6); R('#3a4a52', 6, 4, 3, 5); R('#3a4a52', 11, 3, 2, 6); R('#3a4a52', 15, 4, 3, 5); R('#3a4a52', 20, 3, 2, 6); R('#3a4a52', 24, 4, 2, 5); });
    C('mirror_frame', 32, 16, R => { R('#8a8a84', 0, 0, 32, 2); R('#8a8a84', 0, 14, 32, 2); R('#8a8a84', 0, 0, 2, 16); R('#8a8a84', 30, 0, 2, 16); R('#5a5a54', 0, 15, 32, 1); });
    CO('bsink', 16, 14, R => { R('rgba(0,0,0,0.3)', 3, 12, 10, 2); R('#e0e4e4', 1, 0, 14, 7); R('#b8c4c8', 3, 1, 10, 5); R('#ccc', 7, 0, 2, 2); R('#d0d4d4', 6, 7, 4, 6); });
    CO('cabinet', 14, 24, R => { R('rgba(0,0,0,0.3)', 1, 22, 12, 2); R('#d8d8d0', 0, 0, 14, 22); R('#b8b8b0', 6, 1, 1, 20); R('#999', 4, 10, 1, 3); R('#999', 8, 10, 1, 3); R('#a8a8a0', 0, 21, 14, 1); });
    CO('toilet', 14, 16, R => { R('rgba(0,0,0,0.3)', 2, 14, 10, 2); R('#e0e4e4', 2, 0, 10, 5); R('#c8cccc', 2, 4, 10, 1); R('#e8ecec', 3, 5, 8, 9); R('#a8b4b8', 5, 7, 4, 5); });
    const tub = (k, inner) => CO(k, 44, 22, R => { R('rgba(0,0,0,0.3)', 1, 20, 42, 2); R('#e0e4e4', 0, 0, 44, 20); R('#c8cccc', 0, 18, 44, 2); R(inner, 3, 3, 38, 13); R('#ccc', 38, 1, 3, 2); });
    tub('tub', '#a8b8c0'); tub('tub_dark', '#07090c');

    // bedroom
    CO('desk', 32, 22, R => { R('rgba(0,0,0,0.3)', 1, 20, 30, 2); R('#5a4030', 0, 8, 32, 6); R('#4a3020', 0, 14, 32, 7); R('#3a2418', 20, 15, 10, 5); R('#c9a84a', 24, 17, 2, 1); R('#c8c0a8', 4, 0, 14, 10); R('#1a2a20', 6, 1, 10, 7); R('#4a8a5a', 7, 2, 6, 1); R('#4a8a5a', 7, 4, 4, 1); R('#d8d0b8', 5, 10, 12, 3); });
    CO('desk_laptop', 32, 22, R => { R('rgba(0,0,0,0.3)', 1, 20, 30, 2); R('#e0e0dc', 0, 8, 32, 6); R('#c0c0bc', 0, 14, 32, 7); R('#9a9a9a', 6, 2, 14, 8); R('#1a2440', 7, 3, 12, 6); R('#b0b0b0', 5, 10, 16, 2); });
    CO('nightstand', 14, 14, R => { R('rgba(0,0,0,0.3)', 1, 12, 12, 2); R('#5a3c28', 0, 4, 14, 9); R('#4a3020', 1, 8, 12, 1); R('#c9a84a', 6, 10, 2, 1); R('#111', 4, 1, 5, 3); R('#3f3', 7, 2, 1, 1); });
    const bed = (k, lump) => CO(k, 30, 40, R => {
      R('rgba(0,0,0,0.3)', 1, 37, 28, 3); R('#4a3020', 0, 0, 30, 7); R('#3a2418', 0, 6, 30, 1);
      R('#c8c0b0', 1, 7, 28, 30); R('#e8e4dc', 5, 8, 20, 6); R('#5a6a8a', 1, 17, 28, 20); R('#6a7a9a', 1, 17, 28, 2); R('#4a3020', 0, 36, 30, 3);
      if (lump) { R('#2b2320', 11, 8, 8, 5); R('#4a5a7a', 6, 20, 18, 14); R('#6a7a9a', 8, 19, 14, 2); }
    });
    bed('bed', false); bed('bed_occupied', true);
    CO('heater', 16, 14, R => { R('rgba(0,0,0,0.3)', 1, 12, 14, 2); R('#8a8a80', 0, 0, 16, 12); R('#6a6a60', 0, 11, 16, 1); for (let i = 2; i < 14; i += 2) R('#4a4a40', i, 3, 1, 7); R('#ff9a30', 13, 1, 1, 1); });
    C('scorch', 16, 14, R => { R('rgba(10,8,6,0.55)', 1, 1, 14, 11); R('rgba(10,8,6,0.4)', 0, 3, 16, 7); [[2, 2], [13, 2], [2, 10], [13, 10]].forEach(([x, y]) => R('#000', x, y, 1, 1)); });
    CO('wardrobe', 30, 34, R => { R('rgba(0,0,0,0.3)', 1, 32, 28, 2); R('#5a3c28', 0, 0, 30, 32); R('#3a2418', 0, 0, 30, 3); R('#4a3020', 14, 3, 2, 29); R('#c9a84a', 12, 16, 1, 3); R('#c9a84a', 17, 16, 1, 3); R('#3a2418', 0, 31, 30, 1); });

    // storage closet
    C('closet_door', 16, 16, R => { R('#22160e', 0, 0, 16, 16); R('#6a4a30', 2, 0, 12, 16); R('#5a3c24', 4, 2, 8, 5); R('#c9a84a', 11, 8, 2, 2); R('#111', 11, 11, 1, 2); });
    C('closet_door_open', 16, 16, R => { R('#22160e', 0, 0, 16, 16); R('#060606', 2, 0, 12, 16); R('#6a4a30', 2, 0, 3, 16); });
    CO('boxes', 16, 16, R => { R('rgba(0,0,0,0.3)', 1, 14, 14, 2); R('#a07a4a', 1, 5, 14, 9); R('#8a6a3a', 1, 13, 14, 1); R('#c8b080', 1, 8, 14, 1); R('#b08a5a', 3, 0, 10, 6); R('#c8b080', 3, 2, 10, 1); R('#222', 5, 10, 6, 1); });
    CO('cshelf', 16, 24, R => { R('rgba(0,0,0,0.3)', 1, 22, 14, 2); R('#6a6a6a', 0, 0, 1, 23); R('#6a6a6a', 15, 0, 1, 23); for (let i = 0; i < 3; i++) R('#8a8a8a', 0, 6 + i * 7, 16, 1); R('#a03a2a', 2, 2, 4, 4); R('#3a5a8a', 9, 1, 4, 5); R('#c8c0a0', 3, 9, 5, 4); R('#7a7a3a', 10, 16, 4, 5); });
    CO('journals', 14, 10, R => { R('rgba(0,0,0,0.3)', 1, 8, 12, 2); const c = ['#3a2a2a', '#2a2a3a', '#3a3a2a', '#2a3a2a', '#4a2a2a']; for (let i = 0; i < 5; i++) { R(c[i], 1 + (i % 2), 6 - i * 1.4 | 0, 11, 2); R('#d8d0c0', 12 + (i % 2) - 1, 6 - i * 1.4 | 0, 1, 2); } });
    CO('shoebox', 14, 10, R => { R('rgba(0,0,0,0.3)', 1, 8, 12, 2); R('#d8d0c0', 0, 2, 14, 7); R('#e8e0d0', 0, 1, 14, 3); R('#a02020', 4, 5, 6, 2); });
    CO('mattress', 32, 16, R => { R('rgba(0,0,0,0.3)', 1, 14, 30, 2); R('#a89a80', 0, 0, 32, 14); for (let i = 2; i < 32; i += 4) R('#988a70', i, 0, 1, 14); R('#6a5a40', 9, 4, 12, 6); R('#5a4a30', 12, 5, 6, 3); });
    CO('note', 8, 6, R => { R('#e8e4d8', 0, 0, 8, 6); R('#888', 1, 1, 5, 1); R('#888', 1, 3, 6, 1); });
    C('postit', 4, 4, R => R('#e8d84a', 0, 0, 4, 4));

    // decals
    for (let i = 0; i < 3; i++) C('stain' + i, 16, 16, R => { const r = APT.rng(40 + i); for (let k = 0; k < 7; k++) ctxBlot(R, 2 + r() * 8, 2 + r() * 8, 'rgba(35,25,15,0.22)', 3 + r() * 4); });
    C('drip', 16, 16, R => { for (let k = 0; k < 4; k++) R('rgba(0,0,0,0.8)', 2 + k * 4, 0, 1, 4 + (k * 5) % 11); });
    C('crack', 16, 16, R => { let x = 2, y = 3; for (let k = 0; k < 14; k++) { R('rgba(0,0,0,0.5)', x, y, 1, 1); x += 1; y += (k % 3 === 0) ? 1 : (k % 4 === 0 ? -1 : 0); } });

    // lighting brushes & overlays
    C('glow', 128, 128, (R, ctx) => { const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); });
    C('softrect', 64, 64, (R, ctx) => {
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        const dx = Math.min(x, 63 - x) / 10, dy = Math.min(y, 63 - y) / 10;
        const a = Math.min(1, dx) * Math.min(1, dy);
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; ctx.fillRect(x, y, 1, 1);
      }
    });
    C('softshadow', 32, 16, (R, ctx) => { ctx.save(); ctx.scale(1, 0.5); const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.6, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32); ctx.restore(); });
    C('noise', 128, 128, R => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = Math.floor(Math.random() * 255); R(`rgb(${v},${v},${v})`, x, y, 1, 1); } });
    C('scan', 4, 4, R => { R('rgba(0,0,0,0.0)', 0, 0, 4, 4); R('rgba(0,0,0,1)', 0, 0, 4, 1); });
  }

  return { generate, drawMap, shade, pal, padded };
})();
