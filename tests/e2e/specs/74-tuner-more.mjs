// v2.5.82 (vlasnik: „uradi ostalo“, štimer odobren): još štimovanja, „Svoje“ štimovanje (ton svake žice), hromatski
// tuner (bilo koja nota — ukulele, bas). Detekcija žica tunera ostaje ista (test 02/21).
import { open, boot, expect, eq, fakeMic, overflowCheck } from '../lib.mjs';
export const serial = true; // pravi zvuk ili pravi sat (mikrofon, odbrojavanje, metronom) — ide sama, posle paralelnih
export const name = 'Tuner: nova štimovanja, Svoje, hromatski (bilo koja nota)';
export const timeout = 120;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '74-tuner-more-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  const p = await open(ctx, 'phone', { init: fakeMic });
  await p.context().grantPermissions(['microphone']);
  await boot(p, ctx, '#/tuner', 1200);
  await p.click('#tSet'); await p.waitForSelector('.tset-modal [data-tuning="custom"]');
  const n = await p.evaluate(() => document.querySelectorAll('.tset-modal [data-tuning]').length);
  eq(n, 12, 'štimovanja u tuneru (11 + Svoje)');
  await p.click('.tset-modal [data-tuning="custom"]'); await p.waitForTimeout(200);
  await p.click('.tset-modal [data-cs="0:-1"]'); await p.click('.tset-modal [data-cs="0:-1"]'); await p.waitForTimeout(300);
  const c = await p.evaluate(async () => { const { settings } = await import('./src/db.js'); return { saved: await settings.get('tuningCustom', null), notes: document.querySelector('[data-tnotes="custom"]').textContent, knob: document.querySelector('.knob[data-s="0"] .knob-label')?.textContent }; });
  eq([c.saved[0], c.knob], [38, 'D'], 'Svoje: 6. žica spuštena na D (sačuvano, ključ)');
  if (SHOT) await p.screenshot({ path: `${SHOT}phone-1-svoje.png` });
  await p.evaluate(() => document.querySelector('.tset-modal [data-chroma]').click()); await p.waitForTimeout(300);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  expect(await p.evaluate(() => document.querySelector('.tuner-view').classList.contains('tu-chroma')), 'hromatski način nije uključen');
  await p.click('#tStartBtn'); await p.waitForTimeout(1500);
  const read = () => p.evaluate(() => ({ note: document.getElementById('tNote')?.textContent.trim(), cents: document.getElementById('tCents')?.textContent.trim() }));
  await p.evaluate(() => window.__tone(60)); await p.waitForTimeout(1600); // C4 (ukulele 3. žica)
  let r = await read(); expect(/^C4/.test(r.note), 'hromatski: C4', r);
  await p.evaluate(() => window.__tone(null)); await p.waitForTimeout(2800);
  await p.evaluate(() => window.__tone(69 + 0.2)); await p.waitForTimeout(1600); // A4 +20 c
  r = await read(); expect(/^A4/.test(r.note) && /\+/.test(r.cents), 'hromatski: A4 +20 c', r);
  if (SHOT) await p.screenshot({ path: `${SHOT}phone-2-hromatski.png` });
  const o = await overflowCheck(p); expect(!o.page && !o.items.length, 'tuner izlazi van ekrana', o);
  expect(!p.errs.length, 'greške', p.errs);
  await p.close();
}
