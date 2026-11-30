// v2.5.81: nastavnik — nedeljni pregled na telefonu (isto što i tabla na računaru, u dva broja) i
// „Izveštaj za roditelja“: kratak tekst o nedelji učenika koji nastavnik pošalje sam (poruka / kopiraj). Ništa se ne
// šalje automatski i ništa se ne čuva — tekst se pravi iz napretka koji učenik već deli i iz beleške sa časa.
import { t } from './i18n.js';
import { esc, toast } from './ui.js';

const dShort = (ms) => { const d = new Date(ms); return `${d.getDate()}. ${d.getMonth() + 1}.`; };

/** Tekst izveštaja (čista funkcija — testira se). w = thisWeek(napredak) ili null. */
export function reportText({ name, teacher, w, hw = '', tasks = null, next = 0, when = null, dur = (ms) => `${Math.round(ms / 60000)} min` }) {
  const L = [t('rep.head', { name })];
  if (w) {
    const days = w.days.filter((x) => x > 0).length;
    L.push(w.total ? t('rep.practiced', { d: dur(w.total), n: days }) : t('rep.none'));
    if (w.streak > 1) L.push(t('rep.streak', { n: w.streak }));
    const best = (w.songs || []).slice().sort((a, b) => b.to - a.to)[0];
    if (best) L.push(t('rep.song', { s: best.title, p: best.to }));
  } else L.push(t('rep.noShare'));
  if (tasks && tasks.n) L.push(t('rep.tasks', { d: tasks.d, n: tasks.n }));
  if (hw) L.push(t('rep.hw', { hw }));
  if (next && when) L.push(t('rep.next', { w: when(next) }));
  L.push('', t('rep.sign', { t: teacher || t('tch.teacher') }));
  return L.join('\n');
}

/** Nastavnik: sastavi i podeli (ili kopiraj) izveštaj za roditelja. */
export async function parentReport(s) {
  const P = await import('./progress.js'); const T = await import('./teach.js');
  const pr = s.prog ? await P.studentProgress(s, { fresh: true }).catch(() => null) : null;
  const w = pr && !pr.err && !pr.gone ? P.thisWeek(pr) : null;
  const { fmtDur } = await import('./statsView.js');
  const L = await import('./lessons.js'); const S = await import('./schedule.js');
  const tk = pr && pr.tasks ? Object.values(pr.tasks) : [];
  const text = reportText({ name: s.name, teacher: await T.teacherName(), w, hw: String(((s.notes || [])[0] || {}).hw || '').trim(),
    tasks: tk.length ? { d: tk.filter((x) => x[1]).length, n: tk.length } : null, next: S.nextOf(s) || s.next || 0, when: L.lessonWhen, dur: fmtDur });
  const { dialog } = await import('./ui.js'); const SS = await import('./shareService.js');
  const v = await dialog({ title: t('rep.title', { name: s.name }), html: true, className: 'tch-dlg', body: `<pre class="rep-pre">${esc(text)}</pre><p class="tch-lock">🔒 ${esc(t('rep.lock'))}</p>`,
    buttons: [{ label: t('common.cancel'), value: null }, { label: t('rep.copy'), value: 'copy', ...(SS.canShareText() ? {} : { kind: 'primary' }) }, ...(SS.canShareText() ? [{ label: t('rep.share'), value: 'share', kind: 'primary' }] : [])] });
  if (v === 'share') await SS.shareText(text);
  if (v === 'copy') { try { await navigator.clipboard.writeText(text); toast(t('rep.copied')); } catch { toast(t('common.error'), 'error'); } }
}

/** Telefon, Učenici: „Ove nedelje“ — koliko je učenika vežbalo i ukupno vreme (samo oni koji dele napredak). */
export async function drawWeek(el) {
  if (!el) return;
  const T = await import('./teach.js'); const P = await import('./progress.js');
  const list = (await T.getStudents()).filter((s) => s.prog); if (!list.length) return;
  const wait = (pr) => Promise.race([pr, new Promise((r) => setTimeout(() => r(null), 5000))]);
  const ws = (await Promise.all(list.map((s) => wait(P.studentProgress(s)).catch(() => null)))).map((p) => P.thisWeek(p)).filter(Boolean);
  if (!ws.length || !el.isConnected) return;
  const { fmtDur } = await import('./statsView.js');
  const did = ws.filter((w) => w.total > 0).length, tot = ws.reduce((a, w) => a + w.total, 0), last = ws.reduce((a, w) => a + w.lastWeek, 0);
  el.innerHTML = `<div class="tch-sec"><span>${esc(t('rep.weekHead'))}</span></div>
    <div class="db-kpis tw-kpis"><div class="db-kpi"><small>${esc(t('prog.kPracticed'))}</small><b>${did} / ${ws.length}</b></div>
    <div class="db-kpi"><small>${esc(t('prog.kTotal'))}</small><b>${esc(fmtDur(tot))}</b>${last || tot ? `<em class="${tot >= last ? 'up' : ''}">${tot >= last ? '+' : '−'}${esc(fmtDur(Math.abs(tot - last)))} ${esc(t('st.vsLast'))}</em>` : ''}</div></div>`;
}
