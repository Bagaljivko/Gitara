// v2.5.77 (navigacija, zahtev vlasnika + agenti za proizvod / QA / dizajn): „dobijem pesmu → učim je → nazad“.
// Učenje pesme pripada pesmi: kartica „Pesme“ ostaje istaknuta, „‹ ime pesme“ vraća korak unazad (korak → put → pesma),
// pesma se vidi na svakom koraku, „‹“ i sistemsko „nazad“ se slažu (bez kruga). Lista pamti mesto i pretragu, ekran
// neispravnog linka nije zamka, koraci preživljavaju ponovno učitavanje, posle uvoza „šta sad“, „Od nastavnika“ → nazad tamo.
import { open, boot, addSong, addSongs, expect, eq } from '../lib.mjs';
export const name = 'Navigacija pesme: ‹ ime pesme, kartica Pesme, bez kruga, mesto u listi, mrtav link, posle uvoza';
export const timeout = 150;
const SHOT = process.env.MARLI_SHOTS || '';
export async function run(ctx) {
  for (const dev of ['phone', 'desk']) {
    const p = await open(ctx, dev); if (dev === 'desk') await p.setViewportSize({ width: 1366, height: 768 });
    await boot(p, ctx, '#/pesme', 900);
    await addSongs(p, 40, { title: 'Pesma' });
    const id = await addSong(p, { title: 'Lane moje', artist: 'Ž. Joksimović', key: 'Am', chords: ['Am', 'F', 'C', 'G'], lines: 4 });
    const E = encodeURIComponent(id);
    const st = () => p.evaluate(() => ({ hash: location.hash, back: document.querySelector('.view .back')?.textContent.trim() || '', href: document.querySelector('.view .back')?.getAttribute('href') || '', tab: document.querySelector('.nav a.active')?.dataset.tab || '', ctx: document.querySelector('.pr-songctx')?.innerText.replace(/\s+/g, ' ') || '' }));
    const shot = async (n) => { if (SHOT) { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}nav-${dev}-${n}.png` }); } };
    // pesma → put pesme → korak
    await p.goto(ctx.base + '#/pesme'); await p.reload(); await p.waitForTimeout(900);
    await p.go('#/pesma/' + E, 1200);
    await p.go('#/vezbe/pesma/' + E, 1800);
    let s = await st();
    expect(/^‹ Lane moje/.test(s.back) && s.href === '#/pesma/' + E && s.tab === 'pesme' && !s.ctx, dev + ': put pesme (nazad = pesma, kartica Pesme)', s);
    await shot('1-put');
    await p.go('#/vezbe/promena?song=' + E, 1800);
    s = await st();
    expect(/^‹ Lane moje/.test(s.back) && s.href === '#/vezbe/pesma/' + E && s.tab === 'pesme' && /Lane moje/.test(s.ctx) && /korak \d od \d/.test(s.ctx), dev + ': korak (nazad = put, pesma i „korak N od M“ u redu, kartica Pesme)', s);
    expect(!(await p.locator('.cs-fromsong').count()), dev + ': stara traka „Iz pesme“ je ostala');
    if (dev === 'desk') eq(await p.evaluate(() => document.querySelector('.dsh-crumb').innerText.replace(/\s+/g, ' ').trim()), 'Pesme › Lane moje › Nauči ovu pesmu › Promena akorda', 'putanja na računaru');
    await shot('2-korak');
    await p.go('#/vezbe/rp?song=' + E, 1800);
    s = await st(); expect(/Lane moje/.test(s.ctx) && /^‹ Lane moje/.test(s.back), dev + ': ritam pesme pokazuje pesmu', s);
    // „‹“ i sistemsko nazad se slažu: korak → put → pesma → lista (bez kruga)
    await p.goBack(); await p.waitForTimeout(900); // sa rp na promena
    await p.click('.view .back'); await p.waitForTimeout(1200); eq((await st()).hash, '#/vezbe/pesma/' + E, dev + ': ‹ sa koraka → put pesme');
    await p.click('.view .back'); await p.waitForTimeout(1200); eq((await st()).hash, '#/pesma/' + E, dev + ': ‹ sa puta → pesma');
    await p.goBack(); await p.waitForTimeout(900); eq((await st()).hash, '#/pesme', dev + ': sistemsko nazad posle „‹“ ne vraća u korak (krug)');
    // igra bez pesme: kao do sada
    await p.go('#/vezbe/ritam', 1500); s = await st(); expect(s.href === '#/vezbe' && s.tab === 'vezbe' && !s.ctx, dev + ': igra bez pesme ostaje u Školi', s);
    // posle uvoza: „šta sad“ (adresa se čisti); iz „Od nastavnika“: nazad tamo
    await p.go('#/pesma/' + E + '?nova=1', 1500);
    const dlg = await p.evaluate(() => ({ btns: [...document.querySelectorAll('.modal-backdrop .btn')].map((b) => b.textContent.trim()), hash: location.hash }));
    expect(dlg.btns.length === 3 && /Sviraj/.test(dlg.btns[0]) && !/nova=/.test(dlg.hash), dev + ': posle uvoza nema „šta sad“', dlg);
    await shot('3-sta-sad');
    await p.click('.modal-backdrop .btn >> nth=1'); await p.waitForTimeout(1500); eq((await st()).hash, '#/vezbe/pesma/' + E, dev + ': „Nauči korak po korak“');
    await p.go('#/pesma/' + E + '?od=n', 1200); s = await st(); expect(/Od nastavnika/.test(s.back) && s.href === '#/od-nastavnika', dev + ': pesma od nastavnika — nazad', s);
    // neispravan link nije zamka
    await p.goto(ctx.base + '#g=abcdefghij'); await p.waitForTimeout(1200);
    await p.click('.view .card a.btn'); await p.waitForTimeout(1200);
    expect(await p.locator('.lib-view, .dk-top').count(), dev + ': „Nazad na pesme“ na neispravnom linku ne radi ništa');
    if (dev === 'phone') {
      // lista pamti mesto i pretragu
      await p.goto(ctx.base + '#/pesme'); await p.reload(); await p.waitForSelector('.song-link');
      await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(200);
      const y0 = await p.evaluate(() => Math.round(scrollY));
      await p.evaluate(() => { const a = [...document.querySelectorAll('a.song-link')].find((x) => x.getBoundingClientRect().top > 200); a.click(); }); await p.waitForTimeout(1200);
      expect((await st()).hash.startsWith('#/pesma/'), 'pesma se nije otvorila');
      await p.click('.view .back'); await p.waitForTimeout(1200);
      const y1 = await p.evaluate(() => Math.round(scrollY));
      expect(y0 > 300 && Math.abs(y1 - y0) < 60, 'lista se vratila na vrh umesto gde je bila', { y0, y1 });
      await p.click('#lSearchBtn'); await p.fill('#lSearch', 'Lane'); await p.waitForTimeout(500);
      await p.click('a.song-link'); await p.waitForTimeout(1200); await p.goBack(); await p.waitForTimeout(1300);
      eq(await p.evaluate(() => [document.querySelector('#lSearch').value, document.querySelectorAll('a.song-link').length]), ['Lane', 1], 'pretraga se izgubila posle povratka');
      // posle ponovnog učitavanja „‹ Pesme“ ne pravi krug
      await p.click('a.song-link'); await p.waitForTimeout(1000); await p.reload(); await p.waitForSelector('.view .back');
      await p.click('.view .back'); await p.waitForTimeout(1000); await p.goBack(); await p.waitForTimeout(900);
      expect(!(await st()).hash.startsWith('#/pesma/'), 'posle učitavanja: „‹ Pesme“ pa nazad vraća na pesmu (krug)', await st());
    }
    // v2.5.78: nova pesma preživljava ponovno učitavanje; kurs je pod karticom Škola
    if (dev === 'phone') {
      // kroz aplikaciju („+“ → „Napiši novu pesmu“) — objavljena kopija ima drugu adresu modula, pa direktan uvoz ne bi delio nacrt
      await p.go('#/pesme', 900); await p.click('#lAdd'); await p.click('[data-addk="new"]'); await p.waitForSelector('#eText');
      await p.fill('#eTitle', 'Moja nova'); await p.fill('#eText', '[Am]Prvi stih moje pesme'); await p.waitForTimeout(500);
      await p.reload(); await p.waitForSelector('#eText', { timeout: 5000 });
      eq(await p.evaluate(() => [document.querySelector('#eTitle').value, /Prvi stih/.test(document.querySelector('#eText').value)]), ['Moja nova', true], 'nova pesma posle ponovnog učitavanja');
      await p.evaluate(() => sessionStorage.removeItem('marli-ed-new'));
    }
    await p.evaluate(async () => { const { settings } = await import('./src/db.js'); await settings.set('courses', [{ v: 1, id: 'c1', name: 'Leto', ic: '📚', items: [], updatedAt: 1 }]); });
    await p.go('#/kurs/c1', 1300); eq((await st()).tab, 'vezbe', dev + ': kurs je pod karticom Škola');
    expect(!p.errs.length, dev + ': greške', p.errs);
    await p.close();
  }
}
