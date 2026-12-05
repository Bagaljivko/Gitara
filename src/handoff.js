// v2.5.90: prelazak na novu adresu (Cloudflare Pages). Svaka adresa ima svoje podatke u pregledaču, pa se sve sa
// stare adrese prenosi kakvo jeste (ista baza, isti uređaj za sinhronizaciju, ista prijava) i proverava se broj po vrsti.
// Bez uvoza: isti fajl koristi i predaja.html na staroj adresi (a na dan prelaska i stranica za preusmeravanje).
const T = (typeof navigator !== 'undefined' && navigator.webdriver && globalThis.__marliHandoff) || {}; // samo testovi (dve lokalne adrese)
export const OLD = T.old || 'https://bagaljivko.github.io';
export const NEW = T.new || 'https://marli-3jc.pages.dev';
export const STORES = ['songs', 'settings', 'lib', 'deleted', 'sync', 'syncState', 'versions'];
export const MOVED = 'marli-moved-to', MOVING = 'marli-moving';
const SKIP_LS = new Set([MOVED, MOVING, 'marli-received']);

const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = (t) => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort')); });

/** Sve iz baze: { ime: [[ključ, vrednost], …] } (redosled ključeva = redosled vrednosti). */
export async function readAll(db) {
  const names = STORES.filter((n) => db.objectStoreNames.contains(n));
  if (!names.length) return {};
  const t = db.transaction(names, 'readonly'), out = {};
  await Promise.all(names.map(async (n) => { const s = t.objectStore(n); const [k, v] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]); out[n] = k.map((key, i) => [key, v[i]]); }));
  return out;
}
export function readLocal() {
  const ls = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && !SKIP_LS.has(k)) ls[k] = localStorage.getItem(k); } } catch {}
  return ls;
}
export async function pack(db, ver = '') {
  return { app: 'marli', type: 'raw', v: 1, from: location.origin, ver, at: Date.now(), stores: await readAll(db), ls: readLocal() };
}

// ---- brojevi: isti proračun na obe strane (šta je poslato / šta je stiglo) ----
const setVal = (p, k) => { const e = (p.stores.settings || []).find((x) => x[0] === k); return e ? e[1] : undefined; };
/** Za ekran: pesme (bez primera), liste i folderi, učenici, podešavanja, sve stavke ukupno. */
export function counts(p) {
  const st = p.stores || {}, n = (k) => { const v = setVal(p, k); return Array.isArray(v) ? v.length : 0; };
  return {
    songs: (st.songs || []).filter((x) => x[1] && !x[1].demo).length,
    lists: n('setlists') + n('folders') + n('courses'),
    students: n('students'),
    settings: (st.settings || []).length,
    all: STORES.reduce((c, s) => c + (st[s] || []).length, 0) + Object.keys(p.ls || {}).length,
  };
}
/** Prazna adresa: nema pesama ni ičega za sinhronizaciju osim podešavanja (jezik…), nema naloga ni nastave. */
export function isEmpty(p) {
  const c = counts(p), cfg = setVal(p, 'syncCfg') || {}, drv = setVal(p, 'drive') || {}, tc = setVal(p, 'teacher') || {};
  const used = (p.stores.sync || []).some(([k]) => !String(k).startsWith('pref:')); // svaka prava izmena (vežbe, snimci, ključ…) ima stavku
  return !c.songs && !c.lists && !c.students && !used && !cfg.id && !cfg.on && !drv.connected && !tc.on && !setVal(p, 'myTeacher');
}
export const syncOn = (p) => !!(setVal(p, 'syncCfg') || {}).on;

