// Horror events. The director picks among eligible events based on hidden tension.
// trigger: 'tick' (random, gated by tension), 'enter' / 'leave' (room transitions, chance p)
// once: 'day' | 'game' | undefined. d = director context (see HorrorDirector.ctx)
APT.EVENTS = [
  { id: 'peripheral', trigger: 'tick', stages: [2, 4], w: 3, cd: 40, cond: d => d.stage > 2 || Math.random() < 0.4, run: d => d.scene.peripheral() },
  { id: 'flicker', trigger: 'tick', stages: [1, 5], w: 3, cd: 25, cond: d => d.ws.lights[d.room], run: d => d.scene.flicker(d.room, APT.rand(500, 1400)) },

  // EVENT 1 — the chair turns to face the wall after you leave the kitchen
  { id: 'chairTurn', trigger: 'leave', room: 'kitchen', stages: [2, 3], p: 1, once: 'day',
    cond: d => d.ws.chair === 'table' && d.scene.roomTime > 1.5 && (d.stage === 2 || d.ws.today.chairFixed),
    run: d => { d.ws.chair = 'wall'; d.scene.refreshObjects(); d.sfx('creak', d.scene.roomCenter('kitchen')); } },

  // EVENT 4 — three knocks at the front door; the corridor outside grows
  { id: 'knocks', trigger: 'tick', stages: [2, 4], w: 4, once: 'day', cond: d => d.distTo(d.layout.frontDoor) > 90,
    run: d => { d.sfx('knock3', Object.assign({ vol: 1.2 }, d.layout.frontDoor, { room: 'hall' })); d.ws.knocks++; d.ws.knocksUnseen++; d.thought('Three knocks. From the front door.', 2600, 1.4); } },

  // EVENT 5 — someone standing in the bedroom corner
  { id: 'bedFigure', trigger: 'enter', room: 'bed', stages: [2, 4], p: 0.65, once: 'day', cond: d => d.ws.dayCount >= 1 || d.stage > 2,
    run: d => d.scene.bedroomFigure() },

  // EVENT 6 (part) — the phone rings; it's your own number
  { id: 'phoneRing', trigger: 'tick', stages: [2, 4], w: 3, once: 'day', cond: d => d.room !== 'bed', run: d => d.scene.startRing() },

  { id: 'tvOn', trigger: 'tick', stages: [2, 4], w: 2, once: 'day', cond: d => !d.ws.tvOn && d.room !== 'living',
    run: d => { d.ws.tvOn = true; d.scene.refreshObjects(); d.sfx('staticBurst', Object.assign({}, d.layout.tvPos, { room: 'living' })); } },
  { id: 'radioOn', trigger: 'tick', stages: [3, 4], w: 2, once: 'day', cond: d => !d.ws.radioOn && d.room !== 'living',
    run: d => { d.ws.radioOn = true; d.scene.syncRadio(); d.scene.refreshObjects(); } },
  { id: 'furniture', trigger: 'tick', stages: [2, 4], w: 3, cd: 60, run: d => d.scene.moveFurniture() },
  { id: 'lightsOut', trigger: 'tick', stages: [3, 4], w: 3, cd: 50, cond: d => d.ws.lights[d.room] && d.room !== 'closet',
    run: d => { d.scene.flicker(d.room, 700); d.scene.time.delayedCall(700, () => { d.ws.lights[d.room] = false; d.scene.refreshObjects(); d.sfx('click'); }); } },
  { id: 'shadowPass', trigger: 'tick', stages: [3, 4], w: 3, cd: 45, cond: d => d.room === 'hall', run: d => d.scene.shadowPass() },
  { id: 'followSteps', trigger: 'tick', stages: [3, 4], w: 2, cd: 90, run: d => { d.scene.followUntil = d.scene.time.now / 1000 + 18; } },
  { id: 'silence', trigger: 'tick', stages: [2, 5], w: 2, cd: 120, run: d => { APT.audio.silence(APT.rand(9, 14)); d.director.boost = 25; } },
  { id: 'pulse', trigger: 'tick', stages: [3, 4], w: 2, cd: 40, run: d => { d.scene.pulse(d.stage === 4 ? 1.4 : 1); d.sfx('sting', { vol: 0.7 }); } },
  { id: 'whisper', trigger: 'tick', stages: [4, 4], w: 2, cd: 35, run: d => { d.sfx('whisper', { x: d.px + APT.rand(-30, 30), y: d.py + APT.rand(-20, 20), vol: 0.8 }); d.thought('...Eli...', 1800, 0.8); } },
  { id: 'breathing', trigger: 'tick', stages: [3, 4], w: 2, cd: 50, cond: d => !d.ws.lights[d.room], run: d => d.sfx('breath', { x: d.px - d.fx * 24, y: d.py - d.fy * 24, vol: 0.6 }) },
  { id: 'windowFace', trigger: 'tick', stages: [3, 3], w: 2, once: 'day', cond: d => d.room !== 'living', run: d => { d.ws.today.windowFace = true; d.scene.refreshObjects(); } },
  { id: 'wallKnock', trigger: 'tick', stages: [4, 4], w: 2, cd: 40, run: d => d.sfx('knock3', { x: d.px + APT.pick([-60, 60]), y: d.py, muffle: true, vol: 0.9 }) },
  { id: 'crying', trigger: 'tick', stages: [5, 5], w: 3, cd: 60, cond: d => d.room !== 'bed', run: d => d.sfx('voices', Object.assign({ vol: 0.5 }, d.scene.roomCenter('bed'), { room: 'bed' })) },
  { id: 'warpDoor', trigger: 'enter', room: '*', stages: [4, 4], p: 0.45, cooldown: 6, cond: d => d.scene.lastRoom === 'hall', run: d => d.scene.warp() }
];

// Ambient sounds (not "events"): chosen every few seconds, never all at once.
APT.AMBIENT = [
  { n: 'pipe', stages: [1, 5], w: 3, at: 'wall' },
  { n: 'creak', stages: [1, 5], w: 3, at: 'room' },
  { n: 'distantSteps', stages: [1, 3], w: 2, at: 'above' },
  { n: 'distantSteps', stages: [3, 4], w: 2, at: 'room' },
  { n: 'voices', stages: [2, 4], w: 2, at: 'neighbor' },
  { n: 'knock3', stages: [2, 3], w: 1, at: 'neighbor', vol: 0.5 },
  { n: 'breath', stages: [4, 4], w: 1, at: 'near', vol: 0.4 },
  { n: 'heartbeat', stages: [4, 4], w: 1, at: 'self', vol: 0.5 }
];
