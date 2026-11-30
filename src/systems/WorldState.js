// The persistent state of the apartment and the player's discoveries.
APT.WorldState = class {
  constructor() { this.reset(); }

  static defaultLights(stage) {
    const L = { living: true, kitchen: true, bath: true, bed: false, hall: true, closet: false, hidden: false };
    if (stage === 3) { L.hall = false; L.bath = false; }
    if (stage === 4) { for (const k in L) L[k] = false; L.bed = true; }
    if (stage === 5) { for (const k in L) L[k] = true; L.hidden = false; }
    return L;
  }

  reset() {
    const meta = APT.Save.meta();
    for (const k of Object.keys(this)) delete this[k];
    Object.assign(this, {
      v: 1, day: 1, stage: 1, loop: meta.loops || 0,
      routine: { coffee: false, tv: false, phone: false },
      dayCount: 0, today: {}, seen: {}, flags: {},
      lights: APT.WorldState.defaultLights(1),
      chair: 'table', photo1: 'family', moved: {},
      knocks: 0, knocksUnseen: 0,
      truth: {}, loopClues: {}, knowsTruth: false,
      inventory: [], notes: [],
      closetOpen: false, tvOn: false, radioOn: false,
      scene: 'ApartmentScene', pos: null, playTime: 0
    });
  }

  serialize() { return JSON.parse(JSON.stringify(this)); }
  load(o) { this.reset(); Object.assign(this, JSON.parse(JSON.stringify(o))); }

  get truthCount() { return Object.keys(this.truth).length; }
  get loopCount() { return Object.keys(this.loopClues).length; }
  get routineDone() { return this.routine.coffee && this.routine.tv && this.routine.phone; }

  canSleep() { return this.stage === 1 ? this.routineDone : this.dayCount >= 3; }

  hasItem(id) { return this.inventory.some(i => i.id === id); }
  addItem(id, name) { if (!this.hasItem(id)) this.inventory.push({ id, name }); }

  addNote(title, text, odd) {
    if (this.notes.some(n => n.title === title)) return false;
    this.notes.push({ title, text, odd: !!odd, day: this.day });
    return true;
  }

  nextDay() {
    this.day += 1;
    this.stage = Math.min(5, this.day);
    this.routine = { coffee: false, tv: false, phone: false };
    this.dayCount = 0; this.today = {};
    this.lights = APT.WorldState.defaultLights(this.stage);
    this.tvOn = false; this.radioOn = false;
    this.knocksUnseen = 0;
    this.scene = 'ApartmentScene'; this.pos = null;
    if (this.stage >= 3) this.closetOpen = true;
    if (this.stage === 3 && this.chair === 'table') this.chair = 'wall';
    if (this.stage === 5) { this.chair = 'tied'; this.moved = {}; }
    if (this.stage === 3) this.addNote('(not my handwriting)', "don't trust the hallway. count the doors.", true);
    if (this.stage === 4) this.addNote('(not my handwriting)', "i'm still here i'm still here i'm still here i'm still here", true);
    if (this.stage === 5) this.addNote('(not my handwriting)', 'Please leave. Whoever you are. Please. — M', true);
  }
};
