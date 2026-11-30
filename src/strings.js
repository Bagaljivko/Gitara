// v2.5.85: žice — kada su poslednji put promenjene, kratko uputstvo i podsetnik posle ~3 meseca (jednom, u zvonce).
// 'stringsAt' (vreme promene) se sinhronizuje. Ništa se ne šalje van aplikacije.
import { settings } from './db.js';
import { t } from './i18n.js';
import { esc, dialog, toast } from './ui.js';

export const DUE_DAYS = 90;
export const daysSince = (at, now = Date.now()) => (at ? Math.floor((now - at) / 864e5) : null);

export async function stringsLine() {
  const at = Number(await settings.get('stringsAt', 0)) || 0, d = daysSince(at);
  return d == null ? t('str.never') : d === 0 ? t('str.today') : t('str.ago', { n: d });
}

/** Prozor: kada su promenjene + „Promenjene danas“ + uputstvo korak po korak. */
export async function stringsDialog() {
  const line = await stringsLine();
  const steps = [1, 2, 3, 4, 5, 6, 7].map((i) => `<li>${esc(t('str.s' + i))}</li>`).join('');
  const v = await dialog({ title: t('str.title'), html: true, className: 'tch-dlg', body: `<p class="small muted">${esc(line)}</p><ol class="str-steps">${steps}</ol><p class="tch-lock">${esc(t('str.tip'))}</p>`,
    buttons: [{ label: t('common.close'), value: null }, { label: t('str.doneToday'), value: 'done', kind: 'primary' }] });
  if (v === 'done') { await settings.set('stringsAt', Date.now()); await settings.set('stringsNotified', 0); toast(t('str.saved')); }
  return v;
}

/** Jednom posle DUE_DAYS: podsetnik u zvonce (samo ako je datum zapisan). */
export async function maybeRemind() {
  const at = Number(await settings.get('stringsAt', 0)) || 0; if (!at) return;
  const d = daysSince(at); if (d < DUE_DAYS) return;
  if (Number(await settings.get('stringsNotified', 0)) >= at) return;
  const N = await import('./notify.js');
  await N.add({ id: 'strings:' + at, who: '🎸', c: '#f5a524', t: t('str.ntT'), s: t('str.ntS', { n: d }), href: '#/podesavanja?zice=1' });
  await settings.set('stringsNotified', at);
}
