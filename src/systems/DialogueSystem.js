// Builds the context object passed to dialogue functions and runs an interaction.
APT.Dialogue = {
  ctx(scene, obj) {
    const ws = APT.world;
    const c = {
      ws, scene, obj, stage: ws.stage,
      once: k => { if (ws.seen[k]) return false; ws.seen[k] = true; return true; },
      today: k => { if (ws.today[k]) return false; ws.today[k] = true; return true; },
      note: (t, x, odd) => { if (ws.addNote(t, x, odd)) c.after(() => APT.ui.thought('(journal updated)', 1800)); },
      truth: (id, t, x) => {
        ws.truth[id] = true; c.note(t, x);
        if (!ws.knowsTruth && ws.truthCount >= 4) {
          ws.knowsTruth = true;
          c.after(() => APT.ui.thought('Something settles in you, cold and heavy. You understand now.', 4000));
        }
      },
      loopc: (id, t, x) => { ws.loopClues[id] = true; c.note(t, x); },
      after: fn => APT.ui.after(fn),
      sfx: (n, o) => {
        const base = obj ? { x: obj.x + obj.sprite.width / 2, y: obj.y + obj.sprite.height, room: scene.roomAt(obj.x + 8, obj.y + obj.sprite.height + 4) } : {};
        APT.audio.play(n, Object.assign(base, o || {}));
      }
    };
    return c;
  },

  interact(scene, obj) {
    const ws = APT.world;
    const fn = APT.DIALOGUE[obj.def.key];
    if (!fn || !APT.uiReady() || scene.transitioning) return;
    if (!ws.today['i_' + obj.def.key]) { ws.today['i_' + obj.def.key] = true; ws.dayCount++; }
    const c = APT.Dialogue.ctx(scene, obj);
    const lines = fn(c) || [];
    APT.ui.say(lines, () => scene.refreshObjects());
  }
};
