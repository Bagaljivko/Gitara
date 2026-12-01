// JEDINI put za deljenje u aplikaciji (pesme, TAB, snimci, set liste, aplikacija, fajlovi kao PDF).
// NOVE MOGUĆNOSTI DELJENJA MORAJU DA KORISTE OVAJ MODUL: nijedan drugi fajl ne poziva navigator.share i ne pravi linkove
// sa podacima u adresi (proverava tests/shareservice.test.mjs).
//
// Kratak link: sadržaj (isti zapis kao .gitara fajl: sažet JSON + verzija šeme + hash) ide u Google Drive pošiljaoca,
// folder „Gitara – deljeno“ (opseg drive.file: aplikacija vidi samo svoje fajlove; traži se tek pri prvom deljenju),
// fajl dobija dozvolu „svako sa linkom: čitanje“, a link je https://bagaljivko.github.io/Gitara/#d/<fileId>.
// Deljenje je „sve ili ništa“: link se pokazuje tek kad su i fajl i dozvola upisani i provereni; ako dozvola ne uspe,
// fajl se briše. Isti predmet ponovo = isti fajl i link (izmenjen sadržaj se upisuje u isti fajl); „Novi link“ = zasebna
// zamrznuta kopija. Nalog koji ne dozvoljava javne linkove: mali .gitara fajl kroz meni za deljenje (nikad dugačak link).
// Nikad se ne šalju Gemini ključ, tokeni, fotografije, napredak ni podešavanja uređaja (packSong: samo sadržaj pesme).
import { t, songsCount, getLang } from './i18n.js';
import { esc, toast, dialog } from './ui.js';
import { songs as db, settings } from './db.js';
import { buildShareFile, FILE_EXT, FILE_MIME } from './shareCode.js';
import { SHARE_BASE, SHARE_FOLDER } from './shareConfig.js';
import { safeFileName } from './songformat.js';
import { REC_FOLDER } from './collections.js';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const REG = 'shares'; // spisak podeljenog (samo na ovom uređaju): { key, fileId, kind, name, at, hash, frozen }
const ORPHAN_MS = 10 * 60000;
const devId = () => { try { let d = localStorage.getItem('marli-dev'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 10); localStorage.setItem('marli-dev', d); } return d; } catch { return 'd0'; } }; // isto kao devices.myId()

/** Ima li telefon sistemski meni za deljenje. */
export const canShareNative = () => !!navigator.share;
export const shareLinkOf = (fileId) => `${SHARE_BASE}#d/${fileId}`;
/** v2.5.74: tekst kroz meni telefona (link za čas). false = nema menija / otkazano. */
export const canShareText = () => !!(typeof navigator !== 'undefined' && navigator.share); // v2.5.81
export async function shareText(text) { if (!navigator.share) return false; try { await navigator.share({ text }); return true; } catch { return false; } }
/** v2.5.74: adresa za obično uvoženje deljenog fajla („Sačuvaj u moje pesme“ kod linka za čas). */
export const importHashOf = (fileId) => '#d/' + fileId;
export const getShares = async () => (await settings.get(REG, [])) || [];
const saveShares = (list) => { try { localStorage.setItem('gitara-shares', String(list.length)); } catch {} return settings.set(REG, list); };

// ---------------- Fajlovi (PDF, izvoz): sistemski meni za deljenje ili preuzimanje ----------------
/** Fajl kroz meni telefona (ili preuzimanje). Vraća 'shared' | 'downloaded' | null (otkazano). */
export async function shareFile(blob, filename, title) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return null; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

// ---------------- Aplikacija (adresa, bez podataka) ----------------
/**
 * v2.4.14: pesme u samom linku (#g=…, bez Google-a) — „Pošalji kao link“ nastavnika. Predugačko za link → .gitara fajl.
 * pkgExtra: npr. { ft: { tid, name } } (učenik uvozi kao „od nastavnika“). Vraća 'shared' | 'copied' | 'file' | null.
 */
