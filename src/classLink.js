// v2.5.74: „Link za čas“ — jedan stalan javni link po času (dan u nedelji + vreme), sa set listom koju nastavnik izabere.
// Ko otvori link vidi samo te pesme (classView.js), bez prijave. Zapis { id, fileId, slId, hash, ver, name, n } je stavka
// sinhronizacije (LIST_KEYS.classLinks) i ide u rezervnu kopiju — isti link na svim uređajima nastavnika.
// Fajl na Drive-u ima neutralno ime i oznaku „marliData“ (dnevno čišćenje ga ne dira). Pravila (agent za sinhronizaciju):
//  • nov fajl nastaje SAMO na izričit dodir (prvo dodavanje liste ili „Napravi nov link“) — nikad tiho u pozadini;
//  • pre pravljenja fajla i pre slanja u pozadini uređaj prvo uradi rundu sinhronizacije — šalje se usklađen sadržaj, pa
//    uređaj sa starijim podacima ne prepisuje noviji i ne pravi drugi link za isti čas;
//  • fajl koji treba obrisati (stari link posle „Napravi nov link“ / „Ukloni link“) ostaje zapisan (old) dok brisanje
//    zaista ne uspe — link ne ostaje javan zato što jednom nije bilo mreže.
import { settings, songs as db } from './db.js';

const KEY = 'classLinks';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FILE_NAME = 'MARLI čas.json'; // neutralno: ime liste i učenika se ne vide u nazivu fajla
const p2 = (n) => String(n).padStart(2, '0');

/** Čas = dan u nedelji + vreme početka (isti link svake nedelje). */
export const classIdOf = (ts) => { const d = new Date(ts); return `c${(d.getDay() + 6) % 7}-${p2(d.getHours())}${p2(d.getMinutes())}`; };
const allRecs = async () => ((await settings.get(KEY, [])) || []).filter((x) => x && x.id);
/** Časovi koji imaju link (zapis bez fajla = samo čeka brisanje starog fajla). */
export const getLinks = async () => (await allRecs()).filter((x) => x.fileId);
export const getLink = async (id) => (await getLinks()).find((x) => x.id === id) || null;
const getRec = async (id) => (await allRecs()).find((x) => x.id === id) || null;
async function save(rec) {
  const list = await allRecs(); const i = list.findIndex((x) => x.id === rec.id);
  const r = { ...rec, v: 1, updatedAt: Date.now() };
  if (!(r.old && r.old.length)) delete r.old;
  if (i < 0) list.push(r); else list[i] = r;
  await settings.set(KEY, list);
  return r;
}
const drop = async (id) => settings.set(KEY, (await allRecs()).filter((x) => x.id !== id));
export async function linkUrl(fileId) { const { SHARE_BASE } = await import('./shareConfig.js'); return `${SHARE_BASE}#c/${fileId}`; }

/** Jedna runda sinhronizacije i čekanje da se završi. true = usklađeno (ili je sinhronizacija isključena). */
async function settled(ms = 8000) {
  if (globalThis.__marliTest?.classSettled) return globalThis.__marliTest.classSettled(); // samo testovi
  const S = await import('./sync.js');
  if (!S.syncState().on) return true;
  if (navigator.onLine === false) return false;
  return new Promise((res) => {
    const t0 = Date.now(); let off = () => {};
    const done = (v) => { off(); clearTimeout(tm); res(v); };
    const tm = setTimeout(() => done(false), ms);
    off = S.onSyncChange(() => { const x = S.syncState(); if (x.status === 'synced' && x.last >= t0) done(true); });
    S.syncNow();
  });
}

/** Sadržaj linka: pesme set liste (isti zapis kao deljenje) + ime nastavnika. null = liste nema ili je prazna. */
export async function buildContent(slId) {
  const sl = ((await settings.get('setlists', [])) || []).find((x) => x && x.id === slId);
  if (!sl) return { err: 'nolist' };
  const songs = (await Promise.all((sl.songIds || []).map((id) => db.get(id).catch(() => null)))).filter(Boolean);
  if (!songs.length) return { err: 'empty' };
  if (songs.length > 300) return { err: 'big' }; // deljeni fajl prima najviše 300 pesama
  const { buildShareFile, makePackage } = await import('./shareCode.js');
  const f = await buildShareFile({ kind: 'set', name: sl.name, songs });
  const by = String((((await settings.get('teacher', null)) || {}).name) || (await settings.get('shareName', '')) || '').trim().slice(0, 40);
  const text = by ? JSON.stringify({ ...JSON.parse(f.text), by }) : f.text;
  // otisak sadržaja pre sažimanja (sažet oblik može da se razlikuje među pregledačima — uređaji bi slali jedan drugom isto)
  const raw = new TextEncoder().encode(JSON.stringify(makePackage(songs, sl.name)) + '|' + by);
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return { text, hash, name: sl.name, n: songs.length };
}

