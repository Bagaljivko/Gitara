// v2.5.87 (Mile): u TAB-u se kod ispravke note menja i žica, ne samo prag.
import { open, boot, expect, eq, overflowCheck } from '../lib.mjs';
export const name = 'TAB: ispravka note — žica i prag';
export const timeout = 60;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '78-tab-string-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  for (const dev of ['phone', 'desk']) {
    const p = await open(ctx, dev); await boot(p, ctx, '#/pesme', 900);
    const id = await p.evaluate(async () => {
      const { songs } = await import('./src/db.js');
      const s = await songs.save({ type: 'tab', title: 'Tab proba', artist: 'M', sections: [], tab: { sig: '4/4', bars: [{ notes: [{ s: 2, f: 3, b: 0, d: 1 }, { s: 3, f: 5, b: 1, d: 1 }, { s: 1, f: 0, b: 2, d: 1 }] }] } });
      return s.id;
    });
    await p.go('#/uredi/' + id, 1500);
    await p.locator('[data-note="0-0"]').first().click(); await p.waitForSelector('.modal-backdrop #tnStr');
    expect(/^2 · [BH]$/.test(await p.locator('.modal-backdrop #tnStr .chip.active').textContent()), 'izabrana trenutna žica');
    expect(await p.locator('.modal-backdrop #tnStr .chip').count() === 6, '6 žica');
    await p.click('.modal-backdrop [data-ts="4"]'); await p.fill('.modal-backdrop #tnFret', '7');
    if (SHOT) await p.screenshot({ path: `${SHOT}${dev}-tab-zica.png` });
    const o = await overflowCheck(p); expect(!o.page && !o.items.length, 'izlazi van ekrana', o);
    await p.locator('.modal-backdrop button', { hasText: 'Sačuvaj' }).click(); await p.waitForTimeout(300);
    await p.click('#eSave'); await p.waitForTimeout(1200);
    const notes = await p.evaluate(async (id) => { const { songs } = await import('./src/db.js'); return (await songs.get(id)).tab.bars[0].notes.map((n) => [n.s, n.f, n.b]); }, id);
    eq(notes, [[4, 7, 0], [3, 5, 1], [1, 0, 2]], 'nota premeštena na 4. žicu, 7. prag');
    expect(!p.errs.length, 'greške', p.errs);
  }
}