export async function shareSongsLink(songs, { setName = null, title = '', text = '', pkgExtra = {} } = {}) {
  const C = await import('./shareCode.js'); const { SHARE_BASE } = await import('./shareConfig.js');
  const pkg = { ...C.makePackage(songs, setName), ...pkgExtra };
  const url = SHARE_BASE + C.PREFIX + (await C.encode(pkg));
  if (url.length <= C.LINK_MAX) {
    if (navigator.share) { try { await navigator.share({ title, text, url }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return null; } }
    try { await navigator.clipboard.writeText(text + '\n' + url); return 'copied'; } catch { return null; }
  }
  const f = await C.buildShareFile({ kind: setName ? 'set' : 'song', name: setName || title, songs });
  const r = await shareFile(new Blob([f.text], { type: 'application/json' }), `${safeFileName(title) || 'MARLI'}${C.FILE_EXT}`, title);
  return r ? 'file' : null;
}
export async function shareApp(url) {
  if (navigator.share) { try { await navigator.share({ title: 'MARLI', text: t('appShare.shareText'), url }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return null; } }
  return copyLink(url, t('appShare.copied'));
}
export const copyAppLink = (url) => copyLink(url, t('appShare.copied'));
async function copyLink(link, msg = t('share.linkCopied')) {
  try { await navigator.clipboard.writeText(link); toast(msg); return 'copied'; }
  catch { await dialog({ title: t('link.copyTitle'), html: true, body: `<textarea class="link-box" readonly rows="3">${esc(link)}</textarea>` }); return 'copied'; }
}

// ---------------- Pesme i set liste ----------------
const isRec = (s) => (s.folders || []).includes(REC_FOLDER) && !!s.recording;
/** Podeli pesmu (sa akordima, TAB ili snimak). */
export function shareSong(song) {
  return shareItem({ key: 'song:' + song.id, kind: 'song', name: song.title, artist: song.artist || '', songs: [song], what: isRec(song) ? 'rec' : song.type === 'tab' ? 'tab' : 'song' });
}
/** Podeli set listu (pune kopije pesama redom; obrisane pesme se preskaču i to se kaže). */
export async function shareSetlist(sl) {
  const got = await Promise.all((sl.songIds || []).map((id) => db.get(id).catch(() => null)));
  const list = got.filter(Boolean), missing = got.length - list.length;
  if (!list.length) { toast(t('sl.noSongs'), 'error'); return null; }
  return shareItem({ key: 'set:' + sl.id, kind: 'set', name: sl.name, songs: list, what: 'set', missing });
}
export function missingText(n) {
  if (getLang() === 'en') return t('share.missing', { n });
  const m10 = n % 10, m100 = n % 100;
  const form = m10 === 1 && m100 !== 11 ? 'nije pronađena i nije podeljena' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'nisu pronađene i nisu podeljene' : 'nije pronađeno i nije podeljeno';
  return `${songsCount(n)} ${form}`;
}

/** Tekst poruke (bez emodžija; WhatsApp ne vidi deo posle #, pa poruka sama kaže šta je to). */
export function shareMessage(item, link, who = '') {
  const by = item.artist ? ` – ${item.artist}` : '';
  const base = { name: item.name, title: item.name, by, n: songsCount(item.songs ? item.songs.length : 0), link, who };
  return t(`share.msg.${item.what}${who ? '' : 'Anon'}`, base);
}

let busy = false;
const ACT_MS = 4000; // Android dozvoljava meni za deljenje samo ~5 s posle dodira — posle toga treba nov dodir
const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r('timeout'), ms))]);

/** Ceo tok deljenja jednog predmeta: dodir „Podeli“ → odmah meni telefona za deljenje (bez međukoraka).
 *  Već podeljen predmet: brza provera da je link i dalje javan, pa meni. Nov: upload + javna dozvola (proverena), pa meni.
 *  Ako je to trajalo duže od par sekundi, telefon ne dozvoljava meni bez novog dodira — tada jedno dugme „Podeli“.
 *  Vraća način ('link' | 'file' | 'copied' | null). */
export async function shareItem(item, { fresh = false } = {}) {
  if (busy) return null;
  busy = true;
  const tap = performance.now();
  let slow = 0;
  try {
    const file = await buildShareFile(item); // lokalno: sažimanje + hash (milisekunde)
    if (navigator.onLine === false) return needAccount(item, fresh);
    const drive = await import('./drive.js');
    try { await drive.shareToken({ interactive: false }); } catch { return needAccount(item, fresh); }
    slow = setTimeout(() => toast(t('share.making')), 700); // poruka samo kad zaista potraje
    const name = senderName().catch(() => ''); // ime se čita istovremeno (samo prvi put ide na mrežu)
    let res;
    try { res = await publish(drive, item, file, fresh); }
    catch (e) {
      clearTimeout(slow);
      if (e && e.policy) return policyFallback(item, file);
      if (e && (e.code === 'offline' || e.code === 'reconnect')) return needAccount(item, fresh);
      await dialog({ title: t('share.failedTitle'), body: (e && e.message) || t('share.failed') });
      return null;
    }
    clearTimeout(slow);
    return openShare(item, res, await name, tap);
  } finally { clearTimeout(slow); busy = false; }
}

