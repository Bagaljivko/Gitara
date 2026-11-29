// v2.5.73 (Mile): više učenika u isto vreme (grupni čas) — na računaru jedna kartica sa brojem i imenima (ranije su se
// kartice prekrivale, videlo se samo poslednje ime); nedelja broji jedan čas i jedan sat; klik → izbor učenika.
import { open, boot, expect, eq } from '../lib.mjs';
export const name = 'Raspored: grupni čas je jedna kartica (računar), brojanje časova, izbor učenika';
export const timeout = 90;
export async function run(ctx) {
  const d = await open(ctx, 'desk'); await d.setViewportSize({ width: 1366, height: 768 });
  await boot(d, ctx, '#/pesme', 900);
  await d.evaluate(async () => {
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const day = new Date(); day.setHours(0, 0, 0, 0);
    const dow = (day.getDay() + 6) % 7;
    for (const n of ['Ana', 'Marko', 'Iva', 'Luka']) { const a = await M.addStudent({ name: n }); await M.updateStudent(a.id, { slot: { dow, hm: '12:00', dur: 60, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); }
    const s = await M.addStudent({ name: 'Sam' }); await M.updateStudent(s.id, { slot: { dow, hm: '15:00', dur: 45, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } });
  });
  await d.goto(ctx.base + '#/raspored'); await d.waitForTimeout(1500);
  const r = await d.evaluate(() => ({ ev: [...document.querySelectorAll('.sch-ev')].map((b) => b.innerText.replace(/\s+/g, ' ')), sub: document.querySelector('.sch-sub')?.textContent || '' }));
  eq(r.ev.length, 2, 'broj kartica (grupa + jedan učenik)');
  expect(r.ev.some((x) => /4 učenika/.test(x) && /Ana/.test(x) && /Luka/.test(x)), 'grupna kartica bez broja / imena', r.ev);
  expect(/^2 /.test(r.sub.trim()) && /1 h 45|1:45|105/.test(r.sub), 'nedelja ne broji grupni čas kao jedan', r.sub);
  await d.click('.sch-evg'); await d.waitForSelector('.modal-backdrop');
  const names = await d.evaluate(() => [...document.querySelectorAll('.modal-backdrop .btn')].map((b) => b.textContent.trim()));
  expect(['Ana', 'Marko', 'Iva', 'Luka'].every((n) => names.includes(n)), 'izbor učenika iz grupe', names);
  await d.screenshot({ path: '/tmp/claude-0/-home-user/5acc3b3c-c7ec-5fc4-b0ba-484df35f0a2c/scratchpad/sch-grp-dialog.png' });
  await d.keyboard.press('Escape'); await d.waitForTimeout(400);
  await d.screenshot({ path: '/tmp/claude-0/-home-user/5acc3b3c-c7ec-5fc4-b0ba-484df35f0a2c/scratchpad/sch-grp.png' });
  expect(!d.errs.length, 'greške', d.errs);
  await d.close();
  // telefon: jedno vreme, učenici ispod njega; dan i nedelja broje grupni čas kao jedan
  const p = await open(ctx, 'phone'); await boot(p, ctx, '#/pesme', 900);
  await p.evaluate(async () => {
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const day = new Date(); day.setHours(0, 0, 0, 0); const dow = (day.getDay() + 6) % 7;
    for (const n of ['Ana', 'Marko', 'Iva']) { const a = await M.addStudent({ name: n }); await M.updateStudent(a.id, { slot: { dow, hm: '23:30', dur: 30, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); }
  });
  await p.goto(ctx.base + '#/raspored'); await p.waitForTimeout(1500);
  const q = await p.evaluate(() => ({ sub: document.querySelector('.sch-sub')?.textContent.trim() || '', day: document.querySelector('.sch-h.today span:last-child')?.textContent.trim() || '', rows: document.querySelectorAll('.sch-l').length, cards: document.querySelectorAll('.sch-l .sch-c').length, tag: document.querySelector('.sch-tg')?.textContent.trim() || '' }));
  expect(/^1 /.test(q.sub) && /^1 /.test(q.day), 'telefon: nedelja i dan se ne slažu oko broja časova', q);
  eq([q.rows, q.cards], [1, 3], 'telefon: jedan red sa tri učenika');
  expect(/3/.test(q.tag), 'telefon: nema oznake grupe', q);
  await p.screenshot({ path: '/tmp/claude-0/-home-user/5acc3b3c-c7ec-5fc4-b0ba-484df35f0a2c/scratchpad/sch-grp-phone.png' });
  expect(!p.errs.length, 'greške (telefon)', p.errs);
  await p.close();
}
