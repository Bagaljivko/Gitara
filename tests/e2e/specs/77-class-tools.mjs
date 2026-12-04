// v2.5.85 („Yes all“): izazov nedelje i cilj grupe (samo broj, bez imena), zagrevanje za sve, učenikova kartica izazova,
// ponavljanje naučenih pesama, žice, dečji režim (zvezdice i reč umesto %) i provera intonacije u Podešavanjima.
import { open, boot, expect, eq, overflowCheck, appModule, nav } from '../lib.mjs';
export const name = 'Izazov nedelje, zagrevanje, dečji režim, žice i intonacija';
export const timeout = 120;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '77-class-tools-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  // nastavnik: grupni čas → Izazov nedelje
  const d = await open(ctx, 'phone'); await boot(d, ctx, '#/pesme', 900);
  await d.evaluate(async () => {
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const day = new Date(); day.setHours(0, 0, 0, 0); const dow = (day.getDay() + 6) % 7;
    for (const n of ['Ana', 'Marko']) { const a = await M.addStudent({ name: n }); await M.updateStudent(a.id, { slot: { dow, hm: '23:30', dur: 30, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); }
  });
  await d.goto(ctx.base + '#/raspored'); await nav(d, () => d.reload(), 1500);
  await d.click('button.sch-tg'); await d.waitForSelector('.modal-backdrop [data-gchal]');
  expect(await d.locator('.modal-backdrop [data-gwarm]').count() === 1, 'red „Zagrevanje za sve“');
  await d.click('.modal-backdrop [data-gchal]'); await d.waitForSelector('.modal-backdrop [data-chg]');
  await d.click('.modal-backdrop [data-chg="sluh"]'); await d.click('.modal-backdrop [data-chm="300"]'); await d.waitForTimeout(200);
  eq(await d.evaluate(() => [...document.querySelectorAll('.modal-backdrop .chip.active')].map((x) => x.textContent)), ['Sluh', '300 min'], 'izbor vežbe i cilja');
  if (SHOT) await d.screenshot({ path: `${SHOT}phone-1-izazov.png` });
  const o = await overflowCheck(d); expect(!o.page && !o.items.length, 'izlazi van ekrana', o);
  await d.locator('.modal-backdrop button', { hasText: 'Pošalji grupi' }).click(); await d.waitForTimeout(1500);
  const saved = await d.evaluate(async () => { const { settings } = await import('./src/db.js'); return Object.values((await settings.get('classChal', null)) || {}).map((x) => [x.g, x.goal]); });
  eq(saved, [], 'učenici još bez veze: slanje ne uspe, izazov se ne čuva (nema lažnog „uradilo 0 od 2“)');
  await d.click('button.sch-tg'); await d.waitForSelector('.modal-backdrop #chalSub');
  expect(/Jedna vežba za celu grupu/.test(await d.textContent('.modal-backdrop #chalSub')), 'red bez izazova');
  await nav(d, () => d.click('.modal-backdrop [data-gwarm]'), 1500);
  expect(/^#\/vezbe\/ritam\?rh=D-D-D-D-/.test(await d.evaluate(() => location.hash)), 'zagrevanje otvara Ritam sa G C D Em');
  await d.close();
  // učenik: izazov stiže → kartica na Vežbama
  const s = await open(ctx, 'phone'); await boot(s, ctx, '#/pesme', 900);
  const T = await appModule(s, 'teach.js'); const C = await appModule(s, 'classChallenge.js');
  await T.evaluate((m) => m.setMyTeacher({ tid: 'T1', sid: 'S1', name: 'Mile' }));
  const r = await C.evaluate((m) => m.receiveChal({ kind: 'chal', g: 'pauk', goal: 120, at: Date.now() }, { name: 'Mile' }));
  expect(/Izazov nedelje: Pauk/.test(r.t) && r.href === '#/vezbe/pauk', 'obaveštenje o izazovu', r);
  await s.goto(ctx.base + '#/vezbe'); await nav(s, () => s.reload(), 2000);
  const card = await s.evaluate(() => document.querySelector('#prChal')?.innerText || '');
  expect(/Izazov nedelje/.test(card) && /Pauk/.test(card) && /Grupa zajedno: 120 min/.test(card), 'kartica izazova kod učenika', card);
  if (SHOT) await s.screenshot({ path: `${SHOT}phone-2-izazov-ucenik.png` });
  // Podešavanja: žice, dečji režim, intonacija
  await nav(s, () => s.goto(ctx.base + '#/podesavanja'), 1200);
  await s.click('#shKid'); await s.waitForTimeout(200);
  eq([await s.evaluate(() => localStorage.getItem('marli-kid')), /Uključen/.test(await s.textContent('#shKidV'))], ['1', true], 'dečji režim uključen');
  await s.click('#shStrings'); await s.waitForSelector('.modal-backdrop');
  if (SHOT) await s.screenshot({ path: `${SHOT}phone-3-zice.png` });
  await s.keyboard.press('Escape'); await s.waitForTimeout(300);
  await s.click('#shInt'); await s.waitForSelector('.modal-backdrop #intGo'); await s.waitForTimeout(500);
  eq(await s.locator('.modal-backdrop [data-is]').count(), 6, 'intonacija: 6 žica');
  if (SHOT) await s.screenshot({ path: `${SHOT}phone-4-intonacija.png` });
  const o2 = await overflowCheck(s); expect(!o2.page && !o2.items.length, 'izlazi van ekrana', o2);
  await s.keyboard.press('Escape'); await s.waitForTimeout(300);
  // dečji režim: rezultat bez procenata, zvezdice i reč
  const kid = await s.evaluate(async () => {
    const TR = await import('./src/practiceTrack.js'); const P = await import('./src/practiceText.js');
    const tr = TR.createTrack({ t: (k) => P.sr[k] || k, onExit: () => {} });
    tr.results({ title: 'Kraj', score: 82, buttons: [{ id: 'x', label: 'OK' }] });
    const box = document.querySelector('.trk-res'); const out = { word: box.querySelector('.trk-kid')?.textContent, pct: !!box.querySelector('.pr-score'), on: box.querySelectorAll('.trk-stars .on').length };
    tr.destroy(); return out;
  });
  eq(kid, { word: 'Bravo!', pct: false, on: 2 }, 'dečji režim: dve zvezdice i „Bravo!“ umesto 82/100');
  await s.close();
}