/** v1.78 (Nastava): poruka za jednu osobu, uvek preko korisnikove aplikacije (MARLI sam ništa ne šalje):
 *  imejl → mailto (primalac popunjen), telefon na telefonu → SMS, inače meni za deljenje; bez njega se poruka kopira. */
const isEmailAddr = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c || '');
const isPhoneNo = (c) => /^[+\d][\d\s/().-]{5,}$/.test(c || '');
export async function composeMessage({ to = '', subject = '', text, kind = '' }) {
  if (globalThis.__marliTest?.compose) return globalThis.__marliTest.compose({ to, subject, text, kind }); // samo testovi
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const k = kind || (isEmailAddr(to) ? 'mail' : isPhoneNo(to) && mobile ? 'sms' : navigator.share ? 'share' : 'mail');
  if (k === 'mail') { location.href = `mailto:${isEmailAddr(to) ? encodeURIComponent(to) : ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`; return true; }
  if (k === 'sms') { location.href = `sms:${encodeURIComponent(to.replace(/[^\d+]/g, ''))}?body=${encodeURIComponent(text)}`; return true; }
  if (navigator.share) { try { await navigator.share({ text }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
  return copyLink(text, t('tch.copied')).then(() => true, () => false);
}

/** v1.78 (Nastava): samo objavi predmet i vrati link (bez menija za deljenje) — poruke za učenike / nastavnika
 *  sastavlja teach.js, posebno za svakog primaoca. Isti predmet = isti fajl (izmene stižu na isti link). */
function logDiag(k, e) { try { const L = JSON.parse(localStorage.getItem('gitara-diag') || '[]'); L.push({ t: Date.now(), k, m: String((e && (e.stack || e.message)) || e).slice(0, 300) }); localStorage.setItem('gitara-diag', JSON.stringify(L.slice(-80))); } catch {} }
export async function publishOnly(item) {
  if (globalThis.__marliTest?.publish) return globalThis.__marliTest.publish(item); // samo testovi (bez Google Drive-a)
  let file;
  try { file = await buildShareFile(item); } // v2.4.11: greška pri pakovanju se vidi (ranije: tiho — „poslato“ a ništa nije stiglo)
  catch (e) { logDiag('share pack', e); await dialog({ title: t('share.failedTitle'), body: t('share.packFail') }); return null; }
  if (navigator.onLine === false) { await needAccount(item); return null; }
  const drive = await import('./drive.js');
  try { await drive.shareToken({ interactive: false }); }
  catch { const ok = await dialog({ title: t('share.needTitle'), body: t('share.needBody'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('share.connect'), value: 'go', kind: 'primary' }] });
    if (ok !== 'go') return null;
    try { await drive.shareToken({ interactive: true }); } catch { toast(t('share.failed'), 'error'); return null; } }
  const slow = setTimeout(() => toast(t('share.making')), 700);
  try { return await publish(drive, item, file, false); }
  catch (e) { await dialog({ title: t('share.failedTitle'), body: (e && e.message) || t('share.failed') }); return null; }
  finally { clearTimeout(slow); }
}
export const songItem = (song) => ({ key: 'song:' + song.id, kind: 'song', name: song.title, artist: song.artist || '', songs: [song], what: isRec(song) ? 'rec' : song.type === 'tab' ? 'tab' : 'song' });
export async function setlistItem(sl) {
  const got = await Promise.all((sl.songIds || []).map((id) => db.get(id).catch(() => null)));
  const list = got.filter(Boolean);
  return list.length ? { key: 'set:' + sl.id, kind: 'set', name: sl.name, songs: list, what: 'set', missing: got.length - list.length } : null;
}

/** Meni telefona za deljenje — odmah, dok dodir još važi; inače jedno dugme „Podeli“ (nov dodir). */
async function openShare(item, res, who, tap) {
  const msg = shareMessage(item, res.link, who);
  const notes = [item.missing ? missingText(item.missing) : '', res.updated && !(await settings.get('shareLatestSeen', false)) ? t('share.latest') : '', res.fresh ? t('share.frozenNote') : ''].filter(Boolean);
  const after = (r) => { if (notes.length) toast(notes.join(' ')); if (res.updated) settings.set('shareLatestSeen', true).catch(() => {}); return r; };
  if (!navigator.share) return after(await copyLink(res.link)); // računar bez menija za deljenje: link je kopiran
  const active = !navigator.userActivation || navigator.userActivation.isActive;
  if (active && performance.now() - tap < ACT_MS) {
    try { await navigator.share({ text: msg }); return after('link'); }
    catch (e) { if (e && e.name === 'AbortError') return null; } // NotAllowedError: dodir je istekao — ide dugme ispod
  }
  const body = `<p class="share-what">${esc(item.kind === 'set' ? t('share.whatSet', { name: item.name, n: songsCount(item.songs.length) }) : item.name)}</p>${notes.map((n) => `<p class="small share-note">${esc(n)}</p>`).join('')}`;
  const v = await dialog({ title: t('share.ready'), html: true, className: 'share-sheet', body, buttons: [{ label: t('share.btn'), value: 'share', kind: 'primary' }] });
  if (v !== 'share') return null;
  try { await navigator.share({ text: msg }); return after('link'); }
  catch (e) { if (e && e.name === 'AbortError') return null; return after(await copyLink(res.link)); }
}

/** „Za deljenje je potreban internet i Google nalog“ + „Poveži“ (dodir korisnika otvara izbor naloga). */
async function needAccount(item, fresh = false) {
  const go = await dialog({ title: t('share.needTitle'), body: t('share.needBody'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('share.connect'), value: 'go', kind: 'primary' }] });
  if (go !== 'go') return null;
  if (navigator.onLine === false) { toast(t('share.offline'), 'error'); return null; }
  try { await (await import('./drive.js')).shareToken({ interactive: true }); }
  catch (e) { toast((e && e.message) || t('share.failed'), 'error'); return null; }
  busy = false;
  return shareItem(item, { fresh });
}

/** Upload + javna dozvola (ili ponovna upotreba / izmena postojećeg fajla). Vraća { fileId, link, updated, fresh }. */
async function publish(drive, item, file, fresh) {
  const list = await getShares();
  const ex = !fresh && list.find((r) => r.key === item.key && !r.frozen);
  if (ex) {
    if (ex.hash === file.hash) {
      // isti sadržaj: samo brza provera da link i dalje radi (nikad se ne šalje pokvaren link)
      const ok = await withTimeout(stillPublic(drive, ex.fileId), 2500);
      if (ok === true || ok === 'timeout') return { fileId: ex.fileId, link: shareLinkOf(ex.fileId), updated: false };
    }
    try {
      if (ex.hash !== file.hash) await uploadMedia(drive, ex.fileId, file.text);
      await ensurePublic(drive, ex.fileId, false);
      Object.assign(ex, { hash: file.hash, name: item.name, n: item.songs.length, at: Date.now() });
      await saveShares(list);
      return { fileId: ex.fileId, link: shareLinkOf(ex.fileId), updated: true };
    } catch (e) {
      if (e && e.code !== 'notfound') throw e;
      await saveShares(list.filter((r) => r !== ex)); // fajl je obrisan na Drive-u — napravi nov
    }
  }
  const key = fresh ? `${item.key}#${Date.now().toString(36)}` : item.key;
  let fileId;
  try { fileId = await createFile(drive, await ensureFolder(drive), `${safeFileName(item.name)}${FILE_EXT}`, file.text, key); }
  catch (e) {
    if (!e || e.code !== 'notfound') throw e;
    await settings.remove('shareFolder2'); // folder je obrisan u Drive-u — nov, pa još jednom
    fileId = await createFile(drive, await ensureFolder(drive), `${safeFileName(item.name)}${FILE_EXT}`, file.text, key);
  }
  try { await ensurePublic(drive, fileId, true); }
  catch (e) { await drive.driveApi(`${API}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' }).catch(() => {}); throw e; } // sve ili ništa
  const now = await getShares();
  now.push({ key, fileId, kind: item.kind, what: item.what, name: item.name, artist: item.artist || '', n: item.songs.length, at: Date.now(), hash: file.hash, ...(fresh ? { frozen: true } : {}) });
  await saveShares(now);
  return { fileId, link: shareLinkOf(fileId), updated: false, fresh };
}

async function ensureFolder(drive) {
  const saved = await settings.get('shareFolder2', '');
  if (saved) return saved; // zapamćen; ako ga u međuvremenu nema, upload javi „notfound“ i pravi se nov
  const q = `name='${SHARE_FOLDER.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const found = (await (await drive.driveApi(`${API}/files?spaces=drive&fields=files(id)&q=${encodeURIComponent(q)}`)).json()).files || [];
  const id = found[0] ? found[0].id : (await (await drive.driveApi(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: SHARE_FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).json()).id;
  await settings.set('shareFolder2', id);
  return id;
}
function multipart(meta, text) {
  const boundary = 'gsh' + Math.random().toString(36).slice(2);
  return { boundary, body: new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${FILE_MIME}\r\n\r\n`, text, `\r\n--${boundary}--`]) };
}
async function createFile(drive, folder, name, text, key) {
  const { boundary, body } = multipart({ name, mimeType: FILE_MIME, parents: [folder], appProperties: { gitaraShare: '1', key: key.slice(0, 100), dev: devId() } }, text); // v2.5.74: ko je napravio (čišćenje dira samo svoje)
  const r = await (await drive.driveApi(`${UPLOAD}/files?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body })).json();
  if (!r || !r.id) throw new Error(t('share.failed'));
  return r.id;
}
async function uploadMedia(drive, fileId, text) {
  await drive.driveApi(`${UPLOAD}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': FILE_MIME }, body: text });
}
const isAnyoneReader = (p) => p && p.type === 'anyone' && p.role === 'reader';
async function readPerms(drive, fileId) {
  return ((await (await drive.driveApi(`${API}/files/${encodeURIComponent(fileId)}/permissions?fields=permissions(id,type,role)`)).json()).permissions) || [];
}
async function stillPublic(drive, fileId) { try { return (await readPerms(drive, fileId)).some(isAnyoneReader); } catch { return false; } }
/** „Svako sa linkom: čitanje“ — upiše se i proveri čitanjem nazad. Nalog koji to ne dozvoljava → { policy: true }. */
async function ensurePublic(drive, fileId, create) {
  if (!create && (await stillPublic(drive, fileId))) return;
  try {
    await drive.driveApi(`${API}/files/${encodeURIComponent(fileId)}/permissions?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'anyone', role: 'reader', allowFileDiscovery: false }) });
  } catch (e) {
    if (e && e.code === 'denied' && !/rate/i.test(e.reason || '')) throw Object.assign(new Error(t('share.policy')), { policy: true });
    throw e;
  }
  if (!(await readPerms(drive, fileId)).some(isAnyoneReader)) throw Object.assign(new Error(t('share.policy')), { policy: true });
}

