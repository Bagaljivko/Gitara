// v2.5.78 (vlasnik: „napravi pa vidimo“; agenti za igre, akustiku i nastavnika): brzi start (igra već igrana), lestvica tempa
// (najbrži čist tempo se pamti, sinhronizuje i spaja), „Danas · 3 vežbe“ iz slabih mesta, „Za početak časa“ kod nastavnika.
import { open, boot, addSong, expect, eq } from '../lib.mjs';
export const name = 'Igre: brzi start, lestvica tempa, Danas · 3 vežbe; nastavnik: Za početak časa';
export const timeout = 120;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '70-games-plus-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  for (const dev of ['phone', 'desk']) {
    const p = await open(ctx, dev); if (dev === 'desk') await p.setViewportSize({ width: 1366, height: 768 });
    await boot(p, ctx, '#/pesme', 900);
    const sid = await addSong(p, { title: 'Lane moje', chords: ['Am', 'F', 'C', 'G'], lines: 3 });
    const shot = async (n) => { if (SHOT) { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}${dev}-${n}.png` }); } };
    // lestvica: čist tempo se pamti (samo 80+, ne „Čekaj me“), spaja se kao najveći
    const lad = await p.evaluate(async (sid) => {
      const P = await import('./src/practice.js'); const M = await import('./src/syncMerge.js'); const { settings } = await import('./src/db.js');
      await P.saveResult('promena', { score: 85, tempo: 70 }); await P.saveResult('promena', { score: 60, tempo: 90 }); await P.saveResult('promena', { score: 95, tempo: 100, noTempoUp: true });
      await P.saveResult('pauk', { score: 90, tempo: 60 }); await P.saveResult('ritam', { score: 92, tempo: 80 });
      await P.saveResult('pesma', { score: 55, tempo: 60 }, [sid, '0']); await P.saveResult('pesma', { score: 88, tempo: 60 }, [sid, '1']);
      const st = await settings.get('practice', {});
      const c = M.cleanPractice(st), m = M.mergePractice({ v: 1, games: { promena: { best: 50, cleanBpm: 110, lastDay: '2020-1-1' } }, songs: {} }, c);
      return { clean: st.games.promena.cleanBpm, kept: c.games.promena.cleanBpm, merged: m.games.promena.cleanBpm };
    }, sid);
    eq(lad, { clean: 70, kept: 70, merged: 110 }, dev + ': lestvica tempa (čuva se, sinhronizuje, spaja)');
    // „Danas · 3 vežbe“
    await p.goto(ctx.base + '#/vezbe?t=n'); await p.reload(); await p.waitForSelector('#prToday');
    const d3 = await p.evaluate(() => ({ all: document.querySelector('#prToday .d3-all')?.textContent || '', cls: document.querySelector('#prToday').className, rows: [...document.querySelectorAll('#prToday .tch-row b')].map((b) => b.textContent), done: document.querySelectorAll('#prToday .d3-done').length, btn: document.querySelector('#prToday .btn.primary')?.textContent || '' }));
    expect(/pr-d3/.test(d3.cls) && d3.rows.length === 3 && /Pauk/.test(d3.rows[0]) && /Lane moje/.test(d3.rows[2]), dev + ': Danas · 3 vežbe', d3);
    expect(d3.done === 3 && !d3.btn && /Sve tri/.test(d3.all), dev + ': sve tri urađene danas', d3); // sve tri su odigrane gore
    await shot('1-danas-3');
    // brzi start: igra već igrana — „Igraj ›“ na vrhu, podešavanja iza jednog reda
    await p.go('#/vezbe/promena', 1800);
    const q = await p.evaluate(() => ({ card: !!document.querySelector('#prQuick'), hidden: getComputedStyle(document.querySelector('.pr-setup')).display === 'none' || !document.querySelector('.pr-setup .pr-speed')?.offsetParent, sum: document.querySelector('#prQuickSum')?.textContent || '' }));
    expect(q.card && q.hidden && /BPM|Čekaj/.test(q.sum), dev + ': brzi start', q);
    await shot('2-brzi-start');
    await p.click('#prQuickSet'); await p.waitForTimeout(300);
    expect(await p.evaluate(() => !!document.querySelector('.pr-setup .pr-speed')?.offsetParent && !document.querySelector('#prQuickSet')), dev + ': „Podešavanja igre“ ne otvara podešavanja');
    await p.go('#/vezbe/sluh', 1500); expect(!(await p.locator('#prQuick').count()), dev + ': brzi start u igri koja nije igrana');
    // nastavnik: „Za počeka časa“ iz sažetka napretka
    const card = await p.evaluate(async () => {
      const V = await import('./src/teachView.js'); const { LANGS } = await import('./src/i18n.js'); const X = await import('./src/practiceText.js'); for (const [k, v] of Object.entries(X.sr)) if (!(k in LANGS.sr)) LANGS.sr[k] = v;
      const h = V.startCardHTML({ name: 'Ana', notes: [{ at: Date.now() - 6 * 864e5 }] }, { days: [0, 600000, 0, 900000, 300000, 0, 0], lastDay: 1, streak: 2, games: [{ id: 'promena', n: 6, best: 62 }, { id: 'pauk', n: 3, best: 90 }], songs: [{ title: 'Lane moje', n: 4, from: 55, to: 78 }], tasks: { a: [3, 1], b: [0, 0], c: [2, 1] }, planSeen: Date.now() - 864e5 });
      const d = document.createElement('div'); d.innerHTML = h; document.querySelector('.view').prepend(d); scrollTo(0, 0);
      return d.innerText.replace(/\s+/g, ' ');
    });
    expect(/Za početak časa/i.test(card) && /Plan otvoren · juče/.test(card) && /3 dana/.test(card) && /Promena akorda/.test(card) && /55 do 78/.test(card) && /2 od 3/.test(card) && /Plan otvoren/.test(card), dev + ': Za početak časa', card);
    await shot('4-za-pocetak-casa');
    expect(!p.errs.length, dev + ': greške', p.errs);
    await p.close();
  }
}
