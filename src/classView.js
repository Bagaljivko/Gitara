// v2.5.74: „Link za čas“ — šta vidi onaj ko otvori link (#c/<fajl>): samo pesme tog časa, bez prijave i bez menija.
// Privremeni prikaz: ništa se ne čuva u biblioteku dok se ne dodirne „Sačuvaj u moje pesme“ (to je obično uvoženje #d/…).
// #c/<fajl> = spisak pesama; #c/<fajl>?i=N = sviranje („Sviraj“ scena, stage.js u režimu posetioca). Link ostaje u adresi.
// Uređaj pamti samo poslednji otvoreni čas (localStorage „marli-class-last“, samo ovaj uređaj) — red „Tvoj čas“ u Pesmama.
import { t, songsCount } from './i18n.js';
import { esc, toast } from './ui.js';
import { dn } from './naming.js';

const LAST = 'marli-class-last';
const POLL_MS = () => globalThis.__marliTest?.classPollMs || 60000; // (testovi: kraće)
let cur = null;      // { fileId, name, by, songs, hash }
let fresh = null;    // noviji sadržaj koji je nastavnik u međuvremenu sačuvao (čeka „Osveži“)
let pollT = 0, told = false;

export const lastClass = () => { try { const o = JSON.parse(localStorage.getItem(LAST) || 'null'); return o && /^[A-Za-z0-9_-]{10,100}$/.test(o.f || '') ? o : null; } catch { return null; } };
export const forgetClass = () => { try { localStorage.removeItem(LAST); } catch {} };
const remember = (c) => { try { localStorage.setItem(LAST, JSON.stringify({ f: c.fileId, name: c.name, by: c.by })); } catch {} };

const urlOf = async (fileId, q) => { const { SHARE_API_KEY } = await import('./shareConfig.js'); return `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${q}&key=${encodeURIComponent(SHARE_API_KEY)}`; };
/** Kada je fajl poslednji put menjan (mali zahtev — za proveru „ima li novog“); '' ako se ne zna. */
async function stamp(fileId) {
  try { const r = await fetch(await urlOf(fileId, 'fields=modifiedTime'), { cache: 'no-store' }); if (r.status === 404) return 'gone'; if (!r.ok) { if (r.status === 403 || r.status === 429) (await import('./driveGate.js')).noteRate(); return ''; } return String((await r.json()).modifiedTime || ''); } catch { return ''; }
}
/** Pesme časa sa linka. Dodir posetioca uvek pokuša (ne čeka pauzu koju je Google tražio za pozadinske poslove). */
async function load(fileId) {
  const { parseShareFile } = await import('./shareCode.js');
  let o;
  try {
    const r = await fetch(await urlOf(fileId, 'alt=media'), { cache: 'no-store' });
    if (r.status === 404) return { gone: true };
    if (!r.ok) return { off: true }; // 403 / 429 (Google usporava) ili greška servera — NIJE „link ne radi“
    const txt = await r.text();
    try { o = JSON.parse(txt); } catch { return { gone: true }; } // javni fajl koji nije link za čas
  } catch { return { off: true }; }
  try {
    const pkg = await parseShareFile(JSON.stringify(o));
    return { fileId, name: pkg.name || o.name || '', by: typeof o.by === 'string' ? o.by : '', hash: o.hash + '|' + (o.by || ''), songs: pkg.songs.map((s, k) => ({ ...s, id: 'cas' + k })), at: await stamp(fileId) };
  } catch (e) { return e && e.code === 'NEWER' ? { newer: true } : { gone: true }; }
}
function poll() {
  clearInterval(pollT);
  pollT = setInterval(async () => {
    if (!location.hash.startsWith('#c/') || !cur) { clearInterval(pollT); return; }
    if (document.hidden || navigator.onLine === false || (await import('./driveGate.js')).cooling()) return;
    const at = await stamp(cur.fileId);
    if (!at || at === 'gone' || at === cur.at || (fresh && fresh.at === at)) return; // nema promene (ili se ne zna) — ceo fajl se ne preuzima
    const n = await load(cur.fileId).catch(() => null);
    if (!n || !n.songs) return;
    if (n.hash === cur.hash) { cur.at = n.at; return; }
    fresh = n;
    if (/\?i=/.test(location.hash)) { if (!told) { told = true; toast(t('cls.changedStage')); } }
    else document.dispatchEvent(new Event('marli-class-fresh'));
  }, POLL_MS());
}