// ---------------- Unapred i u pozadini ----------------
const SHARED_LS = 'gitara-shares'; // koliko je stvari podeljeno (da pokretanje ne mora da čita bazu)
/** Ekran pesme / set liste: ako je korisnik ranije delio, prijava se osveži unapred — „Podeli“ ne čeka Google. */
export function prewarmShare() {
  let n = 0; try { n = Number(localStorage.getItem(SHARED_LS)) || 0; } catch {}
  if (!n || navigator.onLine === false) return;
  import('./drive.js').then((d) => d.shareToken({ interactive: false })).catch(() => {});
}
/** Predmet za deljenje iz ključa iz spiska podeljenog ('song:<id>' / 'set:<id>'), ili null ako više ne postoji. */
export async function itemFromKey(key) {
  const k = String(key).split('#')[0];
  if (k.startsWith('song:')) {
    const s = await db.get(k.slice(5));
    return s ? { key: k, kind: 'song', name: s.title, artist: s.artist || '', songs: [s], what: isRec(s) ? 'rec' : s.type === 'tab' ? 'tab' : 'song' } : null;
  }
  if (k.startsWith('set:')) {
    const sl = ((await settings.get('setlists', [])) || []).find((x) => x.id === k.slice(4));
    if (!sl) return null;
    const songs = (await Promise.all((sl.songIds || []).map((id) => db.get(id).catch(() => null)))).filter(Boolean);
    return songs.length ? { key: k, kind: 'set', name: sl.name, songs, what: 'set' } : null;
  }
  return null;
}
/** Izmenjena pesma ili set lista koja je već podeljena: isti link dobija novi sadržaj u pozadini (tiho, bez prozora).
 *  Sledeće „Podeli“ je zato trenutno, a ko već ima link vidi najnoviju verziju. */
