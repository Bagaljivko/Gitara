// syncLocal.js (uređaj za sinhronizaciju nad IndexedDB), syncRunner.js (radnik: redosled poslova, pauza, ključ,
// ensure, prelazak) i songSync.js (spajanje pesama iz kopije, čišćenje duplikata). Pravi db.js nad IndexedDB-om u
// memoriji (tests/helpers/fakeIdb.mjs); Drive je memDrive (tests/helpers/standins/syncDrive.js).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { useStandins } from './helpers/standins.mjs';
import { installFakeIdb, fakeIdbReset, peek } from './helpers/fakeIdb.mjs';

installFakeIdb();
useStandins(['syncDrive.js']);
const SD = await import('./helpers/standins/syncDrive.js');
const db = await import('../src/db.js');
const L = await import('../src/syncLocal.js');
const { createRunner } = await import('../src/syncRunner.js');
const { mergeSongs, cleanupDuplicates } = await import('../src/songSync.js');
const { hlcStr } = await import('../src/syncEngine.js');

const meta = () => peek('gitara', 'sync');
const state = () => peek('gitara', 'syncState');
const song = (id, extra = {}) => ({ id, title: 'Pesma ' + id, artist: 'B', sections: [{ name: 'S', lines: [{ text: 'tekst ' + id, chords: [] }] }], createdAt: 1000, updatedAt: 1000, ...extra });
const img = 'data:image/jpeg;base64,' + 'A'.repeat(2000);

beforeEach(() => { fakeIdbReset(); SD.reset(); });

// ---------------- syncLocal ----------------
test('syncLocal: pesma ide bez slika i zvuka; indeks i oznaka brisanja prate upis/brisanje', async () => {
  const loc = L.createLocal();
  await loc.write('song:a', { title: 'A', photo: img, sections: [] }, { hlc: 'h1', dirty: false });
  const back = await loc.read('song:a');
  assert.equal(back.title, 'A'); assert.ok(!('photo' in back), 'slika se ne šalje');
  assert.equal((await db.songs.get('a')).photo, img, 'na uređaju slika ostaje');
  assert.equal(peek('gitara', 'lib').get('a').title, 'A');
  await loc.write('song:a', null, { hlc: 'h2', deleted: true });
  assert.equal(await db.songs.get('a'), undefined);
  assert.ok(peek('gitara', 'deleted').has('a'), 'oznaka brisanja — stara kopija je ne vraća');
  assert.deepEqual({ hlc: meta().get('song:a').hlc, deleted: meta().get('song:a').deleted }, { hlc: 'h2', deleted: true });
});

test('syncLocal: stavka liste (set lista) menja samo sebe; brisanje uklanja samo nju', async () => {
  await db.settings.set('setlists', [{ id: 'x', name: 'X' }, { id: 'y', name: 'Y' }]);
  const loc = L.createLocal();
  await loc.write('set:y', { name: 'Y2' }, { hlc: 'h' });
  await loc.write('set:z', { name: 'Z' }, { hlc: 'h' });
  assert.deepEqual((await db.settings.get('setlists')).map((s) => s.id + s.name), ['xX', 'yY2', 'zZ']);
  assert.deepEqual(await loc.read('set:x'), { id: 'x', name: 'X' });
  await loc.write('set:x', null, { hlc: 'h', deleted: true });
  assert.deepEqual((await db.settings.get('setlists')).map((s) => s.id), ['y', 'z']);
});

test('syncLocal: ključ sa naloga uz isključeno „Prenesi ključ“ čeka sa strane; nepoznata vrsta stavke se čuva netaknuta', async () => {
  await db.setKeySync(false);
  const loc = L.createLocal();
  await loc.write('secret', 'AIza-tudji-kljuc-000000', { hlc: 'h' });
  assert.equal(await db.settings.get('geminiKey'), undefined);
  assert.equal(state().get('held:secret'), 'AIza-tudji-kljuc-000000');
  await loc.write('novo:1', { a: 1 }, { hlc: 'h' });
  assert.deepEqual(await loc.read('novo:1'), { a: 1 }, 'stavka novije verzije aplikacije');
});

