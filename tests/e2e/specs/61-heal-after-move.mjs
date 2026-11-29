// v2.5.70 (Mile): posle prelaska — YouTube linkovi i slike učenika pregaženi starijom kopijom sa uređaja koji danima nije
// sinhronizovao vraćaju se SAMI. Samo dodaje: postojeći link/slika se ne menja, obrisana pesma ostaje obrisana, a stara
// kopija uređaja koji je prešao sam (via auto) se ne koristi. Jednom po uređaju.
import { open, boot, expect, eq } from '../lib.mjs';
export const name = 'Posle prelaska: vraćanje pregaženih YouTube linkova i slika učenika (samo dodaje)';
export const timeout = 90;

export async function run(ctx) {
  const p = await open(ctx, 'phone'); await boot(p, ctx, '#/pesme', 900);
  const setup = (via) => p.evaluate(async (via) => {
    const db = await import('./src/db.js'); const B = await import('./src/backups.js'); const E = await import('./src/syncEngine.js');
    for (const s of await db.songs.all()) await db.songs.remove(s.id);
    const mk = (title, yt) => db.songs.save({ title, artist: 'A', ...(yt ? { yt } : {}), sections: [{ name: 'S', lines: [{ text: 'tekst ' + title, chords: [{ chord: 'G', position: 0 }] }] }] });
    const a = await mk('Sa linkom', { listen: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' });
    const b = await mk('Druga', { listen: 'https://www.youtube.com/watch?v=bbbbbbbbbbb' });
    const c = await mk('Obrisana', { listen: 'https://www.youtube.com/watch?v=ccccccccccc' });
    const d = await mk('Moj novi link', { listen: 'https://www.youtube.com/watch?v=ddddddddddd' });
    await db.settings.set('students', [{ id: 'u1', name: 'Ana' }, { id: 'u2', name: 'Marko' }, { id: 'u3', name: 'Iva' }]);
    await db.settings.set('studentPhotos', [{ id: 'u2', u: 'data:image/jpeg;base64,AAA2' }, { id: 'u3', u: 'data:image/jpeg;base64,AAA3' }]);
    const e = await mk('Namerno bez linka', { listen: 'https://www.youtube.com/watch?v=fffffffffff' });
    // kopija pre prelaska (kao u migrate.js); Anina slika je u njoj u starom obliku (u spisku učenika) — nikad nije stigla u novu listu
    const data = await B.buildFull();
    data.settings.students = data.settings.students.map((x) => (x.id === 'u1' ? { ...x, photo: 'data:image/jpeg;base64,AAA1' } : x));
    await db.settings.set('migCopy', { at: Date.now(), n: data.songs.length, gz: await E.gzip(data) });
    // posle prelaska: starija kopija sa drugog uređaja pregazila (bez linkova, bez slika); 'Druga' ima sačuvanu „Prethodnu verziju“
    // pregažena STARIJOM kopijom (stariji datum izmene) — za razliku od namernog uklanjanja linka (noviji datum)
    const strip = async (s) => { const { yt, ...rest } = await db.songs.get(s.id); await db.songs.put({ ...rest, updatedAt: (rest.updatedAt || Date.now()) - 5000 }, { force: true }); };
    await strip(a); await strip(b);
    { const { yt, ...rest } = await db.songs.get(e.id); await new Promise((r) => setTimeout(r, 5)); await db.songs.save(rest); } // v2.5.72: namerno uklonjen link posle prelaska
    await db.versions.save('song:' + b.id, { ...b }, 'conflict');
    await db.songs.remove(c.id);
    await db.songs.save({ ...(await db.songs.get(d.id)), yt: { listen: 'https://www.youtube.com/watch?v=eeeeeeeeeee' } }); // posle prelaska izabran drugi snimak
    await db.settings.set('studentPhotos', [{ id: 'u2', u: 'data:image/jpeg;base64,NOVA' }]); // Marko ima novu; Ivina (u3) je namerno uklonjena posle prelaska
    await db.settings.set('mig', { done: true, doneAt: Date.now(), started: Date.now() - 60000, via, copy: { n: 4 } });
    return { a: a.id, b: b.id, c: c.id, d: d.id, e: e.id };
  }, via);
  const heal = () => p.evaluate(async () => (await import('./src/migrate.js')).healAfterMove());
  const state = (ids) => p.evaluate(async (ids) => {
    const db = await import('./src/db.js');
    const y = async (id) => { const s = await db.songs.get(id); return s ? (s.yt && s.yt.listen) || '' : null; };
    return { a: await y(ids.a), b: await y(ids.b), c: await y(ids.c), d: await y(ids.d), e: await y(ids.e), ph: (await db.settings.get('studentPhotos', [])).map((x) => x.id + ':' + x.u.slice(-4)).sort(), mig: await db.settings.get('mig', null) };
  }, ids);

  // 1) uređaj koji je vodio prelazak (prijava): kopija + prethodne verzije
  let ids = await setup('prijava');
  let r = await heal();
  let s = await state(ids);
  eq({ yt: r.yt, ph: r.ph }, { yt: 2, ph: 1 }, 'vraćeno (prijava)');
  expect(s.a.endsWith('aaaaaaaaaaa') && s.b.endsWith('bbbbbbbbbbb'), 'pregaženi linkovi nisu vraćeni', s);
  eq(s.c, null, 'obrisana pesma se vratila');
  expect(s.d.endsWith('eeeeeeeeeee'), 'postojeći (noviji) link zamenjen starim', s);
  eq(s.ph, ['u1:AAA1', 'u2:NOVA'], 'slike učenika (namerno uklonjena se ne vraća)');
  eq(s.e, '', 'namerno uklonjen link se vratio');
  expect(s.mig.healed, 'nije zapamćeno da je popravka urađena');
  // v2.5.72: slanje / pun pregled nije uspeo (ovde nema sinhronizacije) → ne beleži se kao urađeno, pokušava ponovo (najviše 8 puta)
  expect(!s.mig.healed3 && s.mig.healTries === 1, 'neuspela provera zabeležena kao urađena', s.mig);
  r = await heal(); expect(r && r.ok === false && r.yt === undefined, 'drugi pokušaj ne ponavlja vraćanje, samo slanje', r);
  for (let i = 0; i < 7; i++) await heal();
  eq(await heal(), null, 'posle 8 pokušaja i dalje pokušava');

  // 2) uređaj koji je prešao sam (auto): stara kopija se NE koristi — samo „Prethodna verzija“ (dokaz da je pregaženo)
  ids = await setup('auto');
  r = await heal();
  s = await state(ids);
  eq({ yt: r.yt, ph: r.ph }, { yt: 1, ph: 0 }, 'vraćeno (auto)');
  expect(s.a === '' && s.b.endsWith('bbbbbbbbbbb'), 'auto uređaj koristio staru kopiju', s);
  eq(s.ph, ['u2:NOVA'], 'auto uređaj vratio slike iz stare kopije');
  // 3) v2.5.72: „Vrati sve“ sa jednom oštećenom pesmom u kopiji — lokalna (ispravna) verzija ostaje, i javlja se koliko ih je
  const rs = await p.evaluate(async () => {
    const db = await import('./src/db.js'); const D = await import('./src/drive.js');
    for (const x of await db.songs.all()) await db.songs.remove(x.id);
    const mk = (title) => db.songs.save({ title, artist: 'A', sections: [{ name: 'S', lines: [{ text: 'tekst ' + title, chords: [{ chord: 'G', position: 0 }] }] }] });
    const a = await mk('Zdrava'), b = await mk('Oštećena u kopiji'), c = await mk('Nije u kopiji');
    const parsed = D.parseBackupData({ app: 'marli', type: 'full', version: 2, songs: [{ ...a }, { id: b.id, title: 'Oštećena u kopiji', sections: 'pokvareno' }], settings: {} });
    await D.applyRestore(parsed, 'replace', { revive: true });
    return { bad: parsed.bad, ids: (await db.songs.all()).map((x) => x.title).sort(), b: b.id };
  });
  eq(rs.bad, [rs.b], 'oštećena pesma nije prijavljena');
  eq(rs.ids, ['Oštećena u kopiji', 'Zdrava'], 'vraćanje sa oštećenom pesmom');
  await p.waitForTimeout(1500);
  expect(await p.evaluate(() => /nije moglo da se pročita/.test(document.body.innerText)), 'nema poruke o nepročitanim pesmama');
  expect(!p.errs.length, 'greške', p.errs);
  await p.close();
}
