// v2.5.90: prijem na novoj adresi (#/prijem, otvara ga predaja.html sa stare adrese; ili fajl iz „Vrati iz fajla“).
// Pre ostatka aplikacije: ništa od podrazumevanih podešavanja ne sme da se upiše dok stiže prava baza.
// Prazna adresa → tačna kopija; inače pita i dodaje samo ono što nedostaje. Posle upisa provera stavku po stavku;
// ako ne prođe — upisano se uklanja i stara adresa dobija „nije stiglo“. „Gotovo“ se pamti tek posle provere.
import { t, countOf } from './i18n.js';
import { esc } from './ui.js';
import { open, settings, LIST_KEYS, WHOLE_KEYS, PREF_KEYS } from './db.js';
import { nextVersion } from './syncClock.js';
import { EXCL_SETTINGS, EXCL_LOCAL } from './backups.js';
import { screen, closeGate } from './migrate.js';
import * as H from './handoff.js';
import { APP_VERSION } from './version.js';
import { canPromptInstall, promptInstall, isIOS, isStandalone } from './install.js';

const FAILS = 'marli-recv-fails';
const num = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const W = { s: { sr: ['pesma', 'pesme', 'pesama'], en: ['song', 'songs'] }, l: { sr: ['lista', 'liste', 'lista'], en: ['list', 'lists'] }, u: { sr: ['učenik', 'učenika', 'učenika'], en: ['student', 'students'] }, i: { sr: ['stavka', 'stavke', 'stavki'], en: ['item', 'items'] } };
const sumLine = (c) => [countOf(c.songs, W.s), countOf(c.lists, W.l), countOf(c.students, W.u)].join(' · ');
const ev = (ok, c, mode, n = 0) => import('./feedback.js').then((F) => F.sendEvent({ step: 'nova adresa', ok: ok ? 'da' : 'ne', note: `${mode} · ${sumLine(c)} · ${c.all}${n ? ' · nedostaje ' + n : ''}` })).catch(() => {});
let next = ''; // v2.5.90: deljeni link sa stare adrese (prosleđivač) — posle prijema se otvara baš on
const toApp = () => { closeGate(); location.replace(next || location.pathname + '#/'); if (!next) location.reload(); };
// dodavanje: prijava, nalog i uređaj ove adrese ostaju njeni; dodato čeka slanje sa ovog uređaja
const addOpts = () => ({ ver: () => nextVersion(), skip: EXCL_SETTINGS, skipLocal: EXCL_LOCAL, lists: LIST_KEYS,
  syncKey: (k) => (WHOLE_KEYS.includes(k) ? k : PREF_KEYS.includes(k) ? 'pref:' + k : k === 'geminiKey' ? 'secret' : null) });
const safeNext = (n) => (typeof n === 'string' && /^\/(?!\/)/.test(n) && !/[\r\n]/.test(n) ? n : '');

/** Primeni paket (iz prozora stare adrese ili iz fajla). reply: poruka staroj adresi (ili ništa za fajl). */
async function apply(p, reply = null) {
  const fromWin = !!reply; reply = reply || (() => {});
  next = safeNext(p.next);
  const db = await open();
  const cur = await H.pack(db), sent = H.counts(p);
  let mode = H.isEmpty(cur) && p.mode !== 'add' ? 'clone' : 'add';
  if (mode === 'add' && p.mode !== 'add') {
    const c = H.counts(cur);
    const r = await screen({ h: t('rcv.hasT'), p: esc(t('rcv.hasP')),
      rows: [['♪', t('rcv.here'), sumLine(c)], ['↓', t('rcv.coming'), sumLine(sent)]], btn: t('rcv.addBtn'), sub: t('rcv.addSub'), alt: t('rcv.notNow') });
    if (r !== 'go') { reply({ t: 'marli-done', ok: false, cancel: 1 }); return toApp(); }
  }
  screen({ h: t('rcv.busyT'), p: esc(t('rcv.busyP')), prog: { pct: 60, t: t('rcv.checking') } });
  let info, miss;
  if (mode === 'clone') p = H.fresh(p); // nov uređaj za sinhronizaciju (isti podaci) — nikad dva uređaja sa istim imenom
  try {
    info = mode === 'clone' ? await H.writeClone(db, p) : await H.writeAdd(db, p, addOpts());
    if (mode === 'add') for (const m of info.merged) await settings.set(m.key, m.value); // podešavanja upisuje aplikacija — idu i u sinhronizaciju
    if (navigator.webdriver && globalThis.__marliHandoff?.drop) await new Promise((r) => { const x = db.transaction('songs', 'readwrite'); x.objectStore('songs').delete(p.stores.songs[0][0]); x.oncomplete = r; }); // samo test: izgubljena pesma
    const got = await H.pack(db);
    miss = mode === 'clone' ? H.missing(p, got) : H.missingAdded(info, got);
  } catch (e) { miss = [{ store: 'error', key: String((e && e.message) || e) }]; }
  if (miss.length) {
    try { await H.undo(db, cur, info && info.ls); } catch {} // baza tačno kao pre prenosa
    const f = num(FAILS) + 1; try { localStorage.setItem(FAILS, String(f)); } catch {}
    ev(false, sent, mode, miss.length); reply({ t: 'marli-done', ok: false, n: miss.length });
    await screen({ h: t('rcv.failT'), p: esc(t('rcv.failP')) + (f > 1 ? '<br><br>' + esc(t('rcv.fileWay')) : ''), rows: [['!', t('rcv.missing', { n: miss.length }), t('rcv.nothing'), 'mig-warn']], btn: t(fromWin ? 'rcv.close' : 'rcv.toApp') });
    if (fromWin) { window.close(); return; } // prozor je otvorila stara adresa — nazad tamo (ne u praznu aplikaciju)
    return toApp();
  }
  const got = H.counts(await H.pack(db));
  try { localStorage.setItem('marli-received', JSON.stringify({ at: Date.now(), from: p.from, mode })); localStorage.removeItem(FAILS); } catch {}
  ev(true, got, mode); reply({ t: 'marli-done', ok: true, counts: got });
  return done(got, H.syncOn(p));
}

