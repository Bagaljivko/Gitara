// v2.5.81 (vlasnik: „uradi ostalo“; nastavnik i dizajn): Nivo 0 pre MARLI puta, jedan domaći (tekst + zadaci zajedno),
// grupni čas: „Svi su bili“ i beleška za celu grupu, sačuvane grupe, izveštaj za roditelja, zlatni naslovi na računaru.
import { open, boot, expect, eq, overflowCheck, nav } from '../lib.mjs';
export const name = 'Nastava: Nivo 0, jedan domaći, grupni čas (prisustvo, beleška), grupe, izveštaj za roditelja';
export const timeout = 150;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '73-teach-week-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  // ---- računar: grupni čas u prošlosti → „Svi su bili“
  const d = await open(ctx, 'desk'); await d.setViewportSize({ width: 1366, height: 768 });
  const dshot = async (n) => { if (SHOT) { await d.waitForTimeout(350); await d.screenshot({ path: `${SHOT}desk-${n}.png` }); } };
  await boot(d, ctx, '#/pesme', 900);
  const ids = await d.evaluate(async () => {
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const day = new Date(); day.setHours(0, 0, 0, 0); const dow = (day.getDay() + 6) % 7; const out = [];
    for (const n of ['Ana', 'Marko', 'Iva']) { const a = await M.addStudent({ name: n }); out.push(a.id); await M.updateStudent(a.id, { slot: { dow, hm: '00:30', dur: 30, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); }
    return out;
  });
  await nav(d, () => d.goto(ctx.base + '#/raspored'), 1500);
  await d.click('.sch-evg'); await d.waitForSelector('.modal-backdrop [data-gall]');
  const rows = await d.evaluate(() => [...document.querySelectorAll('.modal-backdrop .tch-row b')].map((b) => b.textContent.trim()));
  expect(rows.includes('Svi su bili') && rows.includes('Beleška za celu grupu'), 'grupni čas: nove radnje', rows);
  await dshot('1-grupni-cas');
  await nav(d, () => d.click('.modal-backdrop [data-gall]'), 800);
  const att = await d.evaluate(async (ids) => { const M = await import('./src/teach.js'); return Promise.all(ids.map(async (id) => Object.values((await M.getStudent(id)).att || {}).map((x) => x.s).join(''))); }, ids);
  eq(att, ['y', 'y', 'y'], 'prisustvo za sve (Svi su bili)');
  // zlatni naslov na računaru (Tuner, Akordi, Škola, Podešavanja)
  for (const h of ['#/akordi', '#/vezbe?t=n', '#/podesavanja']) {
    await nav(d, () => d.goto(ctx.base + h), 1200);
    const fill = await d.evaluate(() => { const e = [...document.querySelectorAll('#app h1')].find((x) => x.offsetParent); return e ? getComputedStyle(e).webkitTextFillColor || getComputedStyle(e).color : ''; });
    expect(/rgba\(0, 0, 0, 0\)|transparent/.test(fill), 'naslov na računaru nije zlatni: ' + h, fill);
  }
  await d.close();
  // ---- telefon (nastavnik): sačuvana grupa, izveštaj, domaći + zadaci
  const p = await open(ctx, 'phone'); await boot(p, ctx, '#/pesme', 900);
  const shot = async (n) => { if (SHOT) { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}phone-${n}.png` }); } };
  await p.evaluate(async () => { const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' }); for (const n of ['Ana', 'Marko']) await M.addStudent({ name: n }); });
  // grupni čas i na telefonu („👥 3 ›“ otvara isti prozor)
  await p.evaluate(async () => { const M = await import('./src/teach.js'); const day = new Date(); day.setHours(0, 0, 0, 0); const dow = (day.getDay() + 6) % 7; for (const st of await M.getStudents()) await M.updateStudent(st.id, { slot: { dow, hm: '00:30', dur: 30, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); });
  await nav(p, () => p.goto(ctx.base + '#/raspored'), 1500);
  await p.click('button.sch-tg'); await p.waitForSelector('.modal-backdrop [data-gnote]');
  expect(await p.locator('.modal-backdrop [data-gall]').count() === 1, 'telefon: Svi su bili');
  await shot('1-grupni-cas'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await nav(p, () => p.goto(ctx.base + '#/ucenici'), 1200);
  await p.click('#tGroup'); await p.waitForSelector('.les-group [data-sid]');
  await p.evaluate(() => document.querySelector('.les-group [data-sid]').click());
  await p.click('#lgSave'); await p.waitForSelector('.modal-backdrop input'); await p.fill('.modal-backdrop:last-of-type input', 'Sreda 17h');
  await p.evaluate(() => [...document.querySelectorAll('.modal-backdrop')].pop().querySelector('.btn.primary').click()); await p.waitForTimeout(500);
  const g = await p.evaluate(async () => { const { settings } = await import('./src/db.js'); return { saved: (await settings.get('stGroups', [])).map((x) => [x.name, x.sids.length]), chip: document.querySelector('#lgSaved')?.innerText || '' }; });
  eq(g.saved, [['Sreda 17h', 1]], 'sačuvana grupa'); expect(/Sreda 17h/.test(g.chip), 'čip grupe', g);
  await shot('2-grupe');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const sid = await p.evaluate(async () => (await (await import('./src/teach.js')).getStudents())[0].id);
  await nav(p, () => p.goto(ctx.base + '#/ucenik/' + sid), 1500);
  await p.click('#tMore'); await p.waitForTimeout(300);
  await p.locator('.modal-backdrop button', { hasText: 'Izveštaj za roditelja' }).click(); await p.waitForSelector('.rep-pre');
  const rep = await p.evaluate(() => document.querySelector('.rep-pre').textContent);
  expect(/ova nedelja na gitari/.test(rep) && /Izveštaj za roditelja/.test(await p.evaluate(() => document.querySelector('.modal-backdrop:last-of-type h2, .modal-backdrop .modal-title')?.textContent || 'Izveštaj za roditelja')) && /— Mile/.test(rep), 'izveštaj za roditelja', rep);
  await shot('3-izvestaj');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const N = await p.evaluate(async (sid) => { const L = await import('./src/lessons.js'); L.noteFlow(sid); await new Promise((r) => setTimeout(r, 900)); return document.querySelector('#lnTasks')?.innerText || ''; }, sid);
  expect(/Zadaci u Vežbama: 0/.test(N) && /\+ Zadatak/.test(N), 'beleška: zadaci uz domaći', N);
  await shot('4-domaci-zadaci');
  await p.keyboard.press('Escape');
  const o = await overflowCheck(p); expect(!o.page && !o.items.length, 'telefon izlazi van ekrana', o);
  await p.close();
  // ---- učenik: Nivo 0 na Kursevima; kartica sa samo domaćim
  const s = await open(ctx, 'phone'); await boot(s, ctx, '#/vezbe?t=k', 1800);
  const lv = await s.evaluate(() => ({ title: document.querySelector('.lv0 b')?.textContent || '', rows: document.querySelectorAll('.lv0 [data-lv0]').length }));
  eq(lv, { title: 'Nivo 0 · prva nedelja', rows: 5 }, 'Nivo 0 na Kursevima');
  if (SHOT) { await s.waitForTimeout(300); await s.screenshot({ path: `${SHOT}phone-5-nivo0.png` }); }
  await s.evaluate(() => document.querySelector('.lv0 [data-lv0="2"]').click()); await s.waitForTimeout(1200);
  const pr = await s.evaluate(() => ({ h: location.hash, pair: (JSON.parse(localStorage.getItem('gitara-pr-promena') || '{}').pair || []).join('-') }));
  eq(pr, { h: '#/vezbe/promena', pair: 'Em-Am' }, 'Nivo 0 → Em ⇄ Am');
  await s.close();
}
