// Podešavanja tunera — isti sadržaj na dva mesta: panel na samom tuneru (ikonica klizača) i Podešavanja.
// Štimovanje, soba (Auto / Tiha / Bučna), preciznost (v2.4.1) i A4.
import { settings } from './db.js';
import { t } from './i18n.js';
import { esc } from './ui.js';
import { TUNER_IDS, cleanTunerTuning, tuningNotes, tuningOf, setCustomTuning, cleanCustom, STD, nameOfMidi } from './tunings.js';
import { dn } from './naming.js';

// Soba: novi ključ „tunerRoom“ (stari „tunerSens“ se više ne čita). Svi počinju na „Auto“, a izbor
// napravljen posle ove verzije se pamti; vraćanje stare rezervne kopije ga ne menja.
export const ROOMS = ['auto', 'quiet', 'noisy'];
export const roomToSensitivity = (room) => ({ quiet: 'high', noisy: 'low' }[room] || 'auto');
export async function getRoom() { const r = await settings.get('tunerRoom', 'auto'); return ROOMS.includes(r) ? r : 'auto'; }

export const PRECS = ['normal', 'precise'];
export async function getPrec() { const p = await settings.get('tunerPrec', 'normal'); return PRECS.includes(p) ? p : 'normal'; }

export async function loadTunerSettings() {
  return {
    prec: await getPrec(),
    tuning: cleanTunerTuning(await settings.get('tuning', 'standard')),
    custom: (setCustomTuning(await settings.get('tuningCustom', null)), cleanCustom(await settings.get('tuningCustom', null)) || [...STD]),
    chroma: !!(await settings.get('tunerChroma', false)),
    room: await getRoom(),
    a4: Number(await settings.get('a4', 440)) || 440,
  };
}

/** HTML panela (bez naslova — naslov daje prozor ili kartica). */
export function tunerSettingsHTML(s) {
  return `<div class="tset${s.chroma ? ' chroma-on' : ''}">
    <h3 class="tset-h">${t('chroma.head')}</h3>
    <label class="switch tset-chroma"><input type="checkbox" data-chroma ${s.chroma ? 'checked' : ''}><span class="switch-track"><span class="switch-thumb"></span></span><span><b>${t('chroma.title')}</b><small class="muted">${t('chroma.sub')}</small></span></label>
    <h3 class="tset-h">${t('tuning.label')}</h3>
    <div class="tset-tunings" role="radiogroup" aria-label="${esc(t('tuning.label'))}">
      ${TUNER_IDS.map((id) => `<button role="radio" class="tset-tuning${id === s.tuning ? ' active' : ''}" data-tuning="${id}" aria-checked="${id === s.tuning}">
        <b>${esc(t('tuning.' + id))}</b><span data-tnotes="${id}">${esc(tuningNotes(id))}</span></button>`).join('')}
    </div>
    <div class="tset-custom" data-custom ${s.tuning === 'custom' ? '' : 'hidden'}>${customRows(s.custom)}</div>

    <h3 class="tset-h">${t('room.title')}</h3>
    <div class="seg-tabs tset-room" role="radiogroup" aria-label="${esc(t('room.title'))}">
      ${ROOMS.map((r) => `<button role="radio" data-room="${r}" class="${r === s.room ? 'active' : ''}" aria-checked="${r === s.room}">${t('room.' + r)}</button>`).join('')}
    </div>
    <p class="muted small tset-note" data-room-note>${t('room.note_' + s.room)}</p>
    <h3 class="tset-h">${t('prec.title')}</h3>
    <div class="seg-tabs tset-prec" role="radiogroup" aria-label="${esc(t('prec.title'))}">
      ${PRECS.map((p) => `<button role="radio" data-prec="${p}" class="${p === s.prec ? 'active' : ''}" aria-checked="${p === s.prec}">${t('prec.' + p)}</button>`).join('')}
    </div>
    <p class="muted small tset-note" data-prec-note>${t('prec.note_' + s.prec)}</p>
    <div class="a4-row">
      <span>${t('set.a4')}</span>
      <div class="stepper">
        <button class="btn round small" data-a4="-1" aria-label="${t('set.decrease')}">−</button>
        <b data-a4-val>${s.a4} Hz</b>
        <button class="btn round small" data-a4="1" aria-label="${t('set.increase')}">+</button>
      </div>
    </div>
    <p class="muted small">${t('set.a4Note')}</p>
  </div>`;
}