let sharedRetry = 0;
export async function refreshShared() {
  const list = await getShares();
  if (!list.length || navigator.onLine === false) return 0;
  const G = await import('./driveGate.js'); // v2.5.63: dok Google traži pauzu — sačekaj je, pa tek onda osveži linkove
  if (G.cooling()) { clearTimeout(sharedRetry); sharedRetry = setTimeout(() => refreshShared().catch(() => {}), G.coolLeft() + 5000); return 0; }
  const drive = await import('./drive.js');
  if (!(await drive.shareTokenQuiet())) return 0;
  let n = 0;
  for (const r of list) {
    if (r.frozen) continue;
    const item = await itemFromKey(r.key);
    if (!item) continue;
    const file = await buildShareFile(item);
    if (file.hash === r.hash) continue;
    try { await uploadMedia(drive, r.fileId, file.text); Object.assign(r, { hash: file.hash, name: item.name, n: item.songs.length, at: Date.now() }); n++; }
    catch (e) { if (e && e.code === 'notfound') r.gone = true; }
  }
  if (n || list.some((r) => r.gone)) await saveShares(list.filter((r) => !r.gone));
  return n;
}

async function senderName() {
  let n = await settings.get('shareName', null);
  if (n !== null) return n;
  const drive = await import('./drive.js');
  const j = await (await drive.driveApi(`${API}/about?fields=user(displayName)`)).json();
  n = String((j.user && j.user.displayName) || '').trim().split(/\s+/)[0].slice(0, 40);
  await settings.set('shareName', n);
  return n;
}

