// v2.5.85: grupni čas — izazov nedelje, zajednički cilj grupe i zagrevanje za sve (agenti za nastavu i igre).
// Izazov: nastavnik izabere jednu vežbu za celu grupu; stiže svakom učeniku kroz njegovo sanduče (kao „Delovi u pesmi“).
// Kod nastavnika se vidi samo KOLIKO je učenika uradilo (bez imena i bez rang liste). Zajednički cilj: minuti vežbanja
// cele grupe ove nedelje, sabrani iz sažetaka napretka (samo zbir). Čuva se u 'classChal' (PREF_KEYS, sinhronizuje se).
import { t } from './i18n.js';
import { esc, dialog, toast } from './ui.js';

export const CH_GAMES = ['pauk', 'promena', 'ritam', 'sluh', 'skale', 'lovac'];
export const GOALS = [0, 60, 120, 300, 600];
const WEEK = 7 * 864e5;
export const WARMUP = '#/vezbe/ritam?' + new URLSearchParams({ rh: 'D-D-D-D-', sig: '4/4', bpm: '70', ch: 'G-C-D-Em' }).toString();
const gName = async (g) => { await import('./practice.js'); return t('pr.g.' + g); }; // nazivi igara su u tekstovima Vežbi

async function all() { const { settings } = await import('./db.js'); const v = await settings.get('classChal', null); return v && typeof v === 'object' ? v : {}; }
async function put(cid, v) {
  const { settings } = await import('./db.js'); const cur = await all();
  const keep = Object.fromEntries(Object.entries({ ...cur, [cid]: v }).filter(([, x]) => x && Date.now() - (Number(x.at) || 0) < 60 * 864e5));
  await settings.set('classChal', keep);
}
/** Važeći izazov (ne stariji od nedelju dana) ili null. */
export function live(c, now = Date.now()) { return c && CH_GAMES.includes(c.g) && now - (Number(c.at) || 0) < WEEK ? c : null; }

/** Čisto (testira se): koliko je učenika uradilo izazov i koliko je minuta grupa vežbala ove nedelje. */
export function tally(weeks, g) {
  let done = 0, ms = 0, known = 0;
  for (const w of weeks) { if (!w) continue; known++; ms += Number(w.total) || 0; if ((w.games || []).some((x) => x && x.id === g && x.n > 0)) done++; }
  return { done, known, min: Math.round(ms / 60000) };
}

/** Red u prozoru grupnog časa (nastavnik). Podnaslov se dopuni kad stignu sažeci. */
export async function rowHTML(cid) {
  const c = live((await all())[cid]);
  const sub = c ? t('chal.rowOn', { g: await gName(c.g) }) : t('chal.rowSub');
  return `<button type="button" class="tch-row" data-gchal="1"><span class="sr-ic" aria-hidden="true">🏁</span><span><b>${esc(t('chal.title'))}</b><small id="chalSub">${esc(sub)}</small></span></button>`
    + `<button type="button" class="tch-row" data-gwarm="1"><span class="sr-ic" aria-hidden="true">🔥</span><span><b>${esc(t('warm.title'))}</b><small>${esc(t('warm.sub'))}</small></span></button>`;
}
export async function fillStatus(box, cid, sts) {
  const c = live((await all())[cid]); if (!c) return;
  const P = await import('./progress.js');
  const weeks = await Promise.all(sts.filter(Boolean).map((s) => P.studentProgress(s).then((p) => P.thisWeek(p)).catch(() => null)));
  const r = tally(weeks, c.g);
  const el = box.querySelector('#chalSub'); if (!el) return;
  el.textContent = t('chal.st', { g: await gName(c.g), d: r.done, n: sts.filter(Boolean).length }) + (c.goal ? ' · ' + t('chal.goalSt', { m: r.min, goal: c.goal }) : '');
}

