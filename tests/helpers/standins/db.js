// Lažni db.js: podešavanja i pesme u memoriji.
export const store = new Map();
export const songList = [];
export const settings = {
  async get(k, def) { return store.has(k) ? structuredClone(store.get(k)) : def; },
  async set(k, v) { store.set(k, structuredClone(v)); },
  async del(k) { store.delete(k); },
  async keys() { return [...store.keys()]; },
};
export const songs = { async all() { return structuredClone(songList); } };
export let keySync = true;
export async function setKeySync(on) { keySync = !!on; }
export function reset() { store.clear(); songList.length = 0; keySync = true; }
// sinhronizacioni meta podaci: koliko stavki čeka slanje (test zadaje funkciju)
export const syncMeta = { pendingFn: async () => 0, async pending() { return this.pendingFn(); } };
export const events = new EventTarget(); // drive.js / songSync.js (v2.5.90 test potpunosti kopije)
export const newSongId = () => 's' + Math.random().toString(36).slice(2, 10);
