// v2.5.74: „Link za čas“ kod nastavnika — red u prozoru časa (raspored) i prozor sa listom, QR kodom, kopiranjem i deljenjem.
import { settings } from './db.js';
import { t, songsCount } from './i18n.js';
import { esc, toast, dialog } from './ui.js';
import * as C from './classLink.js';

const CHEV = '<span class="chev" aria-hidden="true">›</span>';
const IC = {
  link: '<svg viewBox="0 0 24 24"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM7.8 16.2a3 3 0 0 1 0-4.2l2-2 1.4 1.4-2 2a1 1 0 0 0 1.4 1.4l2-2 1.4 1.4-2 2a3 3 0 0 1-4.2 0zm5.6-9.8 2-2a3 3 0 0 1 4.2 4.2l-2 2-1.4-1.4 2-2a1 1 0 0 0-1.4-1.4l-2 2z"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z"/></svg>',
  fresh: '<svg viewBox="0 0 24 24"><path d="M12 5V2L8 6l4 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>',
};
const ic = (k) => `<span class="sr-ic" aria-hidden="true">${IC[k]}</span>`;
const lists = async () => ((await settings.get('setlists', [])) || []).filter((x) => x && x.id);
const listOf = async (link) => (link ? (await lists()).find((x) => x.id === link.slId) || null : null);
const subOf = (link, sl) => (sl ? `${sl.name} · ${songsCount((sl.songIds || []).length)}` : link ? `${link.name || ''} · ${songsCount(link.n || 0)}` : t('cls.addList'));

/** Red „Link za čas“ za prozor časa (isti izgled kao ostali redovi). */
export async function classRowHTML(cid, attr = 'data-cls') {
  const link = await C.getLink(cid);
  return `<button type="button" class="tch-row" ${attr}="${esc(cid)}">${ic('link')}<span><b>${esc(t('cls.link'))}</b><small>${esc(subOf(link, await listOf(link)))}</small></span>${CHEV}</button>`;
}
/** Kratak opis za dugme u prozoru jednog učenika. */
export async function classLabel(cid) { const link = await C.getLink(cid); const sl = await listOf(link); return link ? `${t('cls.link')} · ${(sl && sl.name) || link.name || ''}` : t('cls.link'); }
/** Link časa (ili '') — za opis događaja u kalendaru. */
export async function classUrl(cid) { const link = await C.getLink(cid); return link && link.fileId ? C.linkUrl(link.fileId) : ''; }

async function pickList(curId = '') {
  const all = await lists();
  if (!all.length) { await dialog({ title: t('cls.link'), body: t('cls.noLists') }); return ''; }
  return (await dialog({ title: t('cls.pickT'), className: 'dlg-stack', buttons: [...all.map((sl) => ({ label: `${sl.name} · ${songsCount((sl.songIds || []).length)}`, value: sl.id, kind: sl.id === curId ? 'primary' : '' })), { label: t('common.cancel'), value: null, kind: 'ghost' }] })) || '';
}
async function failed(r) {
  if (r.error === 'empty') toast(t('cls.empty'), 'error');
  else if (r.error === 'nolist') toast(t('cls.listGone'), 'error');
  else if (r.error === 'big') toast(t('cls.tooBig'), 'error');
  else if (r.error === 'noauth') { if (navigator.onLine === false) toast(t('share.offline'), 'error'); } // otkazano „Poveži“: bez poruke o grešci
  else if (r.error) toast(t('share.failed'), 'error');
}
/** Sačuvaj listu u link; ako fajla više nema — pitaj (nikad tiho nov link). Vraća zapis linka ili null. */
async function put(cid, slId) {
  let r;
  toast(t('share.making')); // prvo slanje može da potraje nekoliko sekundi (sinhronizacija, pa fajl)
  try { r = await C.attach(cid, slId); } catch (e) { toast((e && e.message) || t('share.failed'), 'error'); return null; }
  if (r.lost) {
    const go = await dialog({ title: t('cls.lostT'), body: t('cls.lostB'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('cls.new'), value: 'go', kind: 'primary' }] });
    if (go !== 'go') return null;
    try { r = await C.renew(cid, slId); } catch (e) { toast((e && e.message) || t('share.failed'), 'error'); return null; }
  }
  if (!r.link) { await failed(r); return null; }
  return r.link;
}
export async function showClassQR(name, url) {
  const { qrSVG } = await import('./qr.js');
  const desk = matchMedia('(min-width: 1100px) and (hover: hover) and (pointer: fine)').matches;
  return new Promise((resolve) => {
    const o = document.createElement('div');
    o.className = 'qr-inv' + (desk ? ' desk' : ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', t('cls.link'));
    o.innerHTML = `<div class="qr-card"><button class="qr-x" aria-label="${esc(t('common.close'))}">✕</button><div class="qr-who"><b>${esc(name)}</b></div>
      <div class="qr-box">${qrSVG(url, { margin: 1 })}</div><p><b>${esc(t('cls.qrScan'))}</b><br>${esc(t('cls.qrThen'))}</p>
      <div class="qr-row"><button class="btn primary" data-q="done">${esc(t('qr.done'))}</button></div></div>`;
    const close = () => { o.remove(); document.removeEventListener('keydown', onKey, true); resolve(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); } }; // Esc zatvara samo QR, ne i prozore ispod
    o.__close = close;
    document.addEventListener('keydown', onKey, true);
    o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('.qr-x, [data-q="done"]')) close(); });
    document.body.appendChild(o);
  });
}

