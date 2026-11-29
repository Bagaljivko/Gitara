// v2.5.74 (Mile, snimak ekrana): učenik dodirne obaveštenje „novi plan učenja“ — mora da vidi plan. Ranije se otvarala
// poslednja korišćena kartica Škole (Vežbe), a kartica plana je na „Progres“, pa se ništa nije promenilo na ekranu.
// Važi i za obaveštenja sačuvana pre ispravke (stara adresa #/vezbe).
import { open, boot, expect, eq } from '../lib.mjs';
export const name = 'Zvonce: „novi plan učenja“ otvara plan (i staro obaveštenje, i sa kartice Vežbe)';
export const timeout = 90;
export async function run(ctx) {
  const planFile = JSON.stringify({ app: 'marli', type: 'plan', v: 1, tid: 'TID12345', sid: 'SID12345', at: Date.now() - 864e5, name: 'Mile', tasks: [],
    plan: { id: 'p1', title: 'Prvi akordi', weeks: [{ id: 'w1', tasks: [{ id: 'a1', k: 'g', g: 'promena', pr: ['Em', 'G'], goal: { t: 'r', n: 4 }, at: 1 }, { id: 'a2', k: 'g', g: 'pauk', goal: { t: 'r', n: 2 }, at: 1 }] }] } });
  const p = await open(ctx, 'phone', { init: () => { localStorage.setItem('marli-pr-tab', 'v'); } });
  await p.context().route(/googleapis\.com\/drive\/v3\/files\/([^?]+)\?alt=media/, (r) => (/PLANFILE1/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: planFile }) : r.fulfill({ status: 404, body: '' })));
  await boot(p, ctx, '#/vezbe', 1200);
  const seed = await p.evaluate(async () => {
    const tm = await import('./src/teach.js'); await tm.setMyTeacher({ tid: 'TID12345', sid: 'SID12345', name: 'Mile' });
    const P = await import('./src/plan.js'); const N = await import('./src/notify.js'); const { t } = await import('./src/i18n.js');
    const ok = await P.acceptPlanFile('PLANFILE1');
    await N.add({ id: 'plan:1', who: 'M', c: '#f5a524', t: t('nt.plan', { t: 'Mile' }), s: t('nt.planSub'), href: '#/vezbe' }); // kako je sačuvano pre ispravke
    return { ok, plan: !!(await tm.getMyTeacher()).plan, src: [await (await fetch('./src/teachBox.js')).text(), await (await fetch('./src/plan.js')).text(), await (await fetch('./src/lessons.js')).text()].map((s) => /href: '#\/vezbe' \}/.test(s)) };
  });
  expect(seed.plan, 'plan nije primljen', seed); eq(seed.src, [false, false, false], 'nova obaveštenja i dalje vode na #/vezbe bez kartice');
  await p.reload(); await p.waitForTimeout(1500);
  const vis = () => p.evaluate(() => { const c = document.querySelector('#plCard'); return { card: !!c && c.offsetParent !== null, text: c ? c.innerText.replace(/\s+/g, ' ').slice(0, 80) : '', tab: document.querySelector('.pr-tabs .active')?.dataset.pt }; });
  eq((await vis()).card, false, 'polazno stanje: kartica Vežbe (plan se ne vidi)');
  const tap = async () => { await p.click('.nt-bell'); await p.waitForSelector('.nt-row'); await p.locator('.nt-row', { hasText: 'novi plan' }).first().click(); await p.waitForTimeout(1200); };
  await tap();
  let s = await vis(); expect(s.card && /Prvi akordi/.test(s.text), 'posle dodira na obaveštenje plan se ne vidi', s);
  await p.click('[data-pt="v"]'); await p.go('#/pesme', 900); await tap();
  s = await vis(); expect(s.card, 'sa druge kartice: plan se ne vidi', s);
  // v2.5.76: plan i tamo gde se vežba — sažeta kartica na vrhu „Vežbe“ (sledeći zadatak, „još N“, domaći u jednom redu),
  // cela na „Progres“ (narandžasto dugme samo uz „Sledeće“, beleška uz svoj zadatak); „plan otvoren“ ide nastavniku
  await p.evaluate(async () => { const tm = await import('./src/teach.js'); const m = await tm.getMyTeacher(); await tm.setMyTeacher({ ...m, planSeen: 0, notes: [{ id: 'n1', at: Date.now(), did: '', hw: 'Tiha noć — prva strofa napamet, polako i bez gledanja u papir.' }] }); });
  await p.goto(ctx.base + '#/vezbe?t=v&plan=1'); await p.reload(); await p.waitForSelector('#plCardV');
  const c = await p.evaluate(() => { const k = document.querySelector('#plCardV'); const hw = k.querySelector('.pl-hw span'); return { rows: k.querySelectorAll('.pl-tk').length, nx: !!k.querySelector('.pl-tk.pl-nx .pl-go'), more: k.querySelector('.pl-more')?.textContent || '', hwOne: hw && hw.scrollWidth > hw.clientWidth && hw.getBoundingClientRect().height < 30, top: k.getBoundingClientRect().top < document.querySelector('.pr-cards').getBoundingClientRect().top, go: k.querySelector('.pl-go').getBoundingClientRect().height, h: k.getBoundingClientRect().height }; });
  expect(c.rows === 1 && c.nx && /još 1 zadatak/.test(c.more) && c.top, 'sažeta kartica na Vežbama', c);
  expect(c.hwOne && c.go >= 44 && c.h < 420, 'domaći u jednom redu / dugme 44 px / visina', c);
  await p.waitForTimeout(600);
  const seen = await p.evaluate(async () => { const tm = await import('./src/teach.js'); const P = await import('./src/progress.js'); const m = await tm.getMyTeacher(); const sum = P.buildSummary ? await P.buildSummary() : null; return { seen: m.planSeen > 0, clean: P.cleanSummary({ planSeen: m.planSeen, days: [] }).planSeen === m.planSeen, sum: sum ? sum.planSeen === m.planSeen : null }; });
  expect(seen.seen && seen.clean && seen.sum !== false, '„plan otvoren“ nije zabeleženo / ne stiže nastavniku', seen);
  await p.click('[data-pt="n"]'); await p.waitForSelector('#plCard .pl-tk');
  const f = await p.evaluate(() => { const k = document.querySelector('#plCard'); return { rows: k.querySelectorAll('.pl-tk').length, orange: k.querySelectorAll('.pl-go').length, quiet: k.querySelectorAll('.pl-tk:not(.pl-nx) .btn.small[data-go]').length, hw: !!k.querySelector('.pl-hw') }; });
  eq([f.rows, f.orange, f.quiet, f.hw], [2, 1, 1, false], 'cela kartica na Progresu (domaći je već u kartici „Sa časa“ iznad)');
  expect(!p.errs.length, 'greške', p.errs);
  await p.close();
}