test('syncLocal.seed: verzija za sve što je nema (pesme bez primera, liste, celine, ključ, podešavanja); postojeće ne dira', async () => {
  await db.songs.put(song('a')); await db.songs.put(song('demo', { demo: true }));
  await db.settings.set('setlists', [{ id: 'l1', updatedAt: 5 }]);
  await db.settings.set('practice', { games: {} }); await db.settings.set('geminiKey', 'AIza-kljuc-0000000000'); await db.settings.set('lang', 'en');
  await db.settings.set('driveToken', 'tajno'); // samo ovaj uređaj
  for (const k of meta().keys()) await L.createLocal().setMeta(k, null);
  await L.createLocal().setMeta('song:a', { hlc: 'POSTOJI', dirty: false });
  await L.seed('N1');
  const m = meta();
  assert.deepEqual([...m.keys()].sort(), ['pref:lang', 'practice', 'secret', 'set:l1', 'song:a'].sort());
  assert.equal(m.get('song:a').hlc, 'POSTOJI', 'postojeća verzija ostaje');
  for (const k of ['pref:lang', 'practice', 'secret', 'set:l1']) assert.ok(m.get(k).dirty && m.get(k).hlc.includes('N1~s'), k);
});

test('syncLocal.rebaseForNewSpace: ista verzija, sve „čeka slanje“, oznake brisanja ostaju; stanje Drive-a od nule, ostalo ostaje', async () => {
  const loc = L.createLocal();
  await loc.setMeta('song:a', { hlc: 'h1', base: 'h0', dirty: false });
  await loc.setMeta('song:b', { hlc: 'h2', dirty: false, deleted: true });
  for (const [k, v] of [['pageToken', '9'], ['snapAt', 1], ['snapFiles', ['f']], ['held:secret', 'k'], ['x:novo', { a: 1 }], ['devName', 'Telefon']]) await loc.setState(k, v);
  await L.rebaseForNewSpace();
  const m = meta();
  assert.deepEqual(m.get('song:a'), { key: 'song:a', hlc: 'h1', base: '', dirty: true, deleted: false });
  assert.deepEqual(m.get('song:b'), { key: 'song:b', hlc: 'h2', base: '', dirty: true, deleted: true });
  assert.deepEqual([...state().keys()].sort(), ['devName', 'held:secret', 'x:novo']);
});

test('syncLocal.resetForAccount (drugi nalog, „Spoji“): oznake brisanja se ne nose; stanje od nule osim stavki novije verzije', async () => {
  const loc = L.createLocal();
  await loc.setMeta('song:a', { hlc: 'h1', dirty: false }); await loc.setMeta('song:b', { hlc: 'h2', deleted: true });
  await loc.setState('pageToken', '3'); await loc.setState('x:novo', 1);
  await L.resetForAccount();
  assert.deepEqual([...meta().keys()], ['song:a']); assert.equal(meta().get('song:a').dirty, true);
  assert.deepEqual([...state().keys()], ['x:novo']);
});

// ---------------- syncRunner ----------------
function runner() {
  const out = [], waiters = [];
  let tokenN = 0, tokenOk = true;
  const post = (m) => {
    out.push(m);
    if (m.t === 'needToken') setImmediate(() => r({ t: 'token', id: m.id, value: tokenOk ? { token: 'T' + ++tokenN, exp: Date.now() + 3600e3 } : null }));
    if (m.t === 'ask') setImmediate(() => r({ t: 'answer', id: m.id, value: true }));
    for (const w of [...waiters]) if (w.f(m)) { waiters.splice(waiters.indexOf(w), 1); w.res(m); }
  };
  const r = createRunner(post);
  const wait = (f) => new Promise((res) => { const hit = out.find(f); if (hit) res(hit); else waiters.push({ f, res }); });
  return { r, out, wait, tokens: () => tokenN, failTokens: () => { tokenOk = false; } };
}

test('syncRunner: init → seed → sync šalje sve na Drive; ključ se traži samo kad treba', async () => {
  await db.songs.put(song('a')); await db.songs.put(song('b'));
  const R = runner();
  await R.r({ t: 'init', node: 'N1' }); await R.wait((m) => m.t === 'ready');
  await R.r({ t: 'seed', id: 1 }); await R.wait((m) => m.t === 'seeded');
  await R.r({ t: 'sync' });
  const d = await R.wait((m) => m.t === 'done');
  assert.equal(d.ok, true); assert.ok(d.sent >= 2);
  assert.equal(R.tokens(), 1, 'jedan ključ za ceo krug');
  assert.ok(SD.state.drive.fileOf('song:a').length + [...SD.state.drive.files.values()].filter((f) => f.props.k === 'snapshot').length >= 1);
  assert.equal(await db.syncMeta.pending(), 0);
});

