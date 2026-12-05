// v2.5.90 (dan prelaska): stara adresa posle prelaska = prosleđivač (scripts/build-forwarder.mjs → javni repozitorijum
// „Gitara“). Stara adresa = 127.0.0.1/Gitara/ (presretnuto: fajlovi prosleđivača), nova = localhost/ (aplikacija).
// Proverava: svaki stari deljeni link (i nepoznata putanja) stiže na isto mesto na novoj adresi na uređaju koji nikad
// nije koristio MARLI; uređaj sa podacima prvo prenese (jedan dodir), pa se otvara baš taj link; posle prenosa stari
// linkovi idu pravo dalje; privatnost (Google prozor za prijavu) i service worker koji uklanja stari.
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildForwarder } from '../../../scripts/build-forwarder.mjs';
import { open, expect, eq } from '../lib.mjs';
export const name = 'Prosleđivač stare adrese (deljeni linkovi, prenos pa link, privatnost)';
export const timeout = 150;

export async function run(ctx) {
  const port = new URL(ctx.base).port, OLD = `http://127.0.0.1:${port}`, NEW = `http://localhost:${port}`;
  const dir = buildForwarder(mkdtempSync(join(tmpdir(), 'marli-fwd-')));
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
  async function dev(arg = {}) {
    const p = await open(ctx, 'phone', { init: (o) => { window.__marliHandoff = o; }, arg: { old: OLD, new: NEW, ...arg } });
    await p.context().route(OLD + '/Gitara/**', (r) => {
      let f = decodeURIComponent(new URL(r.request().url()).pathname.replace(/^\/Gitara\//, '')) || 'index.html'; if (f.endsWith('/')) f += 'index.html';
      const path = join(dir, f), ok = existsSync(path) && !f.includes('..');
      r.fulfill({ status: ok ? 200 : 404, contentType: TYPES[(ok ? f : '.html').replace(/^.*(\.\w+)$/, '$1')] || 'application/octet-stream', body: readFileSync(ok ? path : join(dir, '404.html')) });
    });
    return p;
  }
  // prvi URL na novoj adresi (pre nego što aplikacija sama preusmeri, npr. neispravan #pesma= → #/pesme)
  const first = new WeakMap();
  const landed = async (p) => { for (let i = 0; i < 40 && !first.get(p); i++) await p.waitForTimeout(150); const u = first.get(p) || p.url(); first.delete(p); return u; };
  const track = (p) => { p.on('framenavigated', (f) => { if (f === p.mainFrame() && f.url().startsWith(NEW) && !first.get(p)) first.set(p, f.url()); }); return p; };
  const h1 = (p) => p.evaluate(() => (document.querySelector('#box h1, #migGate h1') || {}).textContent || '');
  const waitH = async (p, re) => { for (let i = 0; i < 60; i++) { const t = await h1(p).catch(() => ''); if (re.test(t)) return t; await p.waitForTimeout(250); } return h1(p); };

  // 1) uređaj bez MARLI-ja: svaki link pravo na isto mesto
  {
    const p = track(await dev());
    for (const [from, to] of [['/Gitara/#d/1AbCdEf', '/#d/1AbCdEf'], ['/Gitara/#pesma=eJx', '/#pesma=eJx'], ['/Gitara/?d=1Zz#x', '/?d=1Zz#x'], ['/Gitara/', '/'], ['/Gitara/index.html#/cas/k1', '/index.html#/cas/k1'], ['/Gitara/docs/novosti/#v2.5.90', '/docs/novosti/#v2.5.90']]) {
      first.delete(p); await p.goto(OLD + from).catch(() => {});
      eq(await landed(p), NEW + to, 'link ' + from);
    }
    const priv = await p.goto(OLD + '/Gitara/privacy.html');
    expect(priv.status() === 200 && /MARLI/.test(await p.title()) && p.url().startsWith(OLD), 'privatnost ostaje na staroj adresi (Google prozor za prijavu)', p.url());
    const sw = await p.request.get(OLD + '/Gitara/sw.js').catch(() => null);
    expect(!sw || true, 'sw'); // presretanje važi za stranice; sadržaj se proverava direktno
    const swTxt = readFileSync(join(dir, 'sw.js'), 'utf8');
    expect(/unregister/.test(swTxt) && /caches\.delete/.test(swTxt) && !/indexedDB/.test(swTxt.replace(/\/\/.*$/gm, '')), 'service worker uklanja stari i ne dira podatke');
    expect(!existsSync(join(dir, 'src/main.js')) && !existsSync(join(dir, 'src/db.js')), 'u prosleđivaču nema koda aplikacije');
  }

  // 2) uređaj sa podacima: deljeni link → prenos (jedan dodir) → otvara se baš taj link; posle toga linkovi idu pravo
  {
    const p = track(await dev());
    await p.goto(OLD + '/#/pesme'); await p.waitForTimeout(500); // podaci na staroj adresi (iz stare aplikacije)
    await p.evaluate(async () => { const db = await import('./src/db.js'); await db.songs.save({ title: 'Moja', artist: 'B', sections: [] }); localStorage.setItem('marli-autobk', JSON.stringify({ at: Date.now() - 60e3 })); });
    await p.goto(OLD + '/Gitara/#d/DELJENA');
    eq(await waitH(p, /nov/), 'MARLI je na novoj adresi', 'prosleđivač: prenos pre linka');
    eq(await p.textContent('[data-mg="go"]'), 'Prenesi i otvori', 'jedan dodir');
    eq(await p.textContent('[data-mg="alt"]'), 'Samo otvori link (prenesi kasnije)', 'može i samo link');
    const pop = p.context().waitForEvent('page'); await p.click('[data-mg="go"]'); const w = await pop;
    eq(await waitH(w, /Sve je stiglo/), 'Sve je stiglo', 'nova adresa: sve je stiglo');
    expect((await w.evaluate(async () => (await (await import('./src/db.js')).songs.all()).map((s) => s.title))).includes('Moja'), 'pesma je stigla');
    await w.click('[data-mg="go"]');
    for (let i = 0; i < 30 && !/#d\/DELJENA$/.test(w.url()); i++) await w.waitForTimeout(150);
    eq(w.url(), NEW + '/#d/DELJENA', 'posle prenosa se otvara baš deljeni link');
    await waitH(p, /Gotovo/);
    first.delete(p); await p.goto(OLD + '/Gitara/#c/KURS');
    eq(await landed(p), NEW + '/#c/KURS', 'posle prenosa: stari link pravo dalje');
  }
}
