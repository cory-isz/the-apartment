// localStorage persistence: save game, meta progress (endings / loops), settings.
APT.Save = {
  KEY: 'theApartment.save.v1',
  META: 'theApartment.meta.v1',
  SET: 'theApartment.settings.v1',
  _get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  _set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  hasSave() { return !!this._get(this.KEY); },
  save(ws) { return this._set(this.KEY, ws.serialize()); },
  load() { return this._get(this.KEY); },
  clear() { try { localStorage.removeItem(this.KEY); } catch (e) { /* ignore */ } },
  meta() { return Object.assign({ endings: [], loops: 0 }, this._get(this.META) || {}); },
  setMeta(m) { this._set(this.META, m); },
  settings() { return Object.assign({ volume: 0.8, brightness: 0, distortion: true, textSpeed: 1 }, this._get(this.SET) || {}); },
  setSettings(s) { this._set(this.SET, s); }
};
APT.settings = APT.Save.settings();
