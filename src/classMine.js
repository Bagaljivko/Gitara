// v2.5.74: „Tvoj čas“ — red na vrhu Pesama sa poslednjim otvorenim linkom za čas (zapis je samo na ovom uređaju:
// localStorage „marli-class-last“, ne ide u sinhronizaciju ni u rezervnu kopiju). ✕ ga uklanja.
import { t } from './i18n.js';
import { esc } from './ui.js';
const KEY = 'marli-class-last';
let bound = false;
export function myClassHTML() {
  let lc = null; try { lc = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!lc || !/^[A-Za-z0-9_-]{10,100}$/.test(lc.f || '')) return '';
  if (!bound) { bound = true; document.addEventListener('click', (e) => { const x = e.target.closest && e.target.closest('.cls-mine-x'); if (!x) return; try { localStorage.removeItem(KEY); } catch {} const g = x.closest('.cls-mine'); if (g) g.remove(); }); }
  return `<div class="set-grp cls-mine"><div class="tch-row box-row"><a href="#c/${esc(lc.f)}"><span class="sr-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3zM5 13.2v4L12 21l7-3.8v-4L12 17l-7-3.8z"/></svg></span><span><b>${esc(t('cls.mine'))}</b><small>${esc([lc.name, lc.by ? t('cls.by', { who: lc.by }) : ''].filter(Boolean).join(' · '))}</small></span></a><button type="button" class="icon-btn cls-mine-x" aria-label="${esc(t('cls.forget'))}" title="${esc(t('cls.forget'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button></div></div>`;
}
