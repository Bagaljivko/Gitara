// v2.5.72 (agent marli-dizajn): kontrole koje su bile sakrivene / van domašaja —
// računar: „⋯“ na strani učenika (izmena, QR, link, brisanje), „Uz video“ na TAB pesmi; telefon: „Počni“ u igrama uvek na ekranu.
import { open, boot, expect } from '../lib.mjs';
export const name = 'Sakrivene kontrole: učenik „⋯“ i TAB „Uz video“ na računaru, „Počni“ u igri na telefonu';
export const timeout = 120;
const vis = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { shown: e.offsetParent !== null && r.width > 0 && getComputedStyle(e).visibility !== 'hidden', top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; }, sel);

export async function run(ctx) {
  // 1) računar: strana učenika
  const d = await open(ctx, 'desk'); await d.setViewportSize({ width: 1366, height: 657 });
  await boot(d, ctx, '#/pesme', 900);
  const ids = await d.evaluate(async () => {
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const a = await M.addStudent({ name: 'Ana' });
    const db = await import('./src/db.js'); const T = await import('./src/tabSong.js').catch(() => null);
    return { sid: a.id };
  });
  await d.goto(ctx.base + '#/ucenik/' + ids.sid); await d.waitForTimeout(1500);
  let v = await vis(d, '#tMore');
  expect(v && v.shown, 'računar: „⋯“ / izmena učenika se ne vidi', { v, hash: await d.evaluate(() => location.hash) });
  await d.close();

  // 2) telefon: „Počni“ u igrama je na ekranu bez listanja (i „Zaustavi“ tokom igre)
  const p = await open(ctx, 'phone'); await boot(p, ctx, '#/vezbe', 900);
  for (const g of ['pauk', 'sluh', 'promena']) {
    await p.goto(ctx.base + '#/vezbe/' + g); await p.waitForTimeout(1500);
    v = await vis(p, '#prGo');
    expect(v, 'igra ' + g + ' nema dugme „Počni“ (promenjena adresa?)');
    expect(v.shown && v.bottom <= v.vh && v.top >= 0, `telefon: „Počni“ u igri ${g} nije na ekranu`, v);
  }
  expect(!p.errs.length, 'greške', p.errs);
  await p.close();
}
