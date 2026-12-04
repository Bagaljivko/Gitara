// v2.5.82 (nastavnik, igre): delovi u pesmi za grupni čas — nastavnik bira deo za svakog učenika (Ritam, Lako, Bas,
// Melodija); deo stiže samo tom učeniku (sanduče), učenik vidi obaveštenje i traku „Tvoj deo“ na pesmi.
import { open, boot, addSong, expect, eq, overflowCheck, appModule } from '../lib.mjs';
export const name = 'Grupni čas: delovi u pesmi (nastavnik bira, učenik vidi svoj deo)';
export const timeout = 90;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '75-class-parts-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  const d = await open(ctx, 'phone'); await boot(d, ctx, '#/pesme', 900);
  await addSong(d, { title: 'Lane moje', chords: ['G', 'C', 'D'] });
  await d.evaluate(async () => {
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const day = new Date(); day.setHours(0, 0, 0, 0); const dow = (day.getDay() + 6) % 7;
    for (const n of ['Ana', 'Marko', 'Iva']) { const a = await M.addStudent({ name: n }); await M.updateStudent(a.id, { slot: { dow, hm: '23:30', dur: 30, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); }
  });
  await d.goto(ctx.base + '#/raspored'); await d.reload(); await d.waitForTimeout(1500); // objavljena kopija: nova pesma iz testa tek posle ponovnog učitavanja
  await d.click('button.sch-tg'); await d.waitForSelector('.modal-backdrop [data-gparts]');
  await d.click('.modal-backdrop [data-gparts]'); await d.waitForTimeout(500);
  await d.locator('.modal-backdrop button', { hasText: 'Lane moje' }).click(); await d.waitForSelector('.cpart-dlg [data-cp]');
  const rows = await d.evaluate(() => [...document.querySelectorAll('.cpart-dlg .cpart-row')].map((r) => [r.querySelector('b').textContent, r.querySelector('.active')?.textContent]));
  eq(rows, [['Ana', 'Ritam'], ['Marko', 'Lako'], ['Iva', 'Bas']], 'delovi su podeljeni redom');
  await d.click('.cpart-dlg .cpart-row:nth-child(3) [data-cp="mel"]'); await d.waitForTimeout(200);
  expect(await d.evaluate(() => document.querySelector('.cpart-dlg .cpart-row:nth-child(3) .active')?.textContent) === 'Melodija', 'promena dela');
  if (SHOT) await d.screenshot({ path: `${SHOT}phone-1-delovi.png` });
  const o = await overflowCheck(d); expect(!o.page && !o.items.length, 'izlazi van ekrana', o);
  await d.close();
  // učenik: deo stiže kroz sanduče → obaveštenje + traka na pesmi
  const s = await open(ctx, 'phone'); await boot(s, ctx, '#/pesme', 900);
  const sid = await addSong(s, { title: 'Lane moje', artist: 'Izvođač', chords: ['G', 'C', 'D'] });
  await s.reload(); await s.waitForTimeout(1200);
  const C = await appModule(s, 'classParts.js'); const T = await appModule(s, 'teach.js');
  await T.evaluate((m) => m.setMyTeacher({ tid: 'T1', sid: 'S1', name: 'Mile' }));
  const r = await C.evaluate((m) => m.receivePart({ kind: 'part', part: 'bas', song: { t: 'Lane moje', a: 'Izvođač' }, at: Date.now() }, { name: 'Mile' }));
  expect(/Bas/.test(r.t) && /#\/pesma\//.test(r.href), 'obaveštenje o delu', r);
  await s.goto(ctx.base + '#/pesma/' + sid); await s.reload(); await s.waitForTimeout(1800);
  const ban = await s.evaluate(() => document.querySelector('#sPart')?.innerText || '');
  expect(/Tvoj deo na času: Bas/.test(ban) && /najdublja žica/.test(ban), 'traka „Tvoj deo“ na pesmi', ban);
  if (SHOT) await s.screenshot({ path: `${SHOT}phone-2-tvoj-deo.png` });
  await s.close();
}
