// v2.5.82: delovi u pesmi za grupni čas (nastavnik i agenti za igre): nastavnik svakom učeniku dodeli deo pesme —
// Ritam, Lako (lakši hvatovi), Bas (samo najdublja žica akorda) ili Melodija. Deo stiže SAMO tom učeniku kroz njegovo
// sanduče (nikad imena u javnom linku za čas). Kod učenika: obaveštenje i traka „Tvoj deo“ na pesmi, sa savetom.
import { t } from './i18n.js';
import { esc, dialog, toast } from './ui.js';

export const PARTS = ['ritam', 'lako', 'bas', 'mel'];
const clip = (s, n) => String(s || '').trim().slice(0, n);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj').replace(/[^a-z0-9]+/g, ' ').trim();
export const partKeyOf = (title, artist = '') => norm(title) + '|' + norm(artist);

/** Nastavnik: izaberi pesmu i deo za svakog učenika grupe, pa pošalji (samo povezanim učenicima). */
export async function partsFlow(sts) {
  sts = sts.filter(Boolean); if (sts.length < 2) return 0;
  const { songs } = await import('./db.js');
  const lib = (await songs.list()).filter((s) => !s.deleted && !s.recording).sort((a, b) => String(a.title).localeCompare(String(b.title), 'sr'));
  if (!lib.length) { toast(t('plan.noLib')); return 0; }
  const sid = await dialog({ title: t('cpart.pickSong'), className: 'dlg-stack', buttons: [...lib.slice(0, 80).map((s) => ({ label: s.title + (s.artist ? ' — ' + s.artist : ''), value: s.id })), { label: t('common.cancel'), value: null, kind: 'ghost' }] });
  const song = lib.find((s) => s.id === sid); if (!song) return 0;
  const pick = new Map(sts.map((s, i) => [s.id, PARTS[i % PARTS.length]]));
  const body = () => `<p class="small muted">${esc(t('cpart.sub', { s: song.title }))}</p><div class="set-grp">${sts.map((s) => `<div class="tch-row cpart-row"><span><b>${esc(s.name)}</b>${s.box && s.box.f ? '' : `<small class="muted">${esc(t('les.groupNoBox'))}</small>`}</span>
    <div class="seg-tabs cpart-seg" role="radiogroup">${PARTS.map((p) => `<button type="button" role="radio" class="${pick.get(s.id) === p ? 'active' : ''}" aria-checked="${pick.get(s.id) === p}" data-cps="${esc(s.id)}" data-cp="${p}">${esc(t('cpart.p.' + p))}</button>`).join('')}</div></div>`).join('')}</div>
    <p class="tch-lock">🔒 ${esc(t('cpart.lock'))}</p>`;
  const p = dialog({ title: t('cpart.title'), html: true, className: 'tch-dlg cpart-dlg', body: `<div id="cpBody">${body()}</div>`, buttons: [{ label: t('common.cancel'), value: null }, { label: t('cpart.send'), value: 'ok', kind: 'primary' }] });
  const box = [...document.querySelectorAll('.modal-backdrop')].pop();
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-cp]'); if (!b) return; pick.set(b.dataset.cps, b.dataset.cp); box.querySelector('#cpBody').innerHTML = body(); });
  if ((await p) !== 'ok') return 0;
  const B = await import('./teachBox.js'); let ok = 0;
  for (const s of sts) {
    if (!(s.box && s.box.f)) continue;
    const part = pick.get(s.id);
    if (await B.boxPut(s.id, [{ key: 'part:' + song.id, kind: 'part', at: Date.now(), part, song: { t: clip(song.title, 80), a: clip(song.artist, 60) }, name: t('cpart.itemName', { s: clip(song.title, 60) }) }]).catch(() => false)) ok++;
  }
  toast(ok ? t('cpart.sent', { n: ok }) : t('box.failed'), ok ? '' : 'error');
  return ok;
}

/** Učenik: deo stigao iz sanduča. Čuva se uz nastavnika (myTeacher.parts, sinhronizuje se). */
export async function receivePart(it, m) {
  if (!PARTS.includes(it.part) || !it.song || !clip(it.song.t, 80)) return null;
  const T = await import('./teach.js'); const cur = (await T.getMyTeacher()) || m;
  const key = partKeyOf(it.song.t, it.song.a);
  const parts = { ...(cur.parts || {}), [key]: { p: it.part, t: clip(it.song.t, 80), at: Number(it.at) || Date.now() } };
  const keep = Object.fromEntries(Object.entries(parts).sort((a, b) => b[1].at - a[1].at).slice(0, 40));
  await T.setMyTeacher({ ...cur, parts: keep });
  const { songs } = await import('./db.js'); const P = await import('./plan.js');
  const s = P.findSong((await songs.list()).filter((x) => !x.deleted), { t: it.song.t, a: it.song.a || '' });
  return { t: t('cpart.nt', { p: t('cpart.p.' + it.part), s: it.song.t }), s: t('cpart.tip.' + it.part), ...(s ? { href: '#/pesma/' + encodeURIComponent(s.id) } : {}) };
}

/** Učenik: traka „Tvoj deo“ na pesmi (ili ništa). */
export async function partBannerHTML(song) {
  const T = await import('./teach.js'); const m = await T.getMyTeacher().catch(() => null);
  const x = m && m.parts && (m.parts[partKeyOf(song.title, song.artist)] || Object.values(m.parts).find((v) => norm(v.t) === norm(song.title)));
  if (!x || !PARTS.includes(x.p)) return '';
  return `<div class="set-grp cpart-ban"><div class="tch-row"><span class="sr-ic" aria-hidden="true">🎸</span><span><b>${esc(t('cpart.yours', { p: t('cpart.p.' + x.p) }))}</b><small>${esc(t('cpart.tip.' + x.p))}</small></span></div></div>`;
}