// v2.5.82: „Svoje“ štimovanje — za svaku žicu ton −/+ (najviše 5 polutonova od standardnog)
function customRows(m) {
  return `<p class="small muted">${t('tuning.customHelp')}</p><div class="set-grp">${m.map((v, i) => `<div class="tch-row tset-crow"><span class="sr-ic">${6 - i}</span><span><b>${esc(dn(nameOfMidi(v)))}${Math.floor(v / 12) - 1}</b><small>${v === STD[i] ? t('tuning.customStd') : (v > STD[i] ? '+' : '−') + Math.abs(v - STD[i])}</small></span><span class="tset-cbtn"><button class="btn round small" data-cs="${i}:-1" aria-label="${esc(t('set.decrease'))}">−</button><button class="btn round small" data-cs="${i}:1" aria-label="${esc(t('set.increase'))}">+</button></span></div>`).join('')}</div>`;
}
/** Poveži dugmad; svaka promena se odmah čuva i javlja preko onChange({ tuning | room | a4 }). */
export function bindTunerSettings(el, s, onChange = () => {}) {
  el.querySelector('[data-chroma]')?.addEventListener('change', async (e) => { s.chroma = e.target.checked; el.querySelector('.tset')?.classList.toggle('chroma-on', s.chroma); await settings.set('tunerChroma', s.chroma); onChange({ chroma: s.chroma }); });
  el.addEventListener('click', async (e) => {
    const tb = e.target.closest('[data-tuning]');
    const rb = e.target.closest('[data-room]');
    const ab = e.target.closest('[data-a4]');
    const pb = e.target.closest('[data-prec]');
    const cs = e.target.closest('[data-cs]');
    if (cs) {
      const [i, d] = cs.dataset.cs.split(':').map(Number);
      s.custom = cleanCustom(s.custom.map((v, k) => (k === i ? v + d : v))) || s.custom;
      setCustomTuning(s.custom);
      await settings.set('tuningCustom', s.custom);
      el.querySelector('[data-custom]').innerHTML = customRows(s.custom);
      const n = el.querySelector('[data-tnotes="custom"]'); if (n) n.textContent = tuningNotes('custom');
      if (s.tuning === 'custom') onChange({ tuning: 'custom' });
      return;
    }
    if (tb) {
      s.tuning = tb.dataset.tuning;
      el.querySelectorAll('[data-tuning]').forEach((x) => { const on = x === tb; x.classList.toggle('active', on); x.setAttribute('aria-checked', on); });
      el.querySelector('[data-custom]').hidden = s.tuning !== 'custom';
      await settings.set('tuning', s.tuning);
      onChange({ tuning: s.tuning });
    } else if (rb) {
      s.room = rb.dataset.room;
      el.querySelectorAll('[data-room]').forEach((x) => { const on = x === rb; x.classList.toggle('active', on); x.setAttribute('aria-checked', on); });
      el.querySelector('[data-room-note]').textContent = t('room.note_' + s.room);
      await settings.set('tunerRoom', s.room);
      onChange({ room: s.room });
    } else if (pb) {
      s.prec = pb.dataset.prec;
      el.querySelectorAll('[data-prec]').forEach((x) => { const on = x === pb; x.classList.toggle('active', on); x.setAttribute('aria-checked', on); });
      el.querySelector('[data-prec-note]').textContent = t('prec.note_' + s.prec);
      await settings.set('tunerPrec', s.prec);
      onChange({ prec: s.prec });
    } else if (ab) {
      s.a4 = Math.max(430, Math.min(450, s.a4 + Number(ab.dataset.a4)));
      el.querySelector('[data-a4-val]').textContent = s.a4 + ' Hz';
      await settings.set('a4', s.a4);
      onChange({ a4: s.a4 });
    }
  });
}
