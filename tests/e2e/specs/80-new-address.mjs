// v2.5.90: prelazak na novu adresu kroz pravi pregledač, sa dve adrese (127.0.0.1 = stara, localhost = nova; isti
// server, različito poreklo → odvojeni podaci, kao github.io i pages.dev). predaja.html na staroj otvara novu adresu,
// šalje sve; nova proverava i javlja. Proverava: prvo kopija (bez nje nema prenosa), uspeh sa tačnim brojevima i istim
// uređajem za sinhronizaciju, zaključana stara adresa (i druge kartice), „Ovde već ima podataka“ (samo dodavanje),
// „Prenesi ponovo“, izgubljena stavka → „Nešto nije stiglo“ i ništa upisano, put preko fajla (iPhone).
import { open, expect, eq } from '../lib.mjs';
export const name = 'Prelazak na novu adresu (dve adrese, provera po vrsti, fajl)';
export const timeout = 180;

export async function run(ctx) {
  const port = new URL(ctx.base).port, OLD = `http://127.0.0.1:${port}`, NEW = `http://localhost:${port}`;
  const init = (o) => {
    window.__marliHandoff = o;
    if (o.app) { // instalirana aplikacija na Androidu (Chrome je pauzira kad otvori novi prozor)
      Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
      const mm = window.matchMedia.bind(window), on = () => {};
      window.matchMedia = (q) => (/display-mode: standalone/.test(q) ? { matches: true, media: q, onchange: null, addEventListener: on, removeEventListener: on, addListener: on, removeListener: on, dispatchEvent: () => false } : mm(q));
    }
  };
  const h1 = (p) => p.evaluate(() => (document.querySelector('#box h1, #migGate h1') || {}).textContent || '');
  const waitH = async (p, re, n = 60) => { for (let i = 0; i < n; i++) { const t = await h1(p).catch(() => ''); if (re.test(t)) return t; await p.waitForTimeout(250); } return h1(p); };
  const dbCount = (p) => p.evaluate(async () => { const db = await import('./src/db.js'); const all = await db.songs.all(); return { songs: all.filter((s) => !s.demo).map((s) => s.title).sort(), students: ((await db.settings.get('students', [])) || []).map((s) => s.id).sort(), set: ((await db.settings.get('setlists', [])) || []).map((x) => x.id), node: localStorage.getItem('gitara-node') }; });
  async function seed(p, { backup = true } = {}) {
    await p.goto(OLD + '/#/pesme'); await p.waitForTimeout(500);
    await p.evaluate(async (backup) => {
      const db = await import('./src/db.js');
      for (const n of ['Prva', 'Druga', 'Treća']) await db.songs.save({ title: n, artist: 'B', sections: [{ name: 'S', lines: [{ text: n, chords: [{ chord: 'G', position: 0 }] }] }] });
      await db.settings.set('students', [{ id: 'u1', name: 'Ana' }, { id: 'u2', name: 'Bora' }]);
      await db.settings.set('setlists', [{ id: '1', name: 'Nastup', songs: [] }]);
      localStorage.setItem('gitara-node', 'n-stari');
      if (backup) localStorage.setItem('marli-autobk', JSON.stringify({ day: '2026-12-05', at: Date.now() - 3600e3, n: 3 }));
    }, backup);
  }
  async function move(p, { expectDone = true, reuse = null, btn = 'go' } = {}) {
    // isti prozor nove adrese se ponovo koristi (ime prozora), ali se uvek učitava ispočetka (nova adresa u ?prijem=)
    // (ili nov prozor, ako je predaja otvorena iz druge kartice — pregledač ime prozora vezuje za karticu)
    const pop = Promise.race([p.context().waitForEvent('page'), ...(reuse ? [reuse.waitForEvent('load').then(() => reuse)] : [])]);
    await p.click(`[data-mg="${btn}"]`);
    const w = await pop;
    await waitH(w, expectDone ? /Sve je stiglo|Ovde već ima|Nešto nije stiglo/ : /./);
    return w;
  }

  // 1) bez kopije: prvo „Sačuvaj kao fajl“, pa prenos; uspeh, isti brojevi, isti uređaj; stara zaključana
  {
    const p = await open(ctx, 'phone', { init, arg: { old: OLD, new: NEW } });
    await seed(p, { backup: false });
    await p.goto(OLD + '/predaja.html');
    eq(await waitH(p, /seli/), 'MARLI se seli na novu adresu', 'naslov');
    const txt = await p.textContent('#box');
    expect(/Prvo rezervna kopija/.test(txt) && /3 pesme · 1 lista · 2 učenika/.test(txt), 'bez kopije: prvo fajl; šta se prenosi', txt);
    eq(await p.textContent('[data-mg="go"]'), 'Sačuvaj kao fajl', 'glavno dugme je čuvanje fajla'); expect(/se pojavljuje „Prenesi/.test(await p.textContent('#box')), 'najava drugog koraka');
    const dl = p.waitForEvent('download'); await p.click('[data-mg="go"]'); const file = await dl;
    expect(/^MARLI-prenos-\d{4}-\d\d-\d\d\.json(\.gz)?$/.test(file.suggestedFilename()), 'fajl sačuvan', file.suggestedFilename());
    await p.waitForSelector('[data-mg="go"]:has-text("Prenesi na novu adresu")');
    const other = await p.context().newPage(); await other.goto(OLD + '/#/pesme'); await other.waitForTimeout(400); // druga kartica stare adrese
    const w = await move(p);
    eq(await h1(w), 'Sve je stiglo', 'nova adresa: sve je stiglo');
    const rows = await w.textContent('#migGate');
    expect(/Pesme3/.test(rows.replace(/\s+/g, '')) && /Učenici2/.test(rows.replace(/\s+/g, '')), 'brojevi po vrsti', rows);
    const got = await dbCount(w);
    eq(JSON.stringify({ ...got, node: 0 }), JSON.stringify({ songs: ['Druga', 'Prva', 'Treća'], students: ['u1', 'u2'], set: ['1'], node: 0 }), 'nova adresa ima sve');
    expect(got.node && got.node !== 'n-stari', 'nov uređaj za sinhronizaciju (ne piše u fajlove stare adrese)', got.node);
    eq(await waitH(p, /Gotovo/), 'Gotovo — MARLI je na novoj adresi', 'stara adresa: gotovo');
    await other.waitForTimeout(800);
    expect(/predaja\.html/.test(other.url()), 'druga kartica stare adrese je prešla na predaju (ništa se tu više ne menja)', other.url());
    const again = await p.context().newPage(); await again.goto(OLD + '/#/pesme'); await again.waitForTimeout(800);
    expect(/predaja\.html/.test(again.url()) && /na novoj adresi/.test(await h1(again)), 'aplikacija na staroj adresi je zaključana', again.url());
    // „Prenesi ponovo“: posle nove pesme na staroj (kao da je dodata pre zaključavanja) dodaje samo nju
    await again.evaluate(async () => { const db = await import('./src/db.js'); await db.songs.save({ title: 'Četvrta', artist: 'B', sections: [] }); });
    await w.evaluate(async () => { const db = await import('./src/db.js'); const s = (await db.songs.all()).find((x) => x.title === 'Prva'); await db.songs.save({ ...s, title: 'Prva (izmenjena na novoj)' }); });
    eq(await again.textContent('[data-mg="alt"]'), 'Prenesi ponovo', 'zaključana: Prenesi ponovo');
    const w2 = await move(again, { reuse: w, btn: 'alt' });
    eq(await h1(w2), 'Sve je stiglo', 'prenesi ponovo: bez pitanja, samo dodavanje');
    eq(JSON.stringify((await dbCount(w2)).songs), JSON.stringify(['Druga', 'Prva (izmenjena na novoj)', 'Treća', 'Četvrta'].sort()), 'dodata samo nova, izmena na novoj ostaje');
    eq(p.errs.concat(w.errs).join(' | '), '', 'bez grešaka');
  }

  // 2) nova adresa već ima nešto → pitanje, „Dodaj ono što nedostaje“
  {
    const p = await open(ctx, 'phone', { init, arg: { old: OLD, new: NEW } });
    const n = await p.context().newPage(); await n.goto(NEW + '/#/pesme'); await n.waitForTimeout(500);
    await n.evaluate(async () => { const db = await import('./src/db.js'); await db.songs.save({ title: 'Samo ovde', artist: 'X', sections: [] }); localStorage.setItem('gitara-node', 'n-ovde'); });
    await seed(p);
    await p.goto(OLD + '/predaja.html'); await waitH(p, /seli/);
    const w = await move(p);
    eq(await h1(w), 'Ovde već ima podataka', 'pitanje pre dodavanja');
    expect(/1 pesma/.test(await w.textContent('#migGate')), 'brojevi sa obe strane');
    await w.click('[data-mg="go"]'); await waitH(w, /Sve je stiglo/);
    eq(JSON.stringify((await dbCount(w)).songs), JSON.stringify(['Druga', 'Prva', 'Samo ovde', 'Treća']), 'ništa nije zamenjeno');
    eq((await dbCount(w)).node || '', 'n-ovde', 'uređaj ove adrese ostaje (ne preuzima se uređaj stare)');
  }

  // 3) izgubljena stavka → „Nešto nije stiglo“, upisano uklonjeno, stara nije zaključana
  {
    const p = await open(ctx, 'phone', { init, arg: { old: OLD, new: NEW, drop: 1 } });
    await seed(p);
    await p.goto(OLD + '/predaja.html'); await waitH(p, /seli/);
    const w = await move(p);
    eq(await h1(w), 'Nešto nije stiglo', 'nova adresa: nije stiglo');
    eq(JSON.stringify((await dbCount(w)).songs), '[]', 'upisano je uklonjeno');
    eq(await waitH(p, /Nešto nije/), 'Nešto nije stiglo', 'stara adresa zna');
    const lock = await p.evaluate(() => localStorage.getItem('marli-moved-to'));
    eq(lock, null, 'stara adresa nije zaključana');
  }

  // 4) iPhone: put preko fajla — fajl sa stare, „Vrati iz fajla“ na novoj, ista provera
  {
    const p = await open(ctx, 'phone', { init, arg: { old: OLD, new: NEW } });
    await seed(p);
    await p.goto(OLD + '/predaja.html'); await waitH(p, /seli/);
    const dl = p.waitForEvent('download'); await p.click('[data-mg="alt"]'); const file = await dl; const path = await file.path();
    const n = await p.context().newPage(); await n.goto(NEW + '/#/podesavanja'); await n.waitForTimeout(700);
    await n.click('.set-row[data-open="file"]'); await n.waitForTimeout(400);
    const fc = n.waitForEvent('filechooser'); await n.click('[data-bkf="full:open"]'); await (await fc).setFiles(path);
    eq(await waitH(n, /Sve je stiglo/), 'Sve je stiglo', 'fajl: ista provera i isti ekran');
    eq(JSON.stringify((await dbCount(n)).students), JSON.stringify(['u1', 'u2']), 'učenici iz fajla');
  }

  // 5) instalirana aplikacija na Androidu: prenos se otvara u Chrome-u (isti podaci), ne u novom prozoru koji bi je pauzirao
  {
    const p = await open(ctx, 'phone', { init, arg: { old: OLD, new: NEW, app: 1 } });
    await seed(p);
    await p.goto(OLD + '/predaja.html'); await waitH(p, /seli/);
    const pages = p.context().pages().length;
    await p.click('[data-mg="go"]');
    eq(await waitH(p, /Chrome/), 'Prenos se nastavlja u Chrome-u', 'aplikacija → Chrome');
    eq(p.context().pages().length, pages, 'bez novog prozora');
    const url = await p.evaluate(() => window.__marliIntent || '');
    expect(new RegExp('^intent://127\\.0\\.0\\.1:' + port + '/predaja\\.html\\?mc=1#Intent;scheme=http;package=com\\.android\\.chrome;end$').test(url), 'adresa za Chrome', url);
    expect(!(await p.evaluate((k) => localStorage.getItem(k), 'marli-moving')), 'stara adresa nije zaključana dok prenos nije gotov');
    // u Chrome-u: ista stranica, isti deljeni link (#…) — oznaka se skida
    const c = await p.context().newPage(); await c.goto(OLD + '/predaja.html?mc=1&mh=%23d%2FX'); await waitH(c, /seli/);
    eq(c.url(), OLD + '/predaja.html#d/X', 'u Chrome-u: ista adresa kao u aplikaciji');
  }
}