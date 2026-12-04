// v2.5.74: „Link za čas“ — nastavnik u rasporedu dodaje listu pesama času i dobija stalan link (QR / kopiraj / podeli);
// ko otvori link vidi SAMO te pesme, bez prijave i bez menija, i ništa mu se ne čuva; svira kroz listu („3 / 6“, kapo);
// izmena liste stiže na isti link („Osveži“); „Napravi nov link“ gasi stari; obrisan fajl se nikad tiho ne pravi ponovo;
// uređaj sa starijim podacima ne prepisuje noviji sadržaj; poslednji čas se pamti samo na uređaju („Tvoj čas“).
import { readFileSync } from 'node:fs';
import { open, expect, eq, addSong } from '../lib.mjs';
import { createSim, installSim } from '../../sim/driveSim.mjs';
export const name = 'Link za čas: raspored → link, posetilac svira bez prijave, osveži, nov link, bez tihog pravljenja';
export const timeout = 180;
const rd = (root, p, k) => (new RegExp(`${k}\\s*=\\s*'([^']*)'`).exec(readFileSync(new URL(p, root), 'utf8')) || [])[1];
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '66-class-link-' : ''; // svaka specifikacija svoje ime (paralelno)

export async function run(ctx) {
  const root = new URL('file://' + ctx.root.replace(/\/?$/, '/'));
  const NEW = { client: rd(root, 'src/drive.js', 'CLIENT_ID'), key: rd(root, 'src/shareConfig.js', 'SHARE_API_KEY'), helper: rd(root, 'src/shareConfig.js', 'TOKEN_HELPER') };
  const sim = createSim({ projects: { NEW: { apis: ['drive', 'youtube'] } }, clients: { [NEW.client]: { project: 'NEW' } }, keys: { [NEW.key]: { project: 'NEW', apis: ['drive', 'youtube'] } }, helpers: { [NEW.helper]: { client: NEW.client } } });
  const EMAIL = 'mile@x.test'; sim.addUser(EMAIL);
  const shot = async (p, n) => { if (SHOT) { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}${n}.png` }); } };

  // ---------- nastavnik (računar) ----------
  const d = await open(ctx, 'desk'); await d.setViewportSize({ width: 1366, height: 768 });
  await installSim(sim, d.context(), sim.device({ accounts: [EMAIL] }), { initScript: true });
  await d.goto(ctx.base + '#/pesme'); await d.waitForTimeout(600);
  const ids = []; for (const [title, capo] of [['Tiha noć', 2], ['Zvončići', 0], ['Let It Snow', 0]]) ids.push(await addSong(d, { title, artist: 'Božićna', key: 'G', lines: 3, extra: { capo } }));
  await d.evaluate(async (ids) => {
    await (await import('./src/sync.js')).connectSync();
    const C = await import('./src/collections.js'); const sl = await C.addSetlist('Božićni koncert'); await C.updateSetlist(sl.id, { songIds: ids });
    const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' });
    const day = new Date(); day.setHours(0, 0, 0, 0); const dow = (day.getDay() + 6) % 7;
    for (const n of ['Ana', 'Marko', 'Iva']) { const a = await M.addStudent({ name: n }); await M.updateStudent(a.id, { slot: { dow, hm: '12:00', dur: 60, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } }); }
    const s = await M.addStudent({ name: 'Sam' }); await M.updateStudent(s.id, { slot: { dow, hm: '15:00', dur: 45, every: 1, from: day.getTime() - 14 * 864e5, off: {}, moved: {} } });
  }, ids);
  await d.goto(ctx.base + '#/raspored'); await d.waitForTimeout(1500);
  await d.click('.sch-evg'); await d.waitForSelector('.modal-backdrop [data-cls]');
  expect(/Dodaj listu pesama/.test(await d.textContent('.modal-backdrop [data-cls]')), 'prazno stanje reda „Link za čas“');
  eq(await d.locator('.modal-backdrop [data-gi]').count(), 3, 'učenici u prozoru grupnog časa');
  await shot(d, 'desk-1-grupa-prazno');
  await d.click('.modal-backdrop [data-cls]');
  await d.waitForSelector('.dlg-stack .btn'); await d.click('.dlg-stack .btn:has-text("Božićni koncert")');
  await d.waitForSelector('.cls-dlg [data-c="qr"]', { timeout: 15000 });
  await shot(d, 'desk-2-link');
  const link = await d.evaluate(async () => ((await (await import('./src/db.js')).settings.get('classLinks', [])) || [])[0]);
  expect(link && link.fileId && link.slId && link.n === 3, 'zapis linka', link);
  const f = sim.file(link.fileId);
  expect(f && f.name === 'MARLI čas.json' && sim.publicRead(link.fileId), 'fajl linka: neutralno ime, javan', f && { name: f.name });
  expect(!(f.appProperties || {}).gitaraShare, 'fajl linka nosi oznaku koju čišćenje briše');
  await d.click('.cls-dlg [data-c="qr"]'); await d.waitForSelector('.qr-inv .qr-box svg'); await shot(d, 'desk-3-qr');
  await d.keyboard.press('Escape'); await d.waitForTimeout(200);
  eq([await d.locator('.qr-inv').count(), await d.locator('.cls-dlg').count()], [0, 1], 'Esc zatvara samo QR');
  await d.keyboard.press('Escape'); await d.waitForTimeout(300);
  // red sada pokazuje listu; jedan učenik ima isto dugme
  await d.click('.sch-evg'); await d.waitForSelector('.modal-backdrop [data-cls]');
  expect(/Božićni koncert · 3/.test(await d.textContent('.modal-backdrop [data-cls]')), 'red ne pokazuje listu');
  await shot(d, 'desk-1-grupa');
  await d.keyboard.press('Escape'); await d.waitForTimeout(300);
  await d.click('.sch-ev:not(.sch-evg)'); await d.waitForSelector('.dlg-stack');
  expect((await d.locator('.dlg-stack .btn').allTextContents()).some((x) => /^Link za čas/.test(x.trim())), 'jedan učenik: nema dugmeta „Link za čas“');
  await d.keyboard.press('Escape');

  // ---------- posetilac (telefon, bez naloga) ----------
  const v = await open(ctx, 'phone', { init: () => { window.__marliTest = { ...(window.__marliTest || {}), classPollMs: 700 }; } });
  await installSim(sim, v.context(), sim.device({ accounts: [] }), { initScript: true });
  await v.goto(ctx.base + '#c/' + link.fileId); await v.waitForSelector('.cls-view .tch-row');
  const land = await v.evaluate(async () => ({ h1: document.querySelector('.cls-view h1').textContent, sub: document.querySelector('.cls-view .sch-sub').textContent, rows: [...document.querySelectorAll('.cls-view .tch-row b')].map((b) => b.textContent).filter((x) => !/^\d+$/.test(x)),
    nav: getComputedStyle(document.querySelector('.nav')).display, songs: (await (await import('./src/db.js')).songs.all()).filter((s) => !s.demo).length, last: localStorage.getItem('marli-class-last') }));
  eq(land.h1, 'Božićni koncert', 'naslov'); expect(/Mile/.test(land.sub) && /3 pesme/.test(land.sub), 'podnaslov', land.sub);
  eq(land.rows, ['Tiha noć', 'Zvončići', 'Let It Snow'], 'pesme časa');
  eq(land.nav, 'none', 'meni aplikacije je vidljiv posetiocu'); eq(land.songs, 0, 'posetiocu je nešto sačuvano u pesme');
  expect(land.last && land.last.includes(link.fileId), 'poslednji čas nije zapamćen');
  await shot(v, 'phone-4-posetilac');
  await v.click('.cls-play'); await v.waitForSelector('.stage.st-guest #stCounter');
  let st = await v.evaluate(() => ({ c: document.getElementById('stCounter').textContent, capo: document.querySelector('.st-capo')?.textContent, scroll: getComputedStyle(document.getElementById('stScroll')).display, met: getComputedStyle(document.querySelector('.st-met-w')).display, hash: location.hash, title: document.getElementById('stTitle').textContent,
    top: document.getElementById('stCounter').getBoundingClientRect().top }));
  eq(st.c, '1 / 3', 'brojač'); expect(/Kapo 2/.test(st.capo) && /G/.test(st.capo), 'kapo i tonalitet', st.capo);
  eq([st.scroll, st.met], ['none', 'none'], 'metronom / automatsko pomeranje kod posetioca');
  expect(st.hash.startsWith('#c/' + link.fileId + '?i=0') && st.top >= 0, 'adresa ostaje link časa', st);
  await shot(v, 'phone-5-svira');
  await v.click('#stNext'); await v.waitForTimeout(300);
  st = await v.evaluate(() => ({ c: document.getElementById('stCounter').textContent, capo: document.querySelector('.st-capo')?.textContent, hash: location.hash }));
  eq(st.c, '2 / 3', 'sledeća pesma'); expect(/Bez kapa/.test(st.capo) && /\?i=1$/.test(st.hash), 'druga pesma', st);
  await v.reload(); await v.waitForSelector('.stage.st-guest #stCounter'); eq(await v.textContent('#stCounter'), '2 / 3', 'posle ponovnog učitavanja nastavlja na istoj pesmi');
  await v.click('#stExit'); await v.waitForSelector('.cls-view .tch-row');
  eq(await v.evaluate(() => [location.hash.includes('?i='), document.body.classList.contains('stage-mode')]), [false, false], '✕ vraća na spisak časa');

  // ---------- nastavnik menja listu → isti link, posetilac dobija „Osveži“ ----------
  const id4 = await addSong(d, { title: 'Feliz Navidad', artist: 'J. Feliciano', key: 'D', lines: 3 });
  const up = await d.evaluate(async ([id4]) => { const C = await import('./src/collections.js'); const sl = (await C.getSetlists())[0]; await new Promise((r) => setTimeout(r, 5)); await C.updateSetlist(sl.id, { songIds: [...sl.songIds, id4] }); return (await import('./src/classLink.js')).refreshAll(); }, [id4]);
  eq(up, 1, 'izmena liste nije poslata na link');
  eq(sim.listFiles({ owner: EMAIL, project: 'NEW' }).filter((x) => x.name === 'MARLI čas.json').length, 1, 'izmena je napravila nov fajl');
  await v.waitForSelector('#clsFresh', { timeout: 8000 }); await shot(v, 'phone-6a-osvezi');
  expect((await v.locator('#clsFresh').boundingBox()).height >= 44, '„Osveži“ je manje od 44 px');
  await v.click('#clsFresh'); await v.waitForTimeout(200);
  eq(await v.locator('.cls-view .set-grp .tch-row').count(), 4, 'posle „Osveži“');
  // „Tvoj čas“ u Pesmama (samo ovaj uređaj) i „Sačuvaj u moje pesme“ (obično uvoženje)
  await v.click('.cls-open a'); await v.waitForSelector('.cls-mine a');
  expect(/Tvoj čas/.test(await v.textContent('.cls-mine')) && (await v.evaluate(() => getComputedStyle(document.querySelector('.nav')).display)) !== 'none', '„Tvoj čas“ / meni posle izlaska');
  await shot(v, 'phone-7-tvoj-cas');
  await v.click('.cls-mine a'); await v.waitForSelector('.cls-view #clsSave'); await v.click('#clsSave'); await v.waitForTimeout(1200);
  expect((await v.evaluate(() => location.hash)).startsWith('#d/' + link.fileId) && await v.locator('.shared-view').count(), '„Sačuvaj u moje pesme“ ne otvara uvoženje');

  // ---------- pravila sinhronizacije ----------
  // uređaj koji nije uspeo da se uskladi (stariji podaci) ne šalje svoj sadržaj na link
  const before = sim.content(link.fileId);
  const stale = await d.evaluate(async () => { const C = await import('./src/collections.js'); const sl = (await C.getSetlists())[0]; await C.updateSetlist(sl.id, { name: 'Staro ime' }); window.__marliTest = { ...(window.__marliTest || {}), classSettled: () => false }; const n = await (await import('./src/classLink.js')).refreshAll(); delete window.__marliTest.classSettled; await C.updateSetlist(sl.id, { name: 'Božićni koncert' }); return n; });
  eq(stale, 0, 'neusklađen uređaj je poslao svoj sadržaj'); expect(sim.content(link.fileId) === before, 'sadržaj linka promenjen');
  // „Napravi nov link“: stari odmah prestaje da radi
  const nw = await d.evaluate(async () => { const C = await import('./src/classLink.js'); const l = (await C.getLinks())[0]; const r = await C.renew(l.id); return r.link && r.link.fileId; });
  expect(nw && nw !== link.fileId && !sim.file(link.fileId) && sim.publicRead(nw), 'nov link / stari fajl', { nw });
  await v.goto(ctx.base + '#c/' + link.fileId); await v.reload(); await v.waitForSelector('.cls-view .add-card');
  expect(/više ne radi/.test(await v.textContent('.cls-view')) && !(await v.evaluate(() => localStorage.getItem('marli-class-last'))), 'stari link: poruka / zapamćen čas', await v.textContent('.cls-view'));
  await shot(v, 'phone-6b-ne-radi');
  // fajl obrisan na Drive-u: ni dodavanje liste ni pozadina ne prave nov fajl bez pitanja
  const lost = await d.evaluate(async (nw) => {
    const S = await import('./src/shareService.js'); await S.deleteData(nw);
    const C = await import('./src/classLink.js'); const l = (await C.getLinks())[0];
    const col = await import('./src/collections.js'); const sl = (await col.getSetlists())[0]; await new Promise((r) => setTimeout(r, 5)); await col.updateSetlist(sl.id, { name: 'Božićni koncert 2' });
    return { bg: await C.refreshAll(), at: await C.attach(l.id, l.slId, { interactive: false }), same: (await C.getLinks())[0].fileId === nw };
  }, nw);
  eq([lost.bg, !!lost.at.lost, lost.same], [0, true, true], 'obrisan fajl');
  eq(sim.listFiles({ owner: EMAIL, project: 'NEW' }).filter((x) => x.name === 'MARLI čas.json').length, 0, 'tiho napravljen nov fajl');
  // zapis ovog uređaja je izgubio (drugi uređaj je u isto vreme napravio link za isti čas) → ovaj uređaj briše SVOJ fajl
  const lo = await d.evaluate(async () => {
    const C = await import('./src/classLink.js'); const { settings } = await import('./src/db.js'); const l = (await C.getLinks())[0];
    const r = await C.renew(l.id); const mine = r.link.fileId;
    await settings.set('classLinks', (await settings.get('classLinks', [])).map((x) => ({ ...x, fileId: 'fajlDrugogUredjaja01', old: [] })));
    await C.refreshAll();
    const col = await import('./src/collections.js'); const gone = await C.buildContent('nema-te-liste');
    await settings.set('classLinks', (await settings.get('classLinks', [])).map((x) => ({ ...x, fileId: mine })));
    return { mine, gone: gone.err };
  });
  expect(!sim.file(lo.mine), 'fajl čiji je zapis izgubio ostao je javan'); eq(lo.gone, 'nolist', 'obrisana lista');
  await d.evaluate(async () => { const C = await import('./src/classLink.js'); const l = (await C.getLinks())[0]; await C.renew(l.id); });
  // zapis je stavka sinhronizacije i ide u rezervnu kopiju
  const sy = await d.evaluate(async () => { const db = await import('./src/db.js'); const B = await import('./src/backups.js'); return { key: db.SYNC_SETTING_OF('cls:c0-1200'), bk: Array.isArray((await B.buildFull()).settings.classLinks) }; });
  eq(sy, { key: 'classLinks', bk: true }, 'sinhronizacija / kopija');
  // brisanje starog fajla nije uspelo (nema mreže) → ostaje zapisano i briše se čim može; link ne ostaje javan zauvek
  const pg = await d.evaluate(async () => {
    const C = await import('./src/classLink.js'); const l0 = (await C.getLinks())[0]; const r1 = await C.renew(l0.id); const f1 = r1.link.fileId;
    window.__marliTest = { ...(window.__marliTest || {}), delData: async () => { throw new Error('offline'); } };
    const r2 = await C.renew(l0.id); const gone = await C.detach(l0.id);
    const { settings } = await import('./src/db.js'); const mid = (await settings.get('classLinks', []))[0];
    delete window.__marliTest.delData;
    await C.refreshAll();
    return { f1, f2: r2.link.fileId, old2: r2.link.old, gone, mid, end: await settings.get('classLinks', []) };
  });
  eq([pg.old2, pg.gone, pg.mid.fileId, pg.mid.old.sort()], [[pg.f1], false, '', [pg.f1, pg.f2].sort()], 'neuspelo brisanje ostaje zapisano');
  eq([pg.end.length, !!sim.file(pg.f1), !!sim.file(pg.f2)], [0, false, false], 'stari fajlovi nisu obrisani kad je brisanje postalo moguće');
  expect(!d.errs.length && !v.errs.length, 'greške', { d: d.errs, v: v.errs });
  await d.close(); await v.close();
}