test('syncRunner: drugi „sync“ dok krug traje = još jedan krug posle (nikad dva odjednom); pauza čeka tekući krug', async () => {
  await db.songs.put(song('a'));
  const R = runner();
  await R.r({ t: 'init', node: 'N1' }); await R.r({ t: 'seed', id: 1 }); await R.wait((m) => m.t === 'seeded');
  let inFlight = 0, maxIn = 0; const put = SD.state.drive.remote.put;
  SD.state.drive.remote.put = async (...a) => { inFlight++; maxIn = Math.max(maxIn, inFlight); await new Promise((x) => setTimeout(x, 20)); try { return await put(...a); } finally { inFlight--; } };
  R.r({ t: 'sync' }); R.r({ t: 'sync' }); R.r({ t: 'sync' });
  await R.r({ t: 'pause', id: 7 });
  const order = R.out.filter((m) => m.t === 'done' || m.t === 'paused').map((m) => m.t);
  assert.equal(order.at(-1), 'paused', 'pauza se javlja tek posle tekućeg kruga');
  assert.ok(order.filter((x) => x === 'done').length <= 2, 'najviše jedan dodatni krug');
  assert.equal(maxIn, 1, 'nikad dva slanja odjednom');
  await R.r({ t: 'sync' });
  assert.deepEqual(R.out.at(-1), { t: 'done', ok: false, code: 'PAUSED' });
});

test('syncRunner: bez ključa (prijava istekla) → krug javlja grešku, ništa se ne gubi', async () => {
  await db.songs.put(song('a'));
  const R = runner(); R.failTokens();
  await R.r({ t: 'init', node: 'N1' }); await R.r({ t: 'seed', id: 1 }); await R.wait((m) => m.t === 'seeded');
  await R.r({ t: 'sync' });
  const d = await R.wait((m) => m.t === 'done');
  assert.equal(d.ok, false); assert.equal(d.code, 'AUTH');
  assert.ok((await db.syncMeta.pending()) >= 1, 'i dalje čeka slanje');
});

test('syncRunner ensure: stavka koje nema na Drive-u ponovo čeka slanje; sledeći krug je šalje', async () => {
  for (const id of ['a', 'b', 'c']) await db.songs.put(song(id));
  const R = runner();
  await R.r({ t: 'init', node: 'N1' }); await R.r({ t: 'seed', id: 1 }); await R.wait((m) => m.t === 'seeded');
  await R.r({ t: 'sync' }); await R.wait((m) => m.t === 'done');
  // stavka sa verzijom koja nikad nije stigla na Drive (npr. greška starije verzije aplikacije: „poslato“, a nije)
  await L.createLocal().write('song:z', song('z'), { hlc: hlcStr(Date.now() + 60000, 0, 'N1'), dirty: false, deleted: false });
  await R.r({ t: 'ensure', id: 2 });
  const e = await R.wait((m) => m.t === 'ensured');
  assert.deepEqual(e.value.missing, ['song:z']);
  assert.equal(await db.syncMeta.pending(), 1);
  R.out.length = 0; await R.r({ t: 'sync' }); await R.wait((m) => m.t === 'done');
  await R.r({ t: 'verify', id: 3 });
  assert.deepEqual((await R.wait((m) => m.t === 'verified')).value.missing, []);
});

test('syncRunner rebase (prelazak): sve ponovo čeka slanje i traži se nov ključ', async () => {
  await db.songs.put(song('a'));
  const R = runner();
  await R.r({ t: 'init', node: 'N1', token: 'STARI', exp: Date.now() + 3600e3 }); await R.r({ t: 'seed', id: 1 }); await R.wait((m) => m.t === 'seeded');
  await R.r({ t: 'sync' }); await R.wait((m) => m.t === 'done');
  assert.equal(R.tokens(), 0, 'važeći ključ iz init-a');
  await R.r({ t: 'rebase', id: 4 }); await R.wait((m) => m.t === 'rebased');
  assert.ok((await db.syncMeta.pending()) >= 1);
  R.out.length = 0; await R.r({ t: 'syncOnce', id: 5, move: true });
  assert.equal((await R.wait((m) => m.t === 'once')).value.ok, true);
  assert.equal(R.tokens(), 1, 'stari ključ se ne koristi za novu vezu');
});

