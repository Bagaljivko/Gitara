// v2.5.85: ponavljanje naučenih pesama (razmaci rastu): pesma spremna u Vežbama (80+ na svim delovima ili cela pesma)
// vraća se na „Ponovi“ posle 7, pa 14, 30 i 60 dana bez sviranja. Svaki put kad je odsviraš posle roka, razmak se
// produži. Zapis 'songReview' { id: { k, last } } se sinhronizuje. Ništa se ne briše ni ne menja u pesmi.
import { settings, songs as db } from './db.js';
import { t } from './i18n.js';
import { esc } from './ui.js';

export const STEPS = [7, 14, 30, 60];
const dn = (s) => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? Math.round(new Date(y, m - 1, d).getTime() / 864e5) : 0; };
const todayN = () => Math.round(new Date(new Date().setHours(0, 0, 0, 0)).getTime() / 864e5);

/** Čista logika (testira se): recs = practice.songs, rev = 'songReview'. Vraća { due: [{ id, days, k }], rev, changed }. */
export function reviewState(recs, rev, isReady, today = todayN()) {
  const out = []; const next = { ...rev }; let changed = false;
  for (const [id, parts] of Object.entries(recs || {})) {
    if (!isReady(parts)) continue;
    const last = Math.max(0, ...Object.values(parts || {}).map((r) => dn(r && r.lastDay)));
    if (!last) continue;
    let r = next[id] || { k: 0, last };
    // odsvirana posle roka → sledeći razmak duži
    if (last > r.last) { if (last - r.last >= STEPS[Math.min(r.k, STEPS.length - 1)]) r = { k: Math.min(r.k + 1, STEPS.length - 1), last }; else r = { ...r, last }; }
    if (!next[id] || next[id].k !== r.k || next[id].last !== r.last) { next[id] = r; changed = true; }
    const gap = today - last;
    if (gap >= STEPS[Math.min(r.k, STEPS.length - 1)]) out.push({ id, days: gap, k: r.k });
  }
  out.sort((a, b) => b.days - a.days);
  return { due: out, rev: next, changed };
}

/** Škola → Progres: kartica „Ponovi naučene pesme“ (najviše 3). */
export async function drawReview(el) {
  if (!el) return;
  const S = await import('./statsView.js');
  const st = (await settings.get('practice', null)) || {};
  const rev = (await settings.get('songReview', null)) || {};
  const r = reviewState(st.songs || {}, rev, (parts) => S.readinessOf(parts) === 'ready');
  if (r.changed) await settings.set('songReview', Object.fromEntries(Object.entries(r.rev).slice(-300)));
  const rows = [];
  for (const x of r.due) { const s = await db.get(x.id).catch(() => null); if (s && !s.deleted) rows.push({ ...x, title: s.title || '' }); if (rows.length >= 3) break; }
  if (!rows.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="tch-sec"><span>${esc(t('rv.head'))}</span></div><div class="set-grp">${rows.map((x) => `<a class="tch-row" href="#/vezbe/pesma/${encodeURIComponent(x.id)}"><span class="sr-ic" aria-hidden="true">🔁</span><span><b>${esc(x.title)}</b><small>${esc(t('rv.sub', { n: x.days }))}</small></span><span class="chev" aria-hidden="true">›</span></a>`).join('')}</div>`;
}
