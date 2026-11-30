// Apartment + building-corridor layouts. Layout depends on the world stage (the apartment changes).
// Grid cells hold a room id (floor) or '' (wall). Objects are positioned in world pixels.
(function () {
  const T = 16, px = t => t * T;

  function makeGrid(w, h) { const g = []; for (let y = 0; y < h; y++) g.push(new Array(w).fill('')); return g; }

  APT.buildLayout = function (stage, ws) {
    const e = [0, 0, 0, 10, 16, 0][stage];          // hallway extension (the hallway grows)
    const w = 36 + e, h = 24, grid = makeGrid(w, h), rooms = {};
    const fill = (id, x, y, rw, rh) => { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) grid[j][i] = id; };
    const room = (id, name, x, y, rw, rh, light, surf, entry) => { rooms[id] = { id, name, x, y, w: rw, h: rh, light, surf, entry }; fill(id, x, y, rw, rh); };
    const k0 = 24 + e, c0 = 29 + e;

    room('hall', 'Hallway', 5, 11, 29 + e, 2, 'warm', 'wood', { x: 40, y: 142 });
    fill('hall', 1, 8, 4, 6); rooms.hall.extra = [{ x: 1, y: 8, w: 4, h: 6 }];
    room('living', 'Living Room', 6, 2, 17, 8, 'warm', 'wood', { x: 192, y: 154 }); fill('living', 11, 10, 2, 1);
    room('kitchen', 'Kitchen', k0, 3, 10, 7, 'fluor', 'tile', { x: px(k0 + 5), y: 154 }); fill('kitchen', k0 + 4, 10, 2, 1);
    room('bath', 'Bathroom', 6, 14, 6, 7, 'fluor', 'tile', { x: 152, y: 238 }); fill('bath', 9, 13, 1, 1);
    room('bed', 'Bedroom', 13, 14, 10, 8, 'warm', 'carpet', { x: 256, y: 238 }); fill('bed', 15, 13, 2, 1);
    room('closet', 'Storage Closet', c0, 14, 5, 4, 'bulb', 'concrete', { x: px(c0 + 2) + 8, y: 238 }); fill('closet', c0 + 2, 13, 1, 1);
    if (stage === 3 || stage === 4) { room('hidden', '???', 25, 4, 7, 6, 'none', 'concrete', { x: px(28) + 8, y: 154 }); fill('hidden', 28, 10, 1, 1); }

    const O = [];
    const add = o => { O.push(o); return o; };
    const sw = (room, tx, ty) => add({ id: 'switch_' + room, key: 'switch', room, label: 'Light Switch', tex: w2 => w2.lights[room] ? 'switch_on' : 'switch_off', x: px(tx) + 5, y: px(ty) + 4, wall: true, ipt: [px(tx) + 8, px(ty + 1) + 4] });
    const S5 = stage === 5, S4 = stage === 4;

    // ---- hallway / foyer ----
    add({ id: 'frontdoor', key: 'frontdoor', label: 'Front Door', tex: S4 ? 'door_front_dark' : 'door_front', x: px(2), y: px(7) - 12, wall: true, ipt: [px(2) + 8, px(8) + 4] });
    add({ id: 'mat', tex: 'mat', x: px(2), y: px(8) + 2, decal: true });
    add({ id: 'coatrack', key: 'coatrack', label: 'Coat Rack', tex: S5 ? 'coatrack_y' : 'coatrack', x: px(4), y: px(8) - 14, solid: [5, 22, 7, 6] });
    sw('hall', 6, 10);
    add({ id: 'photo1', key: 'photo1', label: 'Family Photograph', tex: w2 => S4 ? 'photo_blank' : S5 ? 'photo_mara' : 'photo_' + w2.photo1, x: px(8) + 2, y: px(10) + 3, wall: true, ipt: [px(8) + 8, px(11) + 4] });
    add({ id: 'clock', key: 'clock', label: 'Clock', tex: S5 ? 'clock_digital' : 'clock', x: px(14) + 3, y: px(10) + 3, wall: true, ipt: [px(14) + 8, px(11) + 4] });
    for (let x = 24; x < 24 + e; x += 3) {
      if (x === 28 || x === 27 || x === 29) continue;
      add({ id: 'photoExt' + x, key: 'photoExt', label: 'Photograph', tex: S4 ? 'photo_blank' : 'photo_strangers', x: px(x) + 2, y: px(10) + 3, wall: true, ipt: [px(x) + 8, px(11) + 4] });
    }

    // ---- hidden room (only exists while the apartment is wrong) ----
    if (rooms.hidden) {
      add({ id: 'mattress', key: 'mattress', label: 'Mattress', tex: 'mattress', x: px(26), y: px(6), solid: [0, 2, 32, 12] });
      add({ id: 'heater_old', key: 'heaterOld', label: 'Gas Heater', tex: 'heater', x: px(31), y: px(4), solid: [1, 4, 14, 10] });
      add({ id: 'calendar_old', key: 'calendarOld', label: 'Calendar', tex: 'calendar_old', x: px(27) + 3, y: px(3) + 2, wall: true, ipt: [px(27) + 8, px(4) + 4] });
      add({ id: 'lastnote', key: 'lastNote', label: 'Note', tex: 'note', x: px(29) + 4, y: px(8) + 6, ipt: [px(29) + 8, px(8) + 10] });
    }

    // ---- living room ----
    sw('living', 7, 1);
    add({ id: 'window1', key: 'window', label: 'Window', tex: w2 => (stage === 3 && w2.today.windowFace) ? 'window_face' : 'window', x: px(11) + 1, y: px(1) + 2, wall: true, ipt: [px(11) + 8, px(2) + 4] });
    add({ id: 'window2', key: 'window', label: 'Window', tex: 'window', x: px(19) + 1, y: px(1) + 2, wall: true, ipt: [px(19) + 8, px(2) + 4] });
    add({ id: 'photo2', key: 'photo2', label: 'Photograph', tex: ['', 'photo_grad1', 'photo_grad2', 'photo_grad3', 'photo_blank', 'photo_gradm'][stage], x: px(17) + 2, y: px(1) + 3, wall: true, ipt: [px(17) + 8, px(2) + 4] });
    if (stage <= 2) add({ id: 'shelf', key: 'shelf', label: 'Bookshelf', tex: 'shelf', x: px(8), y: px(2) - 12, solid: [0, 16, 32, 12] });
    else add({ id: 'outline', key: 'outline', label: 'Dust Outline', tex: 'outline', x: px(8), y: px(2) - 12, decal: true, ipt: [px(9), px(2) + 8] });
    add({ id: 'rug', tex: 'rug', x: px(11), y: px(4) + 4, decal: true });
    add({ id: 'tv', key: 'tv', label: 'Television', tex: w2 => S5 ? 'tv_modern' : (w2.tvOn ? 'tv_on' : 'tv_off'), x: px(13), y: px(2) - 6, solid: [0, 12, 32, 12], tvScreen: true });
    if (stage <= 2) add({ id: 'ctable', key: 'ctable', label: 'Coffee Table', tex: 'ctable', x: px(13), y: px(5) + 2, solid: [0, 3, 32, 10] });
    if (S4) {
      [13, 15, 17, 19].forEach(cx => [5, 7].forEach(cy => add({ id: `nchair${cx}_${cy}`, key: 'chairs', label: 'Chair', tex: 'chair_up', x: px(cx), y: px(cy), solid: [3, 8, 10, 6] })));
    } else {
      add({ id: 'couch', key: 'couch', label: 'Couch', tex: S5 ? 'couch_grey' : 'couch', x: px(12), y: px(7), solid: [0, 4, 48, 16] });
    }
    add({ id: 'radio', key: 'radio', label: 'Radio', tex: w2 => w2.radioOn ? 'radio_on' : 'radio', x: px(21), y: px(2) - 6, solid: [1, 12, 14, 9] });
    add({ id: 'plant', key: 'plant', label: 'Plant', tex: 'plant', x: px(22), y: px(8) - 6, movable: [[0, 0], [-16, -64], [-240, 0], [-64, 16]] });
    if (stage <= 2) add({ id: 'lamp', key: 'lamp', label: 'Floor Lamp', tex: 'lamp', x: px(10) + 2, y: px(6) - 12, movable: [[0, 0], [176, 16], [-48, -16]] });
    if (S5) add({ id: 'wallcam1', key: 'wallcam', label: 'Camera', tex: 'wallcam', x: px(22) + 5, y: px(1) + 5, wall: true, ipt: [px(22) + 8, px(2) + 4] });

    // ---- kitchen ----
    add({ id: 'fridge', key: 'fridge', label: 'Refrigerator', tex: S4 ? 'fridge_open' : 'fridge', x: px(k0), y: px(3) - 14, solid: [0, 17, 16, 12] });
    add({ id: 'coffee', key: 'coffee', label: 'Coffee Maker', tex: 'counter_coffee', x: px(k0 + 1), y: px(3) - 6, solid: [0, 9, 16, 12] });
    add({ id: 'counter1', key: 'counter', label: 'Counter', tex: 'counter', x: px(k0 + 2), y: px(3) - 6, solid: [0, 9, 16, 12] });
    add({ id: 'ksink', key: 'ksink', label: 'Sink', tex: 'counter_sink', x: px(k0 + 3), y: px(3) - 6, solid: [0, 9, 16, 12] });
    add({ id: 'stove', key: 'stove', label: 'Stove', tex: 'stove', x: px(k0 + 4), y: px(3) - 6, solid: [0, 9, 16, 12] });
    add({ id: 'counter2', key: 'counter', label: 'Counter', tex: 'counter', x: px(k0 + 5), y: px(3) - 6, solid: [0, 9, 16, 12] });
    add({ id: 'calendar', key: 'calendar', label: 'Calendar', tex: 'calendar', x: px(k0 + 7) + 3, y: px(2) + 2, wall: true, ipt: [px(k0 + 7) + 8, px(3) + 4] });
    sw('kitchen', k0 + 9, 2);
    add({ id: 'ktable', key: 'ktable', label: 'Kitchen Table', tex: 'ktable', x: px(k0 + 4), y: px(6), solid: [0, 5, 32, 13] });
    add({ id: 'chairT', key: 'chair', label: 'Chair', tex: w2 => w2.chair === 'tied' ? 'chair_tied' : 'chair_up', visible: w2 => w2.chair === 'table' || w2.chair === 'tied', x: px(k0 + 4) + 8, y: px(7) + 5, solid: [3, 9, 10, 6] });
    add({ id: 'chairW', key: 'chair', label: 'Chair', tex: 'chair_right', visible: w2 => w2.chair === 'wall', x: px(k0 + 9), y: px(6), solid: [3, 8, 10, 6] });
    if (S4) {
      add({ id: 'kchair2', key: 'chairs', label: 'Chair', tex: 'chair_left', x: px(k0), y: px(7), solid: [3, 8, 10, 6] });
      add({ id: 'kchair3', key: 'chairs', label: 'Chair', tex: 'chair_up', x: px(k0 + 7), y: px(4), solid: [3, 8, 10, 6] });
    }
    if (S5) add({ id: 'postit1', tex: 'postit', x: px(k0) + 5, y: px(3) - 4, decal: true, depth: 10000 });

    // ---- bathroom ----
    add({ id: 'mirror', key: 'mirror', label: 'Mirror', tex: S4 && ws.seen.mirrorText ? 'mirror_fog' : 'mirror', x: 98, y: px(13) + 2, wall: true, depth: 1, ipt: [112, px(14) + 18] });
    add({ id: 'mirrorframe', tex: 'mirror_frame', x: 96, y: px(13), decal: true, depth: 3 });
    add({ id: 'bsink', key: 'bsink', label: 'Sink', tex: 'bsink', x: 104, y: px(14) - 2, solid: [2, 4, 12, 9] });
    sw('bath', 10, 13);
    add({ id: 'cabinet', key: 'cabinet', label: 'Medicine Cabinet', tex: 'cabinet', x: px(11) + 1, y: px(14) - 10, solid: [0, 14, 14, 10] });
    add({ id: 'toilet', key: 'toilet', label: 'Toilet', tex: 'toilet', x: px(6) + 1, y: px(16), solid: [1, 5, 12, 10] });
    add({ id: 'tub', key: 'tub', label: 'Bathtub', tex: stage >= 3 && stage <= 4 ? 'tub_dark' : 'tub', x: px(6) + 2, y: px(19) - 6, solid: [0, 3, 44, 18] });

    // ---- bedroom ----
    sw('bed', 14, 13);
    add({ id: 'desk', key: 'computer', label: 'Computer', tex: S5 ? 'desk_laptop' : 'desk', x: px(17), y: px(14) - 6, solid: [0, 9, 32, 12] });
    add({ id: 'nightstand', key: 'phone', label: 'Phone', tex: 'nightstand', x: px(19) + 1, y: px(14) - 2, solid: [0, 4, 14, 9], ipt: [px(19) + 8, px(15) + 6] });
    add({ id: 'bed', key: 'bed', label: 'Bed', tex: S4 ? 'bed_occupied' : 'bed', x: px(20) + 1, y: px(14) - 6, solid: [0, 6, 30, 33], ipt: [px(19) + 12, px(16) + 4] });
    add({ id: 'heater', key: 'heater', label: S5 ? 'Floor' : 'Gas Heater', tex: S5 ? 'scorch' : 'heater', x: px(22), y: px(18), solid: S5 ? null : [1, 4, 14, 9], decal: S5, ipt: [px(21) + 6, px(18) + 10] });
    add({ id: 'wardrobe', key: 'wardrobe', label: 'Wardrobe', tex: 'wardrobe', x: px(13) + 1, y: px(20) - 12, solid: [0, 15, 30, 18] });
    add({ id: 'bedrug', tex: 'rug_small', x: px(16), y: px(17), decal: true });
    if (S5) {
      add({ id: 'wallcam2', key: 'wallcam', label: 'Camera', tex: 'wallcam', x: px(22) + 5, y: px(13) + 5, wall: true, ipt: [px(22) + 8, px(14) + 4] });
      add({ id: 'mara', key: 'mara', label: '...', tex: 'mara', x: px(13) + 2, y: px(16) - 4, solid: [2, 10, 12, 6], npc: true });
    }

    // ---- storage closet ----
    add({ id: 'closetdoor', key: 'closetdoor', label: 'Storage Closet', tex: w2 => w2.closetOpen ? 'closet_door_open' : 'closet_door', x: px(c0 + 2), y: px(13), solid: w2 => w2.closetOpen ? null : [0, 0, 16, 16], depth: 2, ipt: w2 => w2.closetOpen ? null : [px(c0 + 2) + 8, px(13) - 3] });
    sw('closet', c0 + 1, 13);
    add({ id: 'boxes1', key: 'boxes', label: 'Boxes', tex: 'boxes', x: px(c0), y: px(16), solid: [1, 6, 14, 9] });
    add({ id: 'boxes2', key: 'boxes', label: 'Boxes', tex: 'boxes', x: px(c0 + 4), y: px(16), solid: [1, 6, 14, 9] });
    add({ id: 'cshelf', key: 'cshelf', label: 'Shelf', tex: 'cshelf', x: px(c0 + 4), y: px(14) - 8, solid: [0, 12, 16, 11] });
    if (stage >= 3) add({ id: 'journals', key: 'journals', label: 'Notebooks', tex: 'journals', x: px(c0 + 1) + 1, y: px(16) + 4, solid: [1, 3, 12, 6] });
    if (S5) add({ id: 'truthbox', key: 'truthbox', label: 'Shoebox', tex: 'shoebox', x: px(c0 + 2) + 1, y: px(16) + 4, solid: [1, 3, 12, 6] });

    return {
      kind: 'apartment', w, h, grid, rooms, objects: O, ext: e,
      spawnBed: { x: px(19) + 8, y: px(17) + 4 },
      spawnDoor: { x: px(2) + 8, y: px(8) + 14 },
      mirror: { x: 98, y: px(13) + 2, w: 28, h: 12 },
      frontDoor: { x: px(2) + 8, y: px(8) },
      figureCorner: { x: px(22) - 3, y: px(21) + 14 },
      tvPos: { x: px(14), y: px(2) + 2 },
      photoPt: { x: px(8) + 8, y: px(11) + 4 }
    };
  };

  APT.buildCorridor = function (stage, ws) {
    const k = Math.min(ws.knocks, 4);
    const L = stage <= 2 ? 20 + 12 * k : stage === 3 ? 46 + 10 * k : stage === 4 ? 120 : 26;
    const w = L + 6, h = 9, grid = makeGrid(w, h);
    for (let y = 3; y <= 5; y++) for (let x = 1; x <= L + 4; x++) grid[y][x] = 'corr';
    const rooms = { corr: { id: 'corr', name: 'Building Hallway', x: 1, y: 3, w: L + 4, h: 3, light: 'tube', surf: 'carpet' } };
    const O = [];
    const names = ['4B', '4A', '4C', '4D', '4E', '4F', '4G', '4H'];
    let i = 0;
    for (let dx = 3; dx < L; dx += 7, i++) {
      const label = stage === 3 || stage === 4 ? '4B' : (names[i] || '4?');
      O.push({ id: 'door' + i, key: 'aptdoor', label: 'Door ' + label, tex: 'door_apt', x: px(dx), y: px(2) - 12, wall: true, ipt: [px(dx) + 8, px(3) + 4], data: { label, home: i === 0 } });
      O.push({ id: 'plate' + i, tex: 'plate_' + label, x: px(dx) + 3, y: px(2) - 10, decal: true, depth: 5 });
    }
    O.push({ id: 'notice', key: 'notice', label: 'Notice Board', tex: 'notice', x: px(6) + 2, y: px(2) + 2, wall: true, ipt: [px(6) + 8, px(3) + 4] });
    O.push({ id: 'stairs', key: 'stairs', label: 'Stairwell', tex: stage >= 4 ? 'stair_open' : 'stair_chained', x: px(L + 3), y: px(2) - 12, wall: true, ipt: [px(L + 3) + 8, px(3) + 4] });
    O.push({ id: 'exit', tex: stage >= 4 ? 'exit_on' : 'exit_off', x: px(L + 3) - 1, y: px(1) - 2, decal: true, depth: 5 });
    const lights = [];
    for (let x = 2; x <= L + 3; x += 6) {
      lights.push({ x: px(x) + 8, y: px(4), dead: false });
      O.push({ id: 'tube' + x, tex: 'tube', x: px(x) + 1, y: px(2) + 1, decal: true, depth: 4, tube: lights.length - 1 });
    }
    return { kind: 'corridor', w, h, grid, rooms, objects: O, lights, L, spawn: { x: px(3) + 8, y: px(3) + 12 }, exitX: px(L + 3) };
  };
})();
