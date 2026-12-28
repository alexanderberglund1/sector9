// builds zombie body meshes off the main thread (see buildZombieData in body.js)
import { buildZombieData, dataTransfers } from './body.js';
self.onmessage = (e) => {
  try { const d = buildZombieData(e.data); self.postMessage({ ok: true, d }, dataTransfers(d)); }
  catch (err) { self.postMessage({ ok: false, name: e.data, err: String(err?.message || err) }); }
};
