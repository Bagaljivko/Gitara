// v2.5.75 (zahtev vlasnika): „Ritam“ — vežbe po stilu (Um-pa, Dvojka, Rege, Rumba, Bosa nova). Izbor stila (čipovi),
// kartica stila (obrazac, akordi, cilj, savet, „Poslušaj“), koraci 1–4, rezultat po stilu u podacima vežbanja
// (sinhronizacija / kopija), „Osnovno“ ostaje ista igra; staza: udarac u pauzi se broji samo u stilovima.
import { open, boot, expect, eq, overflowCheck, fakeMic } from '../lib.mjs';
export const name = 'Ritam: vežbe po stilu (izbor, kartica, koraci, pamćenje, udarci u pauzi)';
export const timeout = 120;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '68-rhythm-styles-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  for (const [dev, lang] of [['phone', 'sr'], ['phone', 'en'], ['desk', 'sr']]) {
    const p = await open(ctx, dev, { lang }); if (dev === 'desk') await p.setViewportSize({ width: 1366, height: 768 });
    await boot(p, ctx, '#/vezbe/ritam', 1500);
    const chips = await p.locator('.rt-stil .chip').allTextContents();
    eq(chips.length, 9, 'broj stilova (sa „Osnovno“)');
    expect(!(await p.evaluate(() => { const x = document.querySelector('#prStage'); return x && x.offsetParent !== null && /Učitavanje|Loading/.test(x.textContent); })), '„Učitavanje…“ je ostalo na ekranu igre');
    expect(!(await p.locator('.rt-card').count()), '„Osnovno“ ne sme da ima karticu stila');
    if (SHOT) await p.screenshot({ path: `${SHOT}${lang}-${dev}-0-osnovno.png` });
    await p.click('.rt-stil [data-stil="rumba"]'); await p.waitForSelector('.rt-card .pattern');
    const card = await p.evaluate(() => ({ steps: document.querySelector('.rt-card .pattern').getAttribute('aria-label'), text: document.querySelector('.rt-card').innerText.replace(/\s+/g, ' '), hear: document.querySelector('#rtHear').getBoundingClientRect().height, saved: localStorage.getItem('gitara-pr-ritam-stil'), raw: /pr\.stil\./.test(document.body.innerText) }));
    eq([card.steps, card.saved, card.raw], ['D-xU-UxU', 'rumba', false], 'kartica rumbe');
    expect(/Am · G · F · E/.test(card.text) && /110/.test(card.text) && card.hear >= 44, 'akordi / cilj / dugme', card);
    { const o = await overflowCheck(p); expect(!o.page && !o.items.length, 'preliv', o); }
    if (SHOT) { await p.evaluate(() => scrollTo(0, Math.max(0, document.querySelector('.rt-host').getBoundingClientRect().top + scrollY - 150))); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}${lang}-${dev}-1-rumba.png` }); }
    await p.click('.rt-stil [data-stil="bosa"]'); await p.waitForTimeout(200);
    eq(await p.evaluate(() => document.querySelector('.rt-card .pattern').getAttribute('aria-label')), 'B--UB-D-B--UB-D-', 'bosa: 16 delova, ruka kao klatno');
    const lay = await p.evaluate(() => { const ps = [...document.querySelectorAll('.rt-card .pstep')].map((x) => Math.round(x.getBoundingClientRect().top)); const a = document.querySelector('.rt-stil .chip.active').getBoundingClientRect(), r = document.querySelector('.rt-stil').getBoundingClientRect();
      return { oneRow: new Set(ps).size === 1, chipIn: a.left >= r.left - 1 && a.right <= r.right + 1, label: document.querySelector('#prLevel .pr-optlabel')?.textContent, bpm: document.querySelector('#prBpm').textContent, above: document.querySelector('.rt-host').getBoundingClientRect().top < document.querySelector('#prLevel').getBoundingClientRect().top }; });
    expect(lay.oneRow && lay.chipIn, 'obrazac u jednom redu / izabran čip vidljiv', lay);
    expect(/^(Korak|Step)$/.test(lay.label) && (dev === 'desk' || lay.above), 'oznaka „Korak“ / stil iznad koraka na telefonu', lay);
    await p.click('#prLevel [data-lv="4"]'); eq(await p.textContent('#prBpm'), '76', 'korak 4 = ciljni tempo u redu Brzina');
    await p.click('#prLevel [data-lv="normal"]'); eq(await p.textContent('#prBpm'), '54', 'korak 1 = početni tempo');
    { const o = await overflowCheck(p); expect(!o.page && !o.items.length, 'preliv (16 delova)', o); }
    if (SHOT) { await p.evaluate(() => scrollTo(0, Math.max(0, document.querySelector('.rt-host').getBoundingClientRect().top + scrollY - 150))); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}${lang}-${dev}-2-bosa.png` }); }
    await p.reload(); await p.waitForSelector('.rt-card'); expect(await p.locator('.rt-stil [data-stil="bosa"].active').count(), 'izabran stil se ne pamti');
    expect(!p.errs.length, 'greške', p.errs);
    if (dev === 'phone' && lang === 'sr') {
      const r = await p.evaluate(async () => {
        const R = await import('./src/pRhythm.js'); const { chordNotes } = await import('./src/rhythm.js'); const T = await import('./src/practiceTrack.js');
        const P = await import('./src/practice.js'); const { settings } = await import('./src/db.js');
        const st = R.STYLES.map((x) => ({ id: x.id, n: x.steps.length, ok: /^[DUxB-]+$/.test(x.steps), idOk: /^[a-z]{2,6}$/.test(x.id), ch: x.chords.every((c) => chordNotes(c).length >= 3), s1: R.styleRound(x, 'normal'), s3: R.styleRound(x, '3'), s4: R.styleRound(x, '4') }));
        // rezultat po stilu → podaci vežbanja (isto mesto kao delovi pesme)
        let saved = null;
        if (P.saveResult) { await P.saveResult('ritam', { score: 82, tempo: 90, accuracy: 0.8 }, ['ritam-stil', 'rumba']); saved = ((await settings.get('practice', null)) || {}).songs?.['ritam-stil']?.rumba || null; }
        // v2.5.76: raspored udaraca po taktu — valcer 3 dobe, 6/8 šest osmina, šafl „na i“ na 2/3 dobe
        window.__lay = Object.fromEntries(['valcer', 'osmine', 'safl'].map((id) => { const x = R.STYLES.find((y) => y.id === id); const it = R.strumItemsForTest(x, 2).filter((q) => q.kind === 'strum').map((q) => Math.round(q.beat * 1000) / 1000); return [id, it]; }));
        return { lay: window.__lay, st, saved, hasSave: !!P.saveResult, strict: /strict = false/.test(String(T.runTrack)) };
      });
      for (const x of r.st) {
        expect([6, 8, 16].includes(x.n) && x.ok && x.idOk && x.ch, 'stil nije ispravan', x);
        eq([x.s1.step, x.s1.chords.length, x.s1.bpm > 0, x.s3.chords.length, x.s3.bpm, x.s4.bpm > x.s1.bpm], [1, 4, true, 8, 0, true], 'koraci stila ' + x.id);
      }
      eq(r.lay.valcer, [0, 1, 2, 3, 4, 5], 'valcer: tri dobe po taktu');
      eq(r.lay.osmine, [0, 2, 3, 5, 6, 8, 9, 11], '6/8: šest osmina po taktu');
      eq(r.lay.safl.slice(0, 6), [0, 1, 1.667, 2, 3, 3.667], 'šafl: udarac „na i“ kasni');
      if (r.hasSave) expect(r.saved && r.saved.best === 82, 'rezultat po stilu nije sačuvan', r.saved);
    }
    await p.close();
  }
  // v2.5.76: cela runda u 3/4 na stazi (položen telefon): odbrojavanje jednog takta (2 · 1 · Kreni), runda stiže do rezultata
  const q = await open(ctx, 'phoneLand', { init: fakeMic }); await q.context().grantPermissions(['microphone']);
  await q.addInitScript(() => { localStorage.setItem('gitara-pr-ritam-stil', 'valcer'); localStorage.setItem('marli-ready-secs', '3'); });
  await boot(q, ctx, '#/vezbe/ritam', 2000);
  await q.evaluate(() => document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove()));
  await q.click('#prLevel [data-lv="normal"]'); eq(await q.textContent('#prBpm'), '80', 'valcer, korak 1: tempo 80');
  await q.click('#prGo'); await q.waitForTimeout(400);
  await q.evaluate(() => document.querySelectorAll('.modal-backdrop .btn.primary').forEach((b) => b.click()));
  const seen = new Set(); let strums = 0, bass = 0;
  for (let i = 0; i < 80; i++) {
    await q.waitForTimeout(250);
    const r = await q.evaluate(() => ({ b: document.querySelector('.trk-big')?.textContent || '', n: document.querySelectorAll('.ts').length, bs: document.querySelectorAll('.ts.bass').length, res: (() => { const x = document.querySelector('.trk-res'); return !!x && !x.hidden; })() }));
    if (r.b) seen.add(r.b); strums = Math.max(strums, r.n); bass = Math.max(bass, r.bs);
    if (i === 14 && SHOT) await q.screenshot({ path: `${SHOT}staza-valcer.png` });
    if (r.res) break;
  }
  expect(seen.has('2') && seen.has('1') && !seen.has('3'), 'odbrojavanje u 3/4 (2 · 1 · Kreni)', [...seen]);
  expect(strums >= 3 && bass >= 1, 'udarci / bas na stazi', { strums, bass });
  expect(await q.evaluate(() => { const x = document.querySelector('.trk-res'); return !!x && !x.hidden; }), 'runda u 3/4 nije stigla do rezultata');
  expect(!q.errs.length, 'greške (staza)', q.errs);
  await q.close();
}