// ---- upis ----
const keyOf = (s, k, v) => (s.keyPath ? s.put(v) : s.put(v, k));
async function writeStores(db, stores) {
  const names = STORES.filter((n) => db.objectStoreNames.contains(n)), t = db.transaction(names, 'readwrite');
  for (const n of names) { const s = t.objectStore(n); s.clear(); for (const [k, v] of stores[n] || []) keyOf(s, k, v); }
  await done(t);
}
// Kopija na novoj adresi je NOV uređaj za sinhronizaciju (isti podaci): ne sme da piše u fajlove stare adrese — ako stara
// adresa ikad ponovo radi (prekinut prelazak, isti fajl vraćen dvaput), dva uređaja sa istim imenom brišu jedan drugom izmene.
export const OWN_STATE = ['snapFile', 'snapFiles', 'snapAt', 'sinceSnap'];
export const freshRow = (m) => { const { own, mine, ...r } = m || {}; return r; };
export function fresh(p) {
  const st = p.stores || {};
  return { ...p, stores: { ...st, sync: (st.sync || []).map(([k, v]) => [k, freshRow(v)]), syncState: (st.syncState || []).filter(([k]) => !OWN_STATE.includes(String(k))) },
    ls: { ...(p.ls || {}), 'gitara-node': Math.random().toString(36).slice(2, 10) } };
}
/** Prazna adresa: tačna kopija (sve se briše pa upisuje; pre toga fresh()). Vraća { ls: prethodne vrednosti } za vraćanje. */
export async function writeClone(db, p) {
  await writeStores(db, p.stores);
  return { ls: writeLocal(p.ls, false) };
}
function writeLocal(ls, onlyMissing, skip = new Set()) {
  const prev = {};
  try { for (const [k, v] of Object.entries(ls || {})) { if (SKIP_LS.has(k) || skip.has(k) || typeof v !== 'string') continue; const old = localStorage.getItem(k); if (onlyMissing && old !== null) continue; prev[k] = old; localStorage.setItem(k, v); } } catch {}
  return prev;
}
const sameId = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => x && typeof x === 'object' && x.id != null);
/**
 * Ovde već ima podataka (ili ponovni prenos): dodaje se samo ono za šta ova adresa nikad nije znala — ništa se ne zamenjuje
 * i ništa obrisano ovde se ne vraća (stavka sinhronizacije ili oznaka brisanja = ova adresa je to već videla).
 * Ne prenose se sinhronizacija, prijava ni uređaj (o.skip, o.skipLocal); dodate pesme čekaju slanje sa ovog uređaja (o.ver),
 * podešavanja upisuje aplikacija (merged → settings.set), pa idu u sinhronizaciju. o.lists: podešavanje → prefiks stavke,
 * o.syncKey(k): stavka sinhronizacije celog podešavanja. Vraća { added: {ime: [ključ…]}, merged: [{ key, value }], ls }.
 */
export async function writeAdd(db, p, o = {}) {
  const ver = o.ver || (() => ''), skip = o.skip || new Set(), lists = o.lists || {}, syncKey = o.syncKey || (() => null);
  const names = ['songs', 'lib', 'deleted', 'settings', 'sync'].filter((n) => db.objectStoreNames.contains(n)), t = db.transaction(names, 'readwrite');
  const S = (n) => t.objectStore(n), have = {}, cur = new Map();
  await Promise.all(names.map(async (n) => { have[n] = new Set((await req(S(n).getAllKeys())).map(String)); }));
  await Promise.all([...have.settings].map(async (k) => cur.set(k, await req(S('settings').get(k)))));
  const known = (k) => !!k && have.sync && have.sync.has(k);
  const old = new Map((p.stores.sync || []).map(([k, v]) => [String(k), v]));
  const libOf = new Map((p.stores.lib || []).map(([k, v]) => [String(k), v]));
  const added = { songs: [], lib: [], deleted: [], sync: [] }, merged = [];
  for (const [id, rec] of p.stores.songs || []) {
    const k = String(id);
    if (have.songs.has(k) || have.deleted.has(k) || known('song:' + k)) continue;
    keyOf(S('songs'), id, rec); added.songs.push(id);
    if (libOf.has(k) && !have.lib.has(k)) { keyOf(S('lib'), id, libOf.get(k)); added.lib.push(id); }
    if (!rec.demo && have.sync) { S('sync').put({ key: 'song:' + k, hlc: ver(), base: '', dirty: true, deleted: false }); added.sync.push('song:' + k); }
  }
  for (const [id, v] of p.stores.deleted || []) { const k = String(id); if (!have.songs.has(k) && !have.deleted.has(k)) { keyOf(S('deleted'), id, v); added.deleted.push(id); } }
  for (const [k0, v] of p.stores.settings || []) {
    const k = String(k0); if (skip.has(k)) continue;
    const here = cur.get(k), pre = lists[k];
    const extra = (ok) => { const ids = new Set((Array.isArray(here) ? here : []).map((x) => x && String(x.id))); const x = v.filter((i) => i && i.id != null && !ids.has(String(i.id)) && ok(i)); if (x.length) merged.push({ key: k0, value: [...(Array.isArray(here) ? here : []), ...x] }); };
    if (pre) { if (Array.isArray(v)) extra((i) => !known(pre + i.id)); continue; } // set liste, folderi, kursevi…: svaka stavka posebno
    const sk = syncKey(k);
    if (!have.settings.has(k)) { if (!known(sk)) merged.push({ key: k0, value: v }); continue; }
    if (sameId(v) && Array.isArray(here) && (!known(sk) || (old.get(sk) || {}).dirty)) extra(() => true); // učenici…: samo ako stara adresa ima neposlatu izmenu
  }
  await done(t);
  return { added, merged, ls: writeLocal(p.ls, true, o.skipLocal) };
}
/** Neuspela provera: baza se vraća tačno na stanje pre prenosa (before = pack pre upisa), localStorage na prethodne vrednosti. */
export async function undo(db, before, prevLs) {
  await writeStores(db, before.stores);
  try { for (const [k, v] of Object.entries(prevLs || {})) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } } catch {}
}