/** Nalog bez javnih linkova (posao, škola, dete, politika administratora): mali .gitara fajl. */
async function policyFallback(item, file) {
  const go = await dialog({ title: t('share.policyTitle'), body: t('share.policyBody'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('share.sendFile'), value: 'file', kind: 'primary' }] });
  if (go !== 'file') return null;
  const f = new File([file.text], safeFileName(item.name) + FILE_EXT, { type: FILE_MIME });
  const note = t('share.fileNote', { name: item.name });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ title: item.name, text: note, files: [f] }); return 'file'; } catch (e) { if (e && e.name === 'AbortError') return null; }
  }
  await shareFile(f, f.name, item.name);
  toast(t('share.fileSaved'));
  return 'file';
}

// ---------------- „Deljeno“ (Podešavanja) ----------------
/** Prestani da deliš: skida javnu dozvolu i briše fajl — link prestaje da radi (ko je već uvezao, zadržava kopiju). */
export async function stopSharing(fileId) {
  const drive = await import('./drive.js');
  await drive.shareToken({ interactive: false });
  try {
    for (const p of await readPerms(drive, fileId)) if (p.type === 'anyone') await drive.driveApi(`${API}/files/${encodeURIComponent(fileId)}/permissions/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
    await drive.driveApi(`${API}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' });
  } catch (e) { if (e.code !== 'notfound') throw e; }
  await saveShares((await getShares()).filter((r) => r.fileId !== fileId));
}
export const copyShareLink = (fileId) => copyLink(shareLinkOf(fileId));
/** Primalac u pogrešnom pregledaču (iOS…): kopiraj link da se otvori u pregledaču / aplikaciji. */
export const copyShareLinkText = (link) => copyLink(link, t('share.r.copied'));

/** Pri pokretanju (tiho, samo uz važeći token): fajlovi u „Gitara – deljeno“ bez zapisa (prekinuto deljenje) se brišu. */
export async function cleanupOrphans() {
  const folder = await settings.get('shareFolder2', '');
  if (!folder || navigator.onLine === false) return 0;
  const G = await import('./driveGate.js'); // v2.5.63: jednom dnevno (ranije pri svakom otvaranju) i ne dok Google traži pauzu
  if (G.cooling() || G.ranRecently('orphans', 24 * 3600e3)) return 0;
  G.markRan('orphans');
  const drive = await import('./drive.js');
  if (!(await drive.shareTokenQuiet())) return 0;
  const shares = await getShares();
  try { localStorage.setItem('gitara-shares', String(shares.length)); } catch {}
  const known = new Set(shares.map((r) => r.fileId));
  const q = `'${folder}' in parents and trashed=false`;
  const files = (await (await drive.driveApi(`${API}/files?spaces=drive&pageSize=200&fields=files(id,createdTime,appProperties)&q=${encodeURIComponent(q)}`)).json()).files || [];
  let n = 0;
  for (const f of files) {
    if (known.has(f.id) || !(f.appProperties && f.appProperties.gitaraShare)) continue;
    // v2.5.74: spisak podeljenog je po uređaju — fajl koji ovaj uređaj ne poznaje je možda važeći link napravljen na
    // DRUGOM uređaju istog naloga (telefon podeli set listu, računar je sutradan obriše). Briše se samo ono što je
    // ovaj uređaj sam napravio; fajlovi bez oznake uređaja (stariji) se ne diraju.
    if (!f.appProperties.dev || f.appProperties.dev !== devId()) continue;
    if (Date.now() - (Date.parse(f.createdTime) || 0) < ORPHAN_MS) continue; // deljenje je možda upravo u toku (druga kartica)
    await drive.driveApi(`${API}/files/${encodeURIComponent(f.id)}`, { method: 'DELETE' }).catch(() => {});
    n++;
  }
  return n;
}

// ---------------- v1.80: mali podatkovni fajl (napredak učenika za nastavnika) ----------------
// Fajl je u istom folderu, ali bez oznake „gitaraShare“ (čišćenje ga ne dira) i nije u spisku „Deljeno“.
// Čita ga samo onaj ko ima link (nastavnik) — samo brojevi, bez pesama i snimaka.
const DATA_MIME = 'application/json';
/** v2.5.74: prijava za deljenje — tiho, ili (interactive) uz pitanje „Poveži“. Vraća drive modul ili null. */
export async function shareAuth(interactive = false) {
  if (navigator.onLine === false) return null;
  const drive = await import('./drive.js');
  try { await drive.shareToken({ interactive: false }); return drive; }
  catch {
    if (!interactive) return null;
    const ok = await dialog({ title: t('share.needTitle'), body: t('share.needBody'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('share.connect'), value: 'go', kind: 'primary' }] });
    if (ok !== 'go') return null;
    try { await drive.shareToken({ interactive: true }); return drive; } catch { toast(t('share.failed'), 'error'); return null; }
  }
}
/** Upiši (ili napravi) javni fajl za čitanje sa linkom. Vraća id fajla ili '' (bez mreže / bez Google naloga). */
export async function putData(fileId, text, { interactive = false, name = 'MARLI.json' } = {}) {
  if (globalThis.__marliTest?.putData) return globalThis.__marliTest.putData(fileId, text); // samo testovi
  if (navigator.onLine === false) return '';
  const drive = await import('./drive.js');
  try { await drive.shareToken({ interactive: false }); }
  catch {
    if (!interactive) return '';
    const ok = await dialog({ title: t('share.needTitle'), body: t('share.needBody'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('share.connect'), value: 'go', kind: 'primary' }] });
    if (ok !== 'go') return '';
    try { await drive.shareToken({ interactive: true }); } catch (e) { if (e && ['stuck', 'denied', 'auth', 'helper', 'popup'].includes(e.code)) throw e; toast(t('share.failed'), 'error'); return ''; } // v1.84: razlog ide pozivaocu (napredak nudi „porukom“)
  }
  if (fileId) {
    try { await drive.driveApi(`${UPLOAD}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': DATA_MIME }, body: text }); return fileId; }
    catch (e) { if (!e || e.code !== 'notfound') { if (interactive) throw e; return ''; } }
    // v2.5.68: stari fajl (stara veza) — ako ga je drugi uređaj istog naloga već preselio („preseljeno na …“), piši tamo,
    // ne pravi još jedan nov fajl (učenik prati belešku i čita samo taj jedan)
    const cur = await readData(fileId).catch(() => null);
    // v2.5.86: fajl trenutno nije mogao da se pročita (Google usporio, mreža) — NE pravi nov fajl (tako je nastajalo drugo
    // sanduče koje učenik nikad ne čita); pokušaj kasnije
    if (cur === null) return '';
    let mv = cur && !cur.gone && typeof cur.moved === 'string' && /^[\w-]{6,}$/.test(cur.moved) && cur.moved !== fileId ? cur.moved : '';
    // v2.5.86: drugi uređaj možda baš sada seli ovaj fajl (napravio je novi, beleška „preseljeno“ stiže za tren) — pogledaj još jednom
    if (!mv && cur && !cur.gone) {
      await new Promise((r) => setTimeout(r, 4000));
      const c2 = await readData(fileId).catch(() => null);
      if (c2 === null) return '';
      mv = !c2.gone && typeof c2.moved === 'string' && /^[\w-]{6,}$/.test(c2.moved) && c2.moved !== fileId ? c2.moved : '';
    }
    if (mv) {
      try { await drive.driveApi(`${UPLOAD}/files/${encodeURIComponent(mv)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': DATA_MIME }, body: text }); return mv; }
      catch (e) { if (!e || e.code !== 'notfound') { if (interactive) throw e; return ''; } }
    }
  }
  const make = async () => {
    const { boundary, body } = (() => { const b = 'gsh' + Math.random().toString(36).slice(2); return { boundary: b, body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, mimeType: DATA_MIME, parents: [folder], appProperties: { marliData: '1' } })}\r\n--${b}\r\nContent-Type: ${DATA_MIME}\r\n\r\n`, text, `\r\n--${b}--`]) }; })();
    const r = await (await drive.driveApi(`${UPLOAD}/files?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body })).json();
    if (!r || !r.id) throw new Error(t('share.failed'));
    return r.id;
  };
  let folder = await ensureFolder(drive), id;
  try { id = await make(); }
  catch (e) { if (!e || e.code !== 'notfound') throw e; await settings.remove('shareFolder2'); folder = await ensureFolder(drive); id = await make(); }
  try { await ensurePublic(drive, id, true); }
  catch (e) { await drive.driveApi(`${API}/files/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {}); throw e; }
  return id;
}
/** Obriši podatkovni fajl (isključeno deljenje napretka). */
export async function deleteData(fileId) {
  if (!fileId) return;
  if (globalThis.__marliTest?.delData) return globalThis.__marliTest.delData(fileId);
  const drive = await import('./drive.js');
  try { await drive.shareToken({ interactive: false }); await drive.driveApi(`${API}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' }); }
  catch (e) { if (e && e.code === 'notfound') return; throw e; }
}
/** Pročitaj javni fajl (bez prijave). Vraća objekat, { gone: true } ako fajla više nema, ili null (greška / bez mreže). */
export async function readData(fileId) {
  const { SHARE_API_KEY } = await import('./shareConfig.js');
  try {
    const G = await import('./driveGate.js');
    if (G.cooling()) return null; // v2.4.11: Google je tražio pauzu — „nije moglo sad“, ne „obrisano“
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&key=${encodeURIComponent(SHARE_API_KEY)}`, { cache: 'no-store' });
    if (r.status === 403 || r.status === 429) {
      // v2.4.11: 403 „rateLimitExceeded“ NIJE obrisan fajl (ranije je plan nastavnika nestajao kad Google uspori)
      let reason = ''; try { const j = await r.clone().json(); reason = (j.error && ((j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || j.error.status || j.error.message)) || ''; } catch {}
      if (G.isRate(r.status, reason)) { G.noteRate(); return null; }
    }
    if (r.status === 404) return { gone: true };
    if (r.status === 403) return null; // v2.5.66: zabranjen pristup (npr. ključ bez Drive API-ja) NIJE obrisan fajl — ranije je to brisalo plan učeniku
    if (!r.ok) return null;
    G.noteOk();
    return JSON.parse(await r.text());
  } catch { return null; }
}

/** v1.84: mali podaci u samom linku (napredak porukom, bez Google naloga) — jedino mesto koje pravi takav link. */
export async function packLinkData(o) { const LZ = (await import('./lzstring.js')).default; return LZ.compressToEncodedURIComponent(JSON.stringify(o)); }

// ---------------- v2.5.66: prelazak na novu Google vezu ----------------
/** Deljena pesma / set lista sa stare veze → nov javni fajl na novoj vezi (isti sadržaj). Vraća { id, hash } ili null
 *  (pesma više ne postoji). Stari fajl dobija „preseljeno“ (migLinks.js) — stari link i dalje radi. */
export async function republishShare(r) {
  const item = await itemFromKey(r.key);
  if (!item) return null;
  const drive = await import('./drive.js');
  await drive.shareToken({ interactive: false });
  const file = await buildShareFile(item);
  const id = await createFile(drive, await ensureFolder(drive), `${safeFileName(item.name)}${FILE_EXT}`, file.text, r.key);
  try { await ensurePublic(drive, id, true); } catch (e) { await drive.driveApi(`${API}/files/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {}); throw e; }
  return { id, hash: file.hash };
}
/** Spisak deljenog posle prelaska (novi id-jevi; stari ostaju u oldId za kasnije čišćenje). */
export async function replaceShares(map) {
  const list = await getShares();
  for (const r of list) { const n = map[r.fileId]; if (n && n.id) Object.assign(r, { oldId: r.fileId, fileId: n.id, hash: n.hash || r.hash, v2: 1 }); }
  await saveShares(list);
}
