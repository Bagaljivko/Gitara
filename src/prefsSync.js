// v2.5.81: podešavanja vežbi i metronoma (čuvaju se u localStorage) idu na sve uređaje.
// Ranije su išla samo u rezervnu kopiju. Jedan sinhronizovan zapis 'lsPrefs' { v: { ključ: vrednost } }.
// Spajanje: šta je promenjeno na ovom uređaju od poslednjeg slanja (marli-prefs-base) ostaje i šalje se;
// sve ostalo prima vrednost sa drugih uređaja. Saveti, ture, kalibracija i navigacija ostaju samo na uređaju.
import { settings, events } from './db.js';

const KEY = 'lsPrefs', BASE = 'marli-prefs-base';
export const PREF_EXACT = ['gitara-pr-promena', 'gitara-pr-sluh-mode', 'gitara-pr-lovac-chords', 'gitara-pr-lovac-range', 'gitara-pr-lovac-what', 'gitara-pr-pauk-start',
  'gitara-pr-pesma-per', 'gitara-pr-skale-sel', 'gitara-pr-ritam-stil', 'gitara-bare-ch', 'gitara-bare-st', 'gitara-dict-root', 'gitara-dict-q',
  'gitara-rh-countin', 'gitara-rh-custom', 'gitara-rh-pattern', 'gitara-rh-prog', 'gitara-rh-sub', 'gitara-rh-gap', 'gitara-rh-gap-last', 'gitara-rh-trainer', 'gitara-rh-drums', 'gitara-rh-mute',
  'gitara-notenames', 'marli-chips', 'marli-chip-mp', 'marli-grips', 'marli-level', 'marli-ov-range', 'marli-kid'];
export const PREF_PREFIX = ['gitara-pr-level-', 'gitara-pr-speed-', 'gitara-pr-grad-'];
export const isSyncedPref = (k) => PREF_EXACT.includes(k) || PREF_PREFIX.some((p) => k.startsWith(p) && /^[\w-]{1,60}$/.test(k));
const ok = (v) => typeof v === 'string' && v.length <= 4000;

/** Čisto spajanje (testira se): local i base su ovaj uređaj, remote je sinhronizovano. Vraća { merged, apply, push }. */
export function mergePrefs(local, base, remote) {
  const merged = {}, apply = {};
  const keys = new Set([...Object.keys(local), ...Object.keys(base), ...Object.keys(remote)].filter(isSyncedPref));
  for (const k of keys) {
    const l = local[k], b = base[k], r = remote[k];
    if (l !== undefined && l !== b) merged[k] = l; // promenjeno ovde
    else if (ok(r)) { merged[k] = r; if (r !== l) apply[k] = r; }
    else if (l !== undefined) merged[k] = l;
  }
  const push = JSON.stringify(Object.entries(merged).sort()) !== JSON.stringify(Object.entries(remote).filter(([k]) => isSyncedPref(k)).sort());
  return { merged, apply, push };
}

const ls = () => { try { return localStorage; } catch { return null; } };
function readLocal() { const s = ls(), o = {}; if (!s) return o; for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && isSyncedPref(k)) o[k] = s.getItem(k); } return o; }
let busy = false;
export async function syncPrefs() {
  const s = ls(); if (!s || busy) return; busy = true;
  try {
    let base = {}; try { base = JSON.parse(s.getItem(BASE) || '{}') || {}; } catch {}
    const remote = ((await settings.get(KEY, null)) || {}).v || {};
    const { merged, apply, push } = mergePrefs(readLocal(), base, remote);
    for (const [k, v] of Object.entries(apply)) s.setItem(k, v);
    if (push) await settings.set(KEY, { v: merged });
    s.setItem(BASE, JSON.stringify(merged));
  } catch {} finally { busy = false; }
}
let started = false;
export function startPrefsSync() {
  if (started) return; started = true;
  setTimeout(syncPrefs, 4000);
  setInterval(syncPrefs, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncPrefs(); });
  events.addEventListener('settings-changed', (e) => { if (e.detail === KEY) setTimeout(syncPrefs, 300); });
}
