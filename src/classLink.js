// v2.5.74: „Link za čas“ — jedan stalan javni link po času (dan u nedelji + vreme), sa set listom koju nastavnik izabere.
// Ko otvori link vidi samo te pesme (classView.js), bez prijave. Zapis { id, fileId, slId, hash, ver, name, n } je stavka
// sinhronizacije (LIST_KEYS.classLinks) i ide u rezervnu kopiju — isti link na svim uređajima nastavnika.
// Fajl na Drive-u ima neutralno ime i oznaku „marliData“ (dnevno čišćenje ga ne dira). Pravila (agent za sinhronizaciju):
//  • nov fajl nastaje SAMO na izričit dodir (prvo dodavanje liste ili „Napravi nov link“) — nikad tiho u pozadini;
//  • uređaj sa starijim podacima ne prepisuje noviji sadržaj (ver) i ne pravi nov link kad stari fajl ne nađe.
import { settings, songs as db } from './db.js';

const KEY = 'classLinks';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FILE_NAME = 'MARLI čas.json'; // neutralno: ime liste i učenika se ne vide u nazivu fajla
const p2 = (n) => String(n).padStart(2, '0');

/** Čas = dan u nedelji + vreme početka (isti link svake nedelje). */
export const classIdOf = (ts) => { const d = new Date(ts); return `c${(d.getDay() + 6) % 7}-${p2(d.getHours())}${p2(d.getMinutes())}`; };
export const getLinks = async () => ((await settings.get(KEY, [])) || []).filter((x) => x && x.id);
export const getLink = async (id) => (await getLinks()).find((x) => x.id === id) || null;
async function save(rec) {
  const list = await getLinks(); const i = list.findIndex((x) => x.id === rec.id);
  const r = { ...rec, v: 1, updatedAt: Date.now() };
  if (i < 0) list.push(r); else list[i] = r;
  await settings.set(KEY, list);
  return r;
}
export async function linkUrl(fileId) { const { SHARE_BASE } = await import('./shareConfig.js'); return `${SHARE_BASE}#c/${fileId}`; }

/** Sadržaj linka: pesme set liste (isti zapis kao deljenje) + ime nastavnika. null = liste nema ili je prazna. */
export async function buildContent(slId) {
  const sl = ((await settings.get('setlists', [])) || []).find((x) => x && x.id === slId);
  if (!sl) return null;
  const songs = (await Promise.all((sl.songIds || []).map((id) => db.get(id).catch(() => null)))).filter(Boolean);
  if (!songs.length) return null;
  const { buildShareFile } = await import('./shareCode.js');
  const f = await buildShareFile({ kind: 'set', name: sl.name, songs });
  const by = String((((await settings.get('teacher', null)) || {}).name) || (await settings.get('shareName', '')) || '').trim().slice(0, 40);
  const text = by ? JSON.stringify({ ...JSON.parse(f.text), by }) : f.text;
  const ver = Math.max(Number(sl.updatedAt || sl.createdAt) || 0, ...songs.map((s) => Number(s.updatedAt) || 0));
  return { text, hash: f.hash + '|' + by, ver, name: sl.name, n: songs.length };
}

async function upload(fileId, text, interactive) {
  if (globalThis.__marliTest?.classPut) return globalThis.__marliTest.classPut(fileId, text); // samo testovi
  const drive = await (await import('./shareService.js')).shareAuth(interactive);
  if (!drive) return 'noauth';
  try { await drive.driveApi(`${UPLOAD}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text }); return 'ok'; }
  catch (e) { if (e && e.code === 'notfound') return 'notfound'; throw e; }
}
async function create(id, slId, c, interactive, keep = {}) {
  const S = await import('./shareService.js');
  const fileId = await S.putData('', c.text, { interactive, name: FILE_NAME });
  if (!fileId) return { error: 'noauth' };
  return { link: await save({ ...keep, id, fileId, slId, hash: c.hash, ver: c.ver, name: c.name, n: c.n, at: Date.now() }) };
}

/** Dodaj / promeni listu časa (dodir nastavnika). { link } | { lost: true } (fajla više nema — pitaj za nov link) | { error }. */
export async function attach(id, slId, { interactive = true } = {}) {
  const c = await buildContent(slId);
  if (!c) return { error: 'empty' };
  const cur = await getLink(id);
  if (!cur || !cur.fileId) return create(id, slId, c, interactive);
  const r = await upload(cur.fileId, c.text, interactive);
  if (r === 'ok') return { link: await save({ ...cur, slId, hash: c.hash, ver: c.ver, name: c.name, n: c.n }) };
  return r === 'notfound' ? { lost: true } : { error: 'noauth' };
}
/** „Napravi nov link“: nov fajl, stari se briše (stari link prestaje da radi). */
export async function renew(id, slId = '') {
  const cur = await getLink(id);
  const c = await buildContent(slId || (cur && cur.slId));
  if (!c) return { error: 'empty' };
  const r = await create(id, slId || cur.slId, c, true, cur ? { at: cur.at } : {});
  if (r.link && cur && cur.fileId && cur.fileId !== r.link.fileId) await (await import('./shareService.js')).deleteData(cur.fileId).catch(() => {});
  return r;
}
/** Ukloni link časa (fajl se briše, link prestaje da radi). */
export async function detach(id) {
  const cur = await getLink(id);
  if (!cur) return;
  if (cur.fileId) await (await import('./shareService.js')).deleteData(cur.fileId).catch(() => {});
  await settings.set(KEY, (await getLinks()).filter((x) => x.id !== id));
}
/** U pozadini (tiho): izmenjena lista ili pesma → isti link dobija nov sadržaj. Nikad ne pravi nov fajl. */
export async function refreshAll() {
  const list = await getLinks();
  if (!list.length || navigator.onLine === false) return 0;
  const G = await import('./driveGate.js'); if (G.cooling()) return 0;
  let n = 0;
  for (const l of list) {
    if (!l.fileId || !l.slId) continue;
    const c = await buildContent(l.slId);
    if (!c || c.hash === l.hash || c.ver <= (Number(l.ver) || 0)) continue; // isto, ili ovaj uređaj ima starije podatke
    let r; try { r = await upload(l.fileId, c.text, false); } catch { r = ''; }
    if (r === 'noauth') return n;
    if (r === 'ok') { await save({ ...l, hash: c.hash, ver: c.ver, name: c.name, n: c.n }); n++; }
  }
  return n;
}
