// v2.5.80 (vlasnik: „uradi ostalo“): metronom sa podelom doba i tihim taktovima, „Čist akord“ iz rečnika akorda
// (žica po žica, koje žice ne zvone), ritam delova pesme poravnat, „Uz video“ ima brzinu i petlju A–B.
import { open, boot, addSong, expect, eq, overflowCheck, appModule } from '../lib.mjs';
export const serial = true; // pravi zvuk ili pravi sat (mikrofon, odbrojavanje, metronom) — ide sama, posle paralelnih
export const name = 'Vežbanje: podela doba, tihi taktovi, čist akord, Sluh dodirom, poravnat ritam delova';
export const timeout = 120;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '72-practice-tools-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  for (const dev of ['phone', 'desk']) {
    const p = await open(ctx, dev); if (dev === 'desk') await p.setViewportSize({ width: 1366, height: 768 });
    const tap = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('nema ' + s); e.click(); }, sel);
    const shot = async (n) => { if (SHOT) { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}${dev}-${n}.png` }); } };
    await boot(p, ctx, '#/akordi', 1200);
    await tap('[data-pane="rhythm"]'); await p.waitForTimeout(800); if (!(await p.locator('#mSubs').count())) throw new Error('nema #mSubs: ' + (await p.evaluate(() => document.querySelector('#rhPane')?.innerHTML.slice(0, 300))));
    await tap('[data-sub="3"]');
    eq(await p.evaluate(() => [localStorage.getItem('gitara-rh-sub'), document.querySelector('[data-sub="3"]').classList.contains('active')]), ['3', true], dev + ': triole izabrane');
    // v2.5.81: izbor ide na druge uređaje (sinhronizovan zapis lsPrefs)
    const ps = await appModule(p, 'prefsSync.js'); await ps.evaluate((m) => m.syncPrefs());
    const lp = await p.evaluate(async () => { const { settings } = await import('./src/db.js'); return ((await settings.get('lsPrefs', null)) || {}).v || {}; });
    eq(lp['gitara-rh-sub'], '3', dev + ': podela doba ide u sinhronizaciju');
    await tap('#mGap');
    await p.waitForTimeout(200);
    expect(await p.evaluate(() => !document.querySelector('#mGapBox').hidden), dev + ': tihi taktovi — izbor se vidi');
    await tap('[data-gap="1:1"]');
    await p.evaluate(() => { const r = document.querySelector('#mRange'); r.value = 220; r.dispatchEvent(new Event('input')); });
    await tap('#mPlay');
    let silent = false; for (let i = 0; i < 40 && !silent; i++) { await p.waitForTimeout(100); silent = await p.evaluate(() => document.querySelector('#mBig').classList.contains('silent')); }
    expect(silent, dev + ': posle prvog takta metronom ćuti (tih takt)');
    await shot('1-metronom');
    await tap('#mPlay');
    const o = await overflowCheck(p); expect(!o.page && !o.items.length, dev + ': metronom izlazi van ekrana', o);
    // rečnik akorda → Čist akord
    await tap('[data-pane="dict"]'); await p.waitForSelector('#dClean');
    await tap('[data-r="G"]'); await tap('#dClean'); await p.waitForTimeout(1800);
    const cc = await p.evaluate(() => ({ hash: location.hash, opts: (document.querySelector('.pr-gtitle')?.innerText || '') + ' / ' + (document.querySelector('#prExplain')?.innerText || '') }));
    expect(/#\/vezbe\/bare\?ch=G&v=0/.test(cc.hash) && /Čist akord: G/.test(cc.opts) && /žicu po žicu/.test(cc.opts) && !/Barré/.test(cc.opts), dev + ': Čist akord otvara proveru žicu po žicu', cc);
    await shot('2-cist-akord');
    // Sluh: viši/niži, dur/mol, interval — dodirom, bez mikrofona
    await p.go('#/vezbe/sluh', 1500);
    await tap('[data-m="mm"]'); await p.waitForTimeout(300);
    const ear = await p.evaluate(() => ({ m: localStorage.getItem('gitara-pr-sluh-mode'), chips: document.querySelectorAll('.pr-chips [data-m]').length, info: document.body.innerText.includes('dur (vedar) ili mol') }));
    eq(ear, { m: 'mm', chips: 6, info: true }, dev + ': Sluh — način „Dur ili mol“');
    await tap('#prGo'); let ans = 0; for (let i = 0; i < 40 && !ans; i++) { await p.waitForTimeout(250); ans = await p.evaluate(() => document.querySelectorAll('#eaAns [data-ans]').length); }
    expect(ans === 2, dev + ': Sluh dodirom — dva odgovora (dur, mol)', ans);
    await shot('4-sluh');
    await p.evaluate(() => document.querySelector('#eaAns [data-ans]').click()); await p.waitForTimeout(400);
    expect(await p.evaluate(() => /1 \/ 10/.test(document.querySelector('#eaCount')?.textContent || '')), dev + ': Sluh — pitanje 1/10 posle odgovora');
    // ritam delova pesme počinje na istom mestu
    const sid = await addSong(p, { title: 'Poravnato', chords: ['G', 'C'], sections: 2, strum: { id: 'folk', sig: '4/4', steps: 'D-DU-UDU' } });
    await p.go('#/pesma/' + sid, 1500);
    const xs = await p.evaluate(() => [...document.querySelectorAll('.sec-head .pattern')].map((x) => Math.round(x.getBoundingClientRect().left)));
    expect(xs.length >= 2 && new Set(xs).size === 1, dev + ': ritam „Strofa“ i „Refren“ počinje na istom mestu', xs);
    await shot('3-poravnato');
    await p.close();
  }
}