/** Prozor „Link za čas“ za jedan čas (cid = dan + vreme). Bez liste: prvo izbor liste. */
export async function openClassDialog(cid) {
  let link = await C.getLink(cid);
  if (!link) {
    const slId = await pickList(); if (!slId) return;
    link = await put(cid, slId); if (!link) return;
  }
  const S = await import('./shareService.js'); const canShare = S.canShareNative();
  for (;;) {
    const sl = await listOf(link); const url = await C.linkUrl(link.fileId); const name = (sl && sl.name) || link.name || t('cls.link');
    const p = dialog({ title: t('cls.link'), html: true, className: 'tch-dlg cls-dlg', buttons: [], body: `<p class="tch-sec">${esc(t('cls.list'))}</p>
      <div class="set-grp"><button type="button" class="tch-row" data-c="list">${ic('list')}<span><b>${esc(name)}</b><small>${esc(sl ? songsCount((sl.songIds || []).length) : t('cls.listGone'))}</small></span><em class="linkish">${esc(t('cls.change'))}</em></button></div>
      <div class="cls-acts"><button type="button" class="btn primary wide" data-c="qr">${esc(t('cls.qr'))}</button>
        <div class="cls-2"><button type="button" class="btn" data-c="copy">${esc(t('cls.copy'))}</button>${canShare ? `<button type="button" class="btn" data-c="share">${esc(t('cls.share'))}</button>` : ''}</div></div>
      <p class="muted small cls-note">${esc(t('cls.note'))}</p>
      <div class="set-grp"><button type="button" class="tch-row" data-c="new">${ic('fresh')}<span><b>${esc(t('cls.new'))}</b><small>${esc(t('cls.newSub'))}</small></span>${CHEV}</button>
        <button type="button" class="tch-row" data-c="del">${ic('x')}<span><b class="err">${esc(t('cls.remove'))}</b><small>${esc(t('cls.removeSub'))}</small></span>${CHEV}</button></div>` });
    const box = [...document.querySelectorAll('.modal-backdrop')].pop();
    let act = '';
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const c = b.dataset.c;
      if (c === 'copy') { try { await navigator.clipboard.writeText(url); toast(t('share.linkCopied')); } catch { toast(url); } return; }
      if (c === 'share') { await S.shareText(t('cls.msg', { name, link: url })); return; }
      if (c === 'qr') { showClassQR(name, url); return; }
      act = c; box.__close && box.__close();
    });
    await p;
    if (act === 'list') { const slId = await pickList(link.slId); if (slId && slId !== link.slId) { const n = await put(cid, slId); if (n) { link = n; toast(t('cls.saved')); } } continue; }
    if (act === 'new') {
      const go = await dialog({ title: t('cls.new'), body: t('cls.newAsk'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('cls.new'), value: 'go', kind: 'danger' }] });
      if (go === 'go') { try { const r = await C.renew(cid); if (r.link) { link = r.link; toast(t(r.link.old && r.link.old.length ? 'cls.newLater' : 'cls.newDone')); } else await failed(r); } catch (e) { toast((e && e.message) || t('share.failed'), 'error'); } }
      continue;
    }
    if (act === 'del') {
      const go = await dialog({ title: t('cls.remove'), body: t('cls.removeAsk'), buttons: [{ label: t('common.cancel'), value: null }, { label: t('cls.remove'), value: 'go', kind: 'danger' }] });
      if (go === 'go') { toast(t((await C.detach(cid)) ? 'cls.removed' : 'cls.removeLater')); return; }
      continue;
    }
    return;
  }
}
