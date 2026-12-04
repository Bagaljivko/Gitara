// v2.5.84 (vlasnik: „u Šta je novo mali obilazak samo novih stvari“): posle ažuriranja kratak obilazak (kartice za stavke
// novijih verzija, „Pokaži ›“ otvara to mesto), jednom po verziji; i dugme u „Šta je novo“. Tura nastavnika: grupni časovi.
import { open, boot, expect, eq } from '../lib.mjs';
export const name = 'Kratak obilazak novog (posle ažuriranja, Pokaži ›, jednom) i grupni časovi u turi nastavnika';
export const timeout = 90;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '76-new-tour-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  const p = await open(ctx, 'phone', { init: () => { localStorage.setItem('marli-tour-test', '1'); if (!localStorage.getItem('marli-tour-ver')) localStorage.setItem('marli-tour-ver', '2.5.84'); localStorage.setItem('marli-seen-ver', '2.5'); } });
  await boot(p, ctx, '#/pesme', 900);
  await p.waitForSelector('.tr-dim .tr', { timeout: 8000 });
  const c = await p.evaluate(() => ({ k: document.querySelector('.tr-k').textContent, h: document.querySelector('.tr h3').textContent, dots: document.querySelectorAll('.tr-dots i').length }));
  const first = await p.evaluate(async () => { const { NOTES } = await import('./src/whatsnew.js'); const it = NOTES[0].items[0]; return { h: it.sr[0], go: it.go || '' }; }); // najnovija stavka (ne zavisi od verzije)
  expect(/Novo · 1 od/.test(c.k) && c.h === first.h && c.dots >= 3 && c.dots <= 8, 'obilazak: prva kartica', c);
  if (SHOT) await p.screenshot({ path: `${SHOT}phone-1-obilazak.png` });
  expect(await p.locator('.tr .tr-show').count() === 1, 'kartica ima „Pokaži ›“');
  await p.click('.tr .tr-show'); await p.waitForTimeout(800);
  eq([await p.evaluate(() => location.hash), await p.locator('.tr-dim').count()], [first.go, 0], '„Pokaži ›“ otvara Raspored i zatvara obilazak');
  await p.reload(); await p.waitForTimeout(4500);
  eq(await p.locator('.tr-dim').count(), 0, 'obilazak samo jednom po verziji');
  // „Šta je novo“ → Kratak obilazak
  const W = await p.evaluate(async () => { const m = await import('./src/whatsnew.js'); m.showWhatsNew(); await new Promise((r) => setTimeout(r, 400)); const b = [...document.querySelectorAll('.wn-modal button, .modal-backdrop button')].find((x) => /Kratak obilazak/.test(x.textContent)); if (!b) return 'nema dugmeta'; b.click(); await new Promise((r) => setTimeout(r, 600)); return document.querySelectorAll('.tr-dim .tr').length; });
  eq(W, 1, '„Šta je novo“ → Kratak obilazak');
  await p.close();
  // tura nastavnika: peta kartica = grupni časovi
  const q = await open(ctx, 'phone'); await boot(q, ctx, '#/pesme', 900);
  const n = await q.evaluate(async () => { const T = await import('./src/teachTour.js'); T.pending('t', 's1'); await T.maybe('t', 'Ana', { force: true }); let last = ''; for (let i = 0; i < 6; i++) { last = document.querySelector('.tr h3')?.textContent || ''; if (!document.querySelector('.tr-dots i:last-child.on')) document.querySelector('.tr-go')?.click(); else break; } return { last, n: document.querySelectorAll('.tr-dots i').length, show: !!document.querySelector('.tr .tr-show') }; });
  eq(n, { last: 'Grupni časovi', n: 5, show: true }, 'tura nastavnika: grupni časovi');
  if (SHOT) await q.screenshot({ path: `${SHOT}phone-2-grupni-tura.png` });
  await q.close();
}