/** Provera posle tačne kopije: svaka poslata stavka je tu, isti broj i ista vrednost. [] = sve je stiglo. */
export function missing(p, got) {
  const miss = [];
  for (const n of STORES) {
    const sent = p.stores[n] || [], g = new Map((got.stores[n] || []).map(([k, v]) => [String(k), v]));
    if (g.size !== sent.length) miss.push({ store: n, key: '#', n: sent.length - g.size });
    for (const [k, v] of sent) {
      if (!g.has(String(k))) { miss.push({ store: n, key: k }); continue; }
      if (JSON.stringify(g.get(String(k))) !== JSON.stringify(v)) miss.push({ store: n, key: k, diff: 1 });
    }
  }
  return miss;
}
/** Provera posle dodavanja: sve dodato je tu (i svaka spojena stavka po id). */
export function missingAdded(info, got) {
  const miss = [], has = (n, k) => (got.stores[n] || []).some(([x]) => String(x) === String(k));
  for (const [n, keys] of Object.entries(info.added)) for (const k of keys) if (!has(n, k)) miss.push({ store: n, key: k });
  for (const m of info.merged) {
    const g = ((got.stores.settings || []).find(([x]) => String(x) === String(m.key)) || [])[1];
    const ok = Array.isArray(m.value) ? Array.isArray(g) && m.value.every((i) => !i || i.id == null || g.some((x) => x && String(x.id) === String(i.id))) : g !== undefined;
    if (!ok) miss.push({ store: 'settings', key: m.key });
  }
  return miss;
}

// ---- fajl (iPhone, ili kad prozor ne može da se otvori): JSON, binarni delovi kao base64 ----
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
export async function encode(v) {
  if (v instanceof Uint8Array) return { __b: b64(v) };
  if (v instanceof ArrayBuffer) return { __b: b64(new Uint8Array(v)), ab: 1 };
  if (typeof Blob !== 'undefined' && v instanceof Blob) return { __b: b64(new Uint8Array(await v.arrayBuffer())), blob: v.type || '' };
  if (Array.isArray(v)) return Promise.all(v.map(encode));
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = await encode(x); return o; }
  return v;
}
export function decode(v) {
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === 'object') {
    if (typeof v.__b === 'string') { const u = unb64(v.__b); return v.blob !== undefined ? new Blob([u], { type: v.blob }) : v.ab ? u.buffer : u; }
    const o = {}; for (const [k, x] of Object.entries(v)) o[k] = decode(x); return o;
  }
  return v;
}
/**
 * Zaglavljen prelazak → događaj u tabelu (list Prelazak), sam od sebe. Samo ID uređaja, vrsta uređaja, verzija i vremena —
 * bez imena i imejla. Bez uvoza (radi i na stranici za preusmeravanje); u testovima samo na lažnu adresu.
 */
export const EVENT_URL = 'https://script.google.com/macros/s/AKfycbx9Uu-sO1FXPx2RLZQT0uP-Y1Qw6st7AowyorXv-otlDBNysNi55xF0WwmgSiGzcg25/exec';
export function report(note, ver = '') {
  try {
    const ls = localStorage, u = ls.getItem('marli-fb-url-test') || (navigator.webdriver ? '' : EVENT_URL);
    if (!u) return;
    let uid = ls.getItem('marli-dev'); if (!uid) { uid = 'd' + Math.random().toString(36).slice(2, 10); ls.setItem('marli-dev', uid); }
    const ua = navigator.userAgent || '', app = (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone ? 'aplikacija' : 'pregledač';
    const device = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'drugo';
    const body = JSON.stringify({ kind: 'event', step: 'nova adresa', ok: 'ne', note: `zaglavljeno · ${note} · ${app}`, email: '', uid, version: ver, lang: ls.getItem('gitara-lang') || '', device, at: Date.now() });
    fetch(u, { method: 'POST', mode: 'no-cors', body, keepalive: true }).catch(() => {});
  } catch {}
}
export const isRaw = (d) => !!(d && d.app === 'marli' && d.type === 'raw' && d.stores && typeof d.stores === 'object');

/** Stara adresa → ista stranica na novoj (deljeni linkovi: #pesma=, #g=, #d/, #c/, ?d=, čas, docs…), ceo #… i ?… ostaju. */
export function forwardUrl(href) {
  const u = new URL(href), path = u.pathname.replace(/^\/(Gitara|gitara-forwarder)(?=\/|$)/i, '') || '/'; // gitara-forwarder: proba pre dana prelaska
  return NEW + (path.startsWith('/') ? path : '/' + path) + u.search + u.hash;
}