export async function renderClass(root, hash) {
  const m = /^#c\/([A-Za-z0-9_-]{10,100})(?:\?(.*))?$/.exec(hash || '');
  const view = document.createElement('section'); view.className = 'view shared-view cls-view';
  root.replaceChildren(view);
  const card = (title, body, label, on) => {
    view.innerHTML = `<div class="card add-card"><h2>${esc(title)}</h2><p class="muted">${esc(body)}</p><div class="row wrap"><button type="button" class="btn primary" id="clsBtn">${esc(label)}</button></div></div>`;
    view.querySelector('#clsBtn').addEventListener('click', on);
  };
  const home = () => location.replace(location.pathname + '#/pesme');
  if (!m) { card(t('cls.goneT'), t('cls.goneB'), t('cls.open'), home); return; }
  const fileId = m[1], base = '#c/' + fileId, params = new URLSearchParams(m[2] || '');
  if (!cur || cur.fileId !== fileId) {
    view.innerHTML = `<p class="muted">${esc(t('share.r.loading'))}</p>`;
    const r = await load(fileId);
    if (!location.hash.startsWith(base)) return;
    if (r.gone) { const l = lastClass(); if (l && l.f === fileId) forgetClass(); card(t('cls.goneT'), t('cls.goneB'), t('cls.open'), home); return; }
    if (r.newer) { card(t('cls.newerT'), t('cls.newerB'), t('cls.retry'), () => location.reload()); return; }
    if (r.off) { card(t('cls.offT'), t('cls.offB'), t('cls.retry'), () => renderClass(root, location.hash)); return; }
    cur = r; fresh = null; told = false;
    remember(cur);
  }
  poll();
  if (params.has('i')) {
    const { renderStage } = await import('./stage.js');
    return renderStage(root, 'cas:' + fileId, params, { name: cur.name, songs: cur.songs, base, exit: () => { if (window.__marliBackTo) window.__marliBackTo(base); else location.hash = base; } });
  }
  const draw = () => {
    const sub = (s) => [s.artist, s.capo ? t('cls.capo', { n: s.capo }) : '', s.key && !(s.transpose || 0) ? dn(s.key) : ''].filter(Boolean).join(' · ');
    view.innerHTML = `${fresh ? `<div class="card box-new cls-new"><span>${esc(t('cls.changed'))}</span><button type="button" class="btn primary" id="clsFresh">${esc(t('cls.refresh'))}</button></div>` : ''}
      <h1>${esc(cur.name || t('cls.link'))}</h1>
      <p class="sch-sub">${esc([cur.by ? t('cls.by', { who: cur.by }) : '', songsCount(cur.songs.length)].filter(Boolean).join(' · '))}</p>
      <button type="button" class="btn primary wide cls-play" data-i="0">▶ ${esc(t('cls.play'))}</button>
      <p class="tch-sec">${esc(t('cls.songs'))}</p>
      <div class="set-grp">${cur.songs.map((s, k) => `<button type="button" class="tch-row" data-i="${k}"><span class="sr-ic" aria-hidden="true"><b>${k + 1}</b></span><span><b>${esc(s.title || '')}</b><small>${esc(sub(s))}</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>
      <button type="button" class="btn wide cls-save" id="clsSave">${esc(t('cls.save'))}</button>
      <p class="muted small">${esc(t('cls.tmp'))}</p>
      <p class="cls-open"><a class="linkish" href="#/pesme">${esc(t('cls.open'))}</a></p>`;
  };
  draw();
  const onFresh = () => { if (view.isConnected) draw(); else document.removeEventListener('marli-class-fresh', onFresh); };
  document.addEventListener('marli-class-fresh', onFresh);
  view.addEventListener('click', (e) => {
    if (e.target.closest('#clsFresh')) { if (fresh) { cur = fresh; fresh = null; told = false; remember(cur); } draw(); return; }
    if (e.target.closest('#clsSave')) { import('./shareService.js').then((S) => { location.hash = S.importHashOf(fileId); }); return; }
    const b = e.target.closest('[data-i]'); if (b) location.hash = `${base}?i=${Number(b.dataset.i) || 0}`;
  });
}
