// v2.5.85: provera intonacije (agent za akustiku) — flažolet na 12. pragu prema pritisnutom 12. pragu iste žice.
// Ako je pritisnut ton viši od flažoleta, žica je prekratka (sedlo malo nazad); ako je niži, sedlo malo napred.
// Ne menja štimer: koristi isti detektor tona kao vežbe (PracticePitch) i deljeni mikrofon. Ništa se ne čuva.
import { t } from './i18n.js';
import { esc, dialog } from './ui.js';

export const OK_CENTS = 5;
/** Čisto (testira se): razlika u centima (oktava se poravna) i savet. */
export function judge(harmonicHz, frettedHz) {
  if (!(harmonicHz > 0) || !(frettedHz > 0)) return null;
  let c = 1200 * Math.log2(frettedHz / harmonicHz);
  while (c > 600) c -= 1200; while (c < -600) c += 1200;
  c = Math.round(c);
  return { cents: c, verdict: Math.abs(c) <= OK_CENTS ? 'ok' : c > 0 ? 'sharp' : 'flat' };
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const STR = ['E', 'A', 'D', 'G', 'B', 'e'];

export async function intonationDialog() {
  let sid = 5, busy = false, stop = null;
  const body = () => `<p class="small muted">${esc(t('int.sub'))}</p>
    <div class="chips ch-chips" role="radiogroup" id="intStr">${STR.map((s, i) => `<button type="button" role="radio" class="chip${i === sid ? ' active' : ''}" aria-checked="${i === sid}" data-is="${i}">${s}</button>`).join('')}</div>
    <p class="int-step" id="intStep">${esc(t('int.ready'))}</p>
    <div class="int-res" id="intRes"></div>
    <button type="button" class="btn primary wide" id="intGo">${esc(t('int.start'))}</button>`;
  const p = dialog({ title: t('int.title'), html: true, className: 'tch-dlg', body: `<div id="intBody">${body()}</div>`, buttons: [{ label: t('common.close'), value: null }] });
  const box = [...document.querySelectorAll('.modal-backdrop')].pop();
  const q = (s) => box.querySelector(s);
  box.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-is]');
    if (s && !busy) { sid = Number(s.dataset.is); q('#intBody').innerHTML = body(); return; }
    if (!e.target.closest('#intGo') || busy) return;
    busy = true; q('#intGo').disabled = true; q('#intRes').textContent = '';
    try {
      const run = await measure((txt) => { const el = q('#intStep'); if (el) el.textContent = txt; }, sid, (fn) => { stop = fn; });
      const r = run && judge(run[0], run[1]);
      const el = q('#intRes');
      if (el) el.innerHTML = !r ? `<p>${esc(t('int.noHear'))}</p>` : `<p class="int-c"><b>${r.cents > 0 ? '+' : ''}${r.cents}</b> ${esc(t('int.cents'))}</p><p>${esc(t('int.v.' + r.verdict))}</p>`;
      const st = q('#intStep'); if (st) st.textContent = t('int.again');
    } catch (err) {
      const el = q('#intRes'); if (el) el.textContent = (err && err.message) || t('int.noHear');
    } finally { busy = false; const b = q('#intGo'); if (b) b.disabled = false; }
  });
  await p;
  stop?.();
}

/** Dva merenja: flažolet, pa pritisnut 12. prag. Vraća [hz, hz] ili null. */
async function measure(say, sid, onStop) {
  const { openMic, closeMic } = await import('./audio.js');
  const { PracticePitch } = await import('./practicePitch.js');
  const { settings } = await import('./db.js');
  const a4 = Number(await settings.get('a4', 440)) || 440;
  const mic = await openMic();
  const an = mic.ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0; mic.source.connect(an);
  const buf = new Float32Array(an.fftSize);
  let cancelled = false; onStop(() => { cancelled = true; });
  const one = (txt) => new Promise((res) => {
    say(txt);
    const pp = new PracticePitch({ a4 }); pp.setAnyNote(36, 90);
    const got = []; const t0 = performance.now();
    const iv = setInterval(() => {
      const now = performance.now();
      if (cancelled || now - t0 > 15000) { clearInterval(iv); res(null); return; }
      an.getFloatTimeDomainData(buf);
      const r = pp.process(buf, mic.ctx.sampleRate, now);
      if (r.state === 'tracking' && r.freq > 0) got.push(r.freq);
      if (got.length >= 24) { clearInterval(iv); res(median(got.slice(4))); }
    }, 30);
  });
  try {
    const h = await one(t('int.s1', { s: STR[sid] })); if (!h) return null;
    say(t('int.wait')); await new Promise((r) => setTimeout(r, 1500));
    const f = await one(t('int.s2', { s: STR[sid] })); if (!f) return null;
    return [h, f];
  } finally { try { mic.source.disconnect(an); } catch { /* */ } closeMic(); }
}