async function upload(fileId, text, interactive) {
  if (globalThis.__marliTest?.classPut) return globalThis.__marliTest.classPut(fileId, text); // samo testovi
  const drive = await (await import('./shareService.js')).shareAuth(interactive);
  if (!drive) return 'noauth';
  try { await drive.driveApi(`${UPLOAD}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text }); return 'ok'; }
  catch (e) { if (e && e.code === 'notfound') return 'notfound'; throw e; }
}
/** Obriši fajlove koji čekaju brisanje; vraća one koji i dalje čekaju (nema mreže / prijave). */
async function purge(old) {
  const left = [];
  const S = await import('./shareService.js');
  for (const f of old || []) { try { await S.deleteData(f); } catch { left.push(f); } }
  return left;
}
// Fajlovi koje je OVAJ uređaj napravio (samo ovde, localStorage): ako dva uređaja u isto vreme naprave link za isti čas,
// jedan zapis pobedi — uređaj čiji je zapis izgubio briše svoj fajl (ne ostaje javan bez zapisa).
const MADE = 'marli-class-made';
const made = () => { try { return JSON.parse(localStorage.getItem(MADE) || '{}') || {}; } catch { return {}; } };
const noteMade = (id, fileId) => { try { const m = made(); if (fileId) m[id] = fileId; else delete m[id]; localStorage.setItem(MADE, JSON.stringify(m)); } catch {} };
async function create(id, slId, c, interactive, old = []) {
  const S = await import('./shareService.js');
  const fileId = await S.putData('', c.text, { interactive, name: FILE_NAME });
  if (!fileId) return { error: 'noauth' };
  noteMade(id, fileId);
  const link = await save({ id, fileId, slId, hash: c.hash, name: c.name, n: c.n, at: Date.now(), old });
  const left = await purge(old);
  return { link: left.length === old.length ? link : await save({ ...link, old: left }) };
}

/** Dodaj / promeni listu časa (dodir nastavnika). { link } | { lost: true } (fajla više nema — pitaj za nov link) | { error }. */
export async function attach(id, slId, { interactive = true } = {}) {
  let c = await buildContent(slId);
  if (c.err) return { error: c.err };
  let cur = await getRec(id);
  if (!cur || !cur.fileId) {
    // možda je link za ovaj čas upravo napravljen na drugom uređaju — prvo sinhronizacija, pa tek onda nov fajl
    await settled(6000);
    cur = await getRec(id); { const c2 = await buildContent(slId); if (!c2.err) c = c2; }
    if (!cur || !cur.fileId) return create(id, slId, c, interactive, (cur && cur.old) || []);
  }
  let r = await upload(cur.fileId, c.text, interactive);
  if (r === 'notfound') {
    // fajla nema: možda je drugi uređaj napravio nov link — uzmi njegov zapis pre nego što se išta pita
    await settled(6000);
    const now = await getRec(id);
    if (now && now.fileId && now.fileId !== cur.fileId) { cur = now; r = await upload(cur.fileId, c.text, interactive); }
  }
  if (r === 'ok') return { link: await save({ ...cur, slId, hash: c.hash, name: c.name, n: c.n }) };
  return r === 'notfound' ? { lost: true } : { error: 'noauth' };
}
/** „Napravi nov link“: nov fajl; stari se briše (dok brisanje ne uspe, ostaje zapisan i pokušava se ponovo). */
export async function renew(id, slId = '') {
  const cur = await getRec(id);
  const c = await buildContent(slId || (cur && cur.slId));
  if (c.err) return { error: c.err };
  const old = [...((cur && cur.old) || []), ...(cur && cur.fileId ? [cur.fileId] : [])];
  return create(id, slId || cur.slId, c, true, old);
}
/** Ukloni link časa. false = fajl još nije obrisan (bez mreže / prijave) — link radi dok brisanje ne uspe; pokušava se ponovo. */
export async function detach(id) {
  const cur = await getRec(id);
  if (!cur) return true;
  const left = await purge([...(cur.old || []), ...(cur.fileId ? [cur.fileId] : [])]);
  if (left.length) { await save({ id, fileId: '', slId: '', old: left }); return false; }
  await drop(id);
  return true;
}
/** U pozadini (tiho): izmenjena lista ili pesma → isti link dobija nov sadržaj; stari fajlovi koji čekaju se brišu.
 *  Nikad ne pravi nov fajl. Bez linkova: samo čitanje podešavanja (nijedan zahtev). */
export async function refreshAll() {
  const recs = await allRecs();
  if ((!recs.length && !Object.keys(made()).length) || navigator.onLine === false) return 0;
  const G = await import('./driveGate.js'); if (G.cooling()) return 0;
  const diff = [];
  for (const l of recs) { if (!l.fileId || !l.slId) continue; const c = await buildContent(l.slId); if (!c.err && c.hash !== l.hash) diff.push(l.id); }
  const waiting = recs.filter((l) => l.old && l.old.length);
  const lostMine = Object.entries(made()).filter(([id, f]) => { const r = recs.find((x) => x.id === id); return !r || (r.fileId !== f && !(r.old || []).includes(f)); });
  if (!diff.length && !waiting.length && !lostMine.length) return 0;
  if (!(await (await import('./shareService.js')).shareAuth(false)) && !globalThis.__marliTest?.classPut) return 0;
  let n = 0;
  if (diff.length && (await settled())) { // šalje se samo usklađen sadržaj (posle runde sinhronizacije)
    for (const id of diff) {
      const l = await getRec(id); if (!l || !l.fileId || !l.slId) continue;
      const c = await buildContent(l.slId); if (c.err || c.hash === l.hash) continue;
      let r; try { r = await upload(l.fileId, c.text, false); } catch { r = ''; }
      if (r === 'noauth') return n;
      if (r !== 'ok') continue;
      const now = await getRec(id);
      if (now && now.fileId === l.fileId) { await save({ ...now, hash: c.hash, name: c.name, n: c.n }); n++; } // u međuvremenu nov link sa drugog uređaja → njegov zapis ostaje
    }
  }
  for (const [id, f] of lostMine) { if (!(await purge([f])).length) noteMade(id, ''); }
  for (const w of waiting) {
    const l = await getRec(w.id); if (!l || !(l.old && l.old.length)) continue;
    const left = await purge(l.old);
    if (left.length === l.old.length) continue;
    if (!l.fileId && !left.length) await drop(l.id); else await save({ ...l, old: left });
  }
  return n;
}