/** Nastavnik: izaberi vežbu (i po želji cilj grupe) i pošalji svim povezanim učenicima grupe. */
export async function challengeFlow(cid, sts) {
  sts = sts.filter(Boolean); if (!sts.length) return 0;
  const prev = live((await all())[cid]);
  let g = prev ? prev.g : 'pauk', goal = prev ? Number(prev.goal) || 0 : 120;
  const names = Object.fromEntries(await Promise.all(CH_GAMES.map(async (x) => [x, await gName(x)])));
  const body = () => `<p class="small muted">${esc(t('chal.dlgSub'))}</p>
    <p class="tch-sec">${esc(t('chal.game'))}</p><div class="chips ch-chips">${CH_GAMES.map((x) => `<button type="button" class="chip${x === g ? ' active' : ''}" data-chg="${x}">${esc(names[x])}</button>`).join('')}</div>
    <p class="tch-sec">${esc(t('chal.goal'))}</p><div class="chips ch-chips">${GOALS.map((m) => `<button type="button" class="chip${m === goal ? ' active' : ''}" data-chm="${m}">${esc(m ? t('chal.min', { n: m }) : t('chal.noGoal'))}</button>`).join('')}</div>
    <p class="tch-lock">🔒 ${esc(t('chal.lock'))}</p>`;
  const p = dialog({ title: t('chal.title'), html: true, className: 'tch-dlg', body: `<div id="chBody">${body()}</div>`, buttons: [{ label: t('common.cancel'), value: null }, { label: t('chal.send'), value: 'ok', kind: 'primary' }] });
  const box = [...document.querySelectorAll('.modal-backdrop')].pop();
  box.addEventListener('click', (e) => { const a = e.target.closest('[data-chg],[data-chm]'); if (!a) return; if (a.dataset.chg) g = a.dataset.chg; else goal = Number(a.dataset.chm) || 0; box.querySelector('#chBody').innerHTML = body(); });
  if ((await p) !== 'ok') return 0;
  const at = Date.now();
  const B = await import('./teachBox.js'); let ok = 0;
  for (const s of sts) {
    if (!(s.box && s.box.f)) continue;
    if (await B.boxPut(s.id, [{ key: 'chal', kind: 'chal', at, g, goal, name: t('chal.itemName', { g: names[g] }) }]).catch(() => false)) ok++;
  }
  if (ok) await put(cid, { g, goal, at }); // sačuva se samo ako je bar jednom poslato
  toast(ok ? t('cpart.sent', { n: ok }) : t('box.failed'), ok ? '' : 'error');
  return ok;
}

/** Učenik: izazov stigao iz sanduča. Čuva se uz nastavnika (myTeacher.chal, sinhronizuje se). */
export async function receiveChal(it, m) {
  if (!CH_GAMES.includes(it.g)) return null;
  const T = await import('./teach.js'); const cur = (await T.getMyTeacher()) || m;
  const goal = GOALS.includes(Number(it.goal)) ? Number(it.goal) : 0;
  await T.setMyTeacher({ ...cur, chal: { g: it.g, goal, at: Number(it.at) || Date.now() } });
  return { t: t('chal.nt', { g: await gName(it.g) }), s: t('chal.ntS'), href: '#/vezbe/' + it.g };
}

const dayOf = (s) => { const [y, mo, d] = String(s || '').split('-').map(Number); return y ? new Date(y, mo - 1, d).getTime() : 0; };
/** Čisto (testira se): da li je igra odigrana posle dana kad je izazov stigao. */
export function chalDone(rec, at) { const d = new Date(Number(at) || 0); const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); return !!rec && dayOf(rec.lastDay) >= start; }

/** Učenik: kartica „Izazov nedelje“ na Vežbama (ili ništa). */
export async function drawChallenge(el) {
  if (!el) return;
  const T = await import('./teach.js'); const m = await T.getMyTeacher().catch(() => null);
  const c = live(m && m.chal); if (!c) { el.innerHTML = ''; return; }
  const { settings } = await import('./db.js');
  const st = (await settings.get('practice', null)) || {};
  const done = chalDone((st.games || {})[c.g], c.at);
  let goalLine = '';
  if (c.goal) {
    const A = await import('./activity.js'); const P = await import('./progress.js');
    const tot = await A.loadTotals(); const today = A.dayNum(), start = P.weekStart(today);
    let ms = 0; for (let d = start; d <= today; d++) { const v = (tot.days || {})[String(d)]; if (v) ms += (v.p || 0) + (v.x || 0); }
    goalLine = t('chal.myPart', { goal: c.goal, m: Math.round(ms / 60000) });
  }
  el.innerHTML = `<p class="tch-sec">${esc(t('chal.title'))}</p><div class="set-grp"><a class="tch-row" href="#/vezbe/${c.g}"><span class="sr-ic" aria-hidden="true">${done ? '✓' : '🏁'}</span><span><b>${esc(await gName(c.g))}</b><small>${esc(done ? t('chal.doneMe') : t('chal.todo'))}${goalLine ? '<br>' + esc(goalLine) : ''}</small></span><span class="chev" aria-hidden="true">›</span></a></div>`;
}