// ---------------- songSync ----------------
test('mergeSongs: novija verzija pobeđuje, polja samo sa uređaja ostaju; ista sadržina pod drugim id-jem se ne dodaje', async () => {
  await db.songs.put(song('a', { updatedAt: 2000, myNote: 'moja beleška' }));
  await db.songs.put(song('b', { updatedAt: 3000, title: 'Lokalno novije' }));
  const r = await mergeSongs([song('a', { updatedAt: 5000, title: 'Iz kopije' }), song('b', { updatedAt: 2500, title: 'Starije' }), { ...song('a'), id: 'kopija-a', title: 'Pesma a' }, song('n')]);
  assert.deepEqual(r, { added: 1, updated: 1, skipped: 2 });
  const a = await db.songs.get('a'); assert.equal(a.title, 'Iz kopije'); assert.equal(a.myNote, 'moja beleška');
  assert.equal((await db.songs.get('b')).title, 'Lokalno novije');
  assert.equal(await db.songs.get('kopija-a'), undefined); assert.ok(await db.songs.get('n'));
});

test('mergeSongs: obrisana pesma se ne vraća (osim ako je menjana posle brisanja, ili uz „vrati i obrisane“)', async () => {
  const T = Date.now() - 864e5; // juče (oznake brisanja starije od 180 dana se same brišu)
  await db.songs.put(song('d', { updatedAt: T })); await db.songs.remove('d', T + 4000);
  assert.equal((await mergeSongs([song('d', { updatedAt: T + 3000 })])).added, 0);
  assert.equal((await mergeSongs([song('d', { updatedAt: T + 3000 })], { revive: true })).added, 1);
  await db.songs.put(song('e', { updatedAt: T })); await db.songs.remove('e', T + 4000);
  assert.equal((await mergeSongs([song('e', { updatedAt: T + 6000 })])).added, 1, 'menjana posle brisanja → vraća se');
  await db.songs.put(song('f', { updatedAt: T }));
  await mergeSongs([], { deleted: { f: T + 2000 } });
  assert.equal(await db.songs.get('f'), undefined, 'oznaka brisanja iz kopije briše nemenjanu pesmu');
});

test('cleanupDuplicates: od tačnih kopija ostaje ona sa napretkom; napredak, liste i folderi prelaze na nju; samo jednom', async () => {
  await db.songs.put(song('s1', { createdAt: 1, folders: ['f1'] }));
  await db.songs.put(song('s2', { id: 's2', createdAt: 2, title: 'Pesma s1', sections: song('s1').sections, folders: ['f2'] }));
  await db.songs.put(song('s3', { title: 'Pesma s1', sections: song('s1').sections, capo: 2 })); // kapodaster → nije tačna kopija
  await db.settings.set('practice', { songs: { s2: { chords: { plays: 4 } }, s1: { rhythm: { plays: 1 } } } });
  await db.settings.set('setlists', [{ id: 'L', songIds: ['s1', 's2'] }]);
  assert.equal(await cleanupDuplicates({ settings: db.settings }), 1);
  assert.equal(await db.songs.get('s1'), undefined, 'ostaje ona sa više vežbanja (s2)');
  const keep = await db.songs.get('s2'); assert.deepEqual(keep.folders.sort(), ['f1', 'f2']);
  assert.ok(await db.songs.get('s3'));
  assert.deepEqual(Object.keys((await db.settings.get('practice')).songs.s2).sort(), ['chords', 'rhythm']);
  assert.deepEqual((await db.settings.get('setlists'))[0].songIds, ['s2']);
  await db.songs.put(song('s9', { title: 'Pesma s1', sections: song('s1').sections })); // nova tačna kopija posle čišćenja
  assert.equal(await cleanupDuplicates({ settings: db.settings }), 0, 'jednokratno: drugi put ništa (ni nove kopije)');
  assert.ok(await db.songs.get('s9'));
});