/** „Sve je stiglo“ + dodavanje na početni ekran (nova ikonica). */
async function done(c, sync) {
  for (;;) {
    const can = canPromptInstall(), ios = isIOS() && !isStandalone();
    const icon = '<img src="icons/marli-192.png" alt="">';
    const rows = [
      ['✓', t('rcv.songs'), String(c.songs), 'mig-ok'], ['✓', t('rcv.lists'), String(c.lists), 'mig-ok'],
      ...(c.students ? [['✓', t('rcv.students'), String(c.students), 'mig-ok']] : []),
      ['✓', t('rcv.settings'), t('rcv.all'), 'mig-ok'],
      ...(sync ? [['⟳', t('rcv.syncT'), t('rcv.syncS')]] : []),
      ['📱', t('rcv.devT'), t('rcv.devS')],
    ];
    // ikonica: slika u pločici (redovi su tekst, pa se ubacuje posle)
    const p = screen({ h: t('rcv.doneT'), p: esc(t('rcv.doneP')), rows: can || ios ? [...rows, ['', t('rcv.iconT'), ios ? t('rcv.iconIos') : t('rcv.iconS')]] : rows,
      btn: can ? t('rcv.install') : t('rcv.open'), alt: can ? t('rcv.browser') : '' });
    const tiles = document.querySelectorAll('#migGate .mig-rows .sr-ic'); if ((can || ios) && tiles.length) tiles[tiles.length - 1].innerHTML = icon;
    const r = await p;
    if (r === 'go' && can) { await promptInstall(); continue; } // posle instalacije: dugme postaje „Otvori MARLI“
    return toApp();
  }
}

/** #/prijem: čeka paket od stare adrese (otvorila ga je predaja.html), pa primenjuje. Nikad se ne vraća (na kraju osvežava). */
export async function receive() {
  try { navigator.serviceWorker && navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {} // da bi „Dodaj na početni ekran“ bilo moguće
  const op = window.opener;
  const stuck = (note) => H.report('nova: ' + note, APP_VERSION); // zaglavljeno → tabela, samo od sebe
  if (!op) { stuck('otvorena bez stare adrese'); await screen({ h: t('rcv.noOpenerT'), p: esc(t('rcv.noOpenerP')), btn: t('rcv.open') }); return toApp(); }
  const t0 = Date.now(); let pings = 0;
  setTimeout(() => { if (!busy) stuck(`stara adresa ne šalje ${Math.round((Date.now() - t0) / 1000)} s · ${pings} poziva`); }, 20000);
  screen({ h: t('rcv.waitT'), p: esc(t('rcv.waitP')), prog: { pct: 20, t: t('rcv.waiting') } });
  let busy = false;
  const ping = setInterval(() => { pings++; try { op.postMessage({ t: 'marli-ready' }, H.OLD); } catch {} }, 400);
  addEventListener('message', (e) => { // i ponovni pokušaj sa stare adrese stiže ovde (isti prozor)
    if (e.origin !== H.OLD || !e.data || e.data.t !== 'marli-pack' || busy || !H.isRaw(e.data.pack)) return;
    busy = true; clearInterval(ping);
    apply(e.data.pack, (m) => { try { op.postMessage(m, H.OLD); } catch {} }).finally(() => { busy = false; });
  });
  setTimeout(() => { if (!busy && document.querySelector('#migGate')) { clearInterval(ping); stuck('odustala posle 60 s'); screen({ h: t('rcv.lateT'), p: esc(t('rcv.lateP')), btn: t('rcv.open') }).then(toApp); } }, 60000);
  return new Promise(() => {});
}

/** Fajl iz „Vrati iz fajla“ (iPhone): isti tok, bez prozora stare adrese. */
export async function receiveFile(data) { return apply(H.decode(data)); }
