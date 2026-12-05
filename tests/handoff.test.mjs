// v2.5.90: prelazak na novu adresu (src/handoff.js) — pakovanje cele baze, tačna kopija na praznoj adresi,
// dodavanje samo onoga što nedostaje (ponovni prenos), provera posle upisa i vraćanje kad provera ne prođe.
// Namerno izgubljena pesma / učenik / stavka sinhronizacije mora da zaustavi prelazak.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeIdb, fakeIdbReset } from './helpers/fakeIdb.mjs';

installFakeIdb();
const mem = new Map();
globalThis.localStorage = { get length() { return mem.size; }, key: (i) => [...mem.keys()][i] ?? null, getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), clear: () => mem.clear() };
globalThis.location ??= { origin: 'https://bagaljivko.github.io' };
const D = await import('../src/db.js');
const H = await import('../src/handoff.js');
const db = await D.open();

const opts = { ver: () => '0000000000000099:0000:n-new~ui', skip: new Set(['syncCfg', 'drive', 'mig']), skipLocal: new Set(['gitara-node', 'gitara-hlc', 'marli-dev']), lists: D.LIST_KEYS,
  syncKey: (k) => (D.WHOLE_KEYS.includes(k) ? k : D.PREF_KEYS.includes(k) ? 'pref:' + k : k === 'geminiKey' ? 'secret' : null) };
const song = (id, extra = {}) => ({ id, title: 'Pesma ' + id, artist: 'B', sections: [{ name: 'S', lines: [{ text: 't', chords: [] }] }], createdAt: 1, updatedAt: 2, ...extra });
async function fill() {
  for (const s of [song('a'), song('b'), song('demo1', { demo: true })]) await D.songs.put(s);
  await D.settings.set('students', [{ id: 'u1', name: 'Ana' }, { id: 'u2', name: 'Bora' }]);
  await D.settings.set('setlists', [{ id: '1', name: 'Nastup', songs: ['a'] }]);
  await D.settings.set('folders', [{ id: 'f', name: 'Folder' }]);
  await D.settings.set('syncCfg', { on: true, id: 'acct', email: 'x@y' });
  await D.settings.set('migCopy', { at: 1, n: 2, gz: new Uint8Array([31, 139, 8, 0, 1, 2, 3]) });
  await D.syncMeta.setState('node', 'n-old');
  await D.versions.save('song:a', { title: 'stara' }, 'test');
  await D.songs.remove('b');
  localStorage.setItem('marli-autobk', '{"at":5}'); localStorage.setItem(H.MOVED, 'x');
}
beforeEach(() => { fakeIdbReset(); mem.clear(); });

test('pakovanje: sve prodavnice + localStorage (bez oznaka prelaska); brojevi po vrsti', async () => {
  await fill();
  const p = await H.pack(db, '2.5.90');
  assert.ok(H.isRaw(p));
  assert.deepEqual(H.STORES.filter((n) => p.stores[n]), H.STORES);
  assert.equal(p.ls['marli-autobk'], '{"at":5}'); assert.ok(!(H.MOVED in p.ls), 'oznaka prelaska se ne prenosi');
  const c = H.counts(p);
  assert.equal(c.songs, 1, 'primer pesme se ne broji, obrisana pesma nije tu');
  assert.equal(c.lists, 2); assert.equal(c.students, 2);
  assert.ok(!H.isEmpty(p)); assert.ok(H.syncOn(p));
});

test('prazna adresa: primeri i podrazumevana podešavanja se ne računaju', async () => {
  await D.songs.put(song('demo1', { demo: true })); await D.settings.set('lang', 'sr'); localStorage.setItem('marli-intro', '1');
  assert.ok(H.isEmpty(await H.pack(db)));
  await D.settings.set('drive', { connected: true });
  assert.ok(!H.isEmpty(await H.pack(db)), 'povezan nalog = nije prazno');
});

test('tačna kopija: ista baza (i binarni delovi, sinhronizacija, prethodne verzije), provera prolazi', async () => {
  await fill();
  const p = await H.pack(db);
  fakeIdbReset(); mem.clear(); localStorage.setItem('marli-intro', 'novo');
  await H.writeClone(db, p);
  const got = await H.pack(db);
  assert.deepEqual(H.missing(p, got), []);
  assert.deepEqual(H.counts(got), { ...H.counts(p), all: H.counts(p).all + 1 }, 'ništa manje; zapis koji je ovde već bio ostaje');
  assert.equal(await D.syncMeta.state('node'), 'n-old', 'isti uređaj za sinhronizaciju');
  assert.ok((await D.settings.get('migCopy')).gz instanceof Uint8Array);
  assert.equal(localStorage.getItem('marli-autobk'), '{"at":5}');
  assert.ok((await D.songs.deleted()).b, 'oznaka brisanja je preneta');
});

test('namerno izgubljena pesma, učenik ili stavka sinhronizacije → provera ne prolazi', async () => {
  await fill();
  const p = await H.pack(db);
  for (const plant of [
    (g) => { g.stores.songs = g.stores.songs.filter(([k]) => k !== 'a'); },
    (g) => { const e = g.stores.settings.find(([k]) => k === 'students'); e[1] = e[1].slice(0, 1); },
    (g) => { g.stores.sync.pop(); },
    (g) => { g.stores.versions = []; },
  ]) {
    const got = structuredClone(p); plant(got);
    assert.ok(H.missing(p, got).length > 0, 'gubitak mora da se vidi: ' + plant);
  }
  // i u brojevima za ekran
  const got = structuredClone(p); got.stores.songs = got.stores.songs.filter(([k]) => k !== 'a');
  assert.notEqual(H.counts(got).songs, H.counts(p).songs);
});

test('neuspela provera: kopija se briše, localStorage se vraća', async () => {
  await fill();
  const p = await H.pack(db);
  fakeIdbReset(); mem.clear(); localStorage.setItem('marli-intro', 'pre');
  const before = await H.pack(db);
  const prev = await H.writeClone(db, { ...p, ls: { ...p.ls, 'marli-intro': 'posle' } });
  assert.equal(localStorage.getItem('marli-intro'), 'posle');
  await H.undo(db, before, prev.ls);
  assert.equal(localStorage.getItem('marli-intro'), 'pre');
  assert.equal(localStorage.getItem('marli-autobk'), null);
  assert.equal(await D.songs.count(), 0);
  assert.ok(H.isEmpty(await H.pack(db)));
});

test('ovde već ima podataka: dodaje se samo ono što nedostaje, ništa se ne zamenjuje; učenici se spajaju po id', async () => {
  await fill();
  const p = await H.pack(db);
  fakeIdbReset(); mem.clear();
  await D.songs.put(song('a', { title: 'Izmenjeno ovde' })); await D.songs.put(song('b', { title: 'Vraćena ovde' })); await D.songs.put(song('c'));
  await D.settings.set('students', [{ id: 'u2', name: 'Bora (ovde)' }, { id: 'u3', name: 'Ceca' }]);
  await D.syncMeta.setState('node', 'n-new');
  localStorage.setItem('marli-autobk', '{"at":9}');
  const info = await H.writeAdd(db, p, opts);
  for (const m of info.merged) await D.settings.set(m.key, m.value);
  assert.equal((await D.songs.get('a')).title, 'Izmenjeno ovde', 'postojeća pesma se ne zamenjuje');
  assert.equal((await D.songs.get('b')).title, 'Vraćena ovde', 'oznaka brisanja ne skriva pesmu koja ovde postoji');
  assert.ok(await D.songs.get('c'));
  assert.deepEqual((await D.settings.get('students')).map((x) => x.id + ':' + x.name), ['u2:Bora (ovde)', 'u3:Ceca', 'u1:Ana']);
  assert.deepEqual((await D.settings.get('setlists')).map((x) => x.id), ['1'], 'nedostajuća lista je dodata');
  assert.equal(await D.syncMeta.state('node'), 'n-new', 'uređaj ove adrese ostaje');
  assert.equal(localStorage.getItem('marli-autobk'), '{"at":9}');
  assert.deepEqual(H.missingAdded(info, await H.pack(db)), []);
  // ponovo: ništa novo, ništa duplo
  const again = await H.writeAdd(db, p, opts);
  assert.equal(Object.values(again.added).flat().length, 0); assert.equal(again.merged.length, 0);
});

test('dodavanje: neuspela provera uklanja samo dodato', async () => {
  await fill();
  const p = await H.pack(db);
  fakeIdbReset(); mem.clear();
  await D.songs.put(song('x'));
  const before = await H.pack(db);
  const info = await H.writeAdd(db, p, opts);
  for (const m of info.merged) await D.settings.set(m.key, m.value);
  assert.ok(await D.songs.get('a'));
  await H.undo(db, before, info.ls);
  assert.deepEqual(H.missing(before, await H.pack(db)), [], 'baza tačno kao pre (i stavke sinhronizacije)');
  assert.equal(await D.songs.get('a'), undefined);
  assert.ok(await D.songs.get('x'), 'ono što je ovde bilo ostaje');
  assert.equal(localStorage.getItem('marli-autobk'), null);
});

test('fajl: binarni delovi (Uint8Array, ArrayBuffer, Blob) prolaze JSON', async () => {
  const v = { a: new Uint8Array([0, 255, 7]), b: new Uint8Array(70000).fill(9).buffer, c: new Blob(['zvuk'], { type: 'audio/webm' }), d: [1, 'x', null, { e: true }] };
  const back = H.decode(JSON.parse(JSON.stringify(await H.encode(v))));
  assert.deepEqual([...back.a], [0, 255, 7]);
  assert.ok(back.b instanceof ArrayBuffer); assert.equal(back.b.byteLength, 70000);
  assert.equal(back.c.type, 'audio/webm'); assert.equal(await back.c.text(), 'zvuk');
  assert.deepEqual(back.d, [1, 'x', null, { e: true }]);
  await fill();
  const p = await H.pack(db);
  const p2 = H.decode(JSON.parse(JSON.stringify(await H.encode(p))));
  assert.deepEqual(H.missing(p, p2), [], 'ceo paket kroz fajl bez gubitka');
});

test('prosleđivanje: svaki deljeni link stiže na isto mesto na novoj adresi', () => {
  const O = 'https://bagaljivko.github.io/Gitara';
  for (const [from, to] of [
    ['/', '/'], ['', '/'], ['/#pesma=abc', '/#pesma=abc'], ['/#g=x.y', '/#g=x.y'], ['/#d/1AbC', '/#d/1AbC'], ['/#c/9', '/#c/9'],
    ['/?d=1AbC', '/?d=1AbC'], ['/index.html#/cas/xyz?k=1', '/index.html#/cas/xyz?k=1'], ['/docs/novosti/#v2.5.90', '/docs/novosti/#v2.5.90'],
    ['/privacy.html', '/privacy.html'], ['/predaja.html', '/predaja.html'],
  ]) assert.equal(H.forwardUrl(O + from), H.NEW + to, from);
  assert.equal(H.forwardUrl('https://bagaljivko.github.io/gitara/#d/1'), H.NEW + '/#d/1', 'velika/mala slova u imenu');
});

// ---- v2.5.90 provera sinhronizacije i sigurnosti podataka (marli-sinhronizacija) ----
const { createEngine } = await import('../src/syncEngine.js');
const { memDrive, memDevice } = await import('./helpers/syncFakes.mjs');

test('kopija dobija svoj uređaj za sinhronizaciju: isti podaci, ali ne piše u fajlove stare adrese', async () => {
  await fill();
  localStorage.setItem('gitara-node', 'n-old'); localStorage.setItem('gitara-hlc', '0000000000000009:0001');
  for (const [k, v] of Object.entries({ snapFile: 'F1', snapFiles: ['F1', 'F2'], snapAt: 'h', sinceSnap: 3, pageToken: '7' })) await D.syncMeta.setState(k, v);
  const t0 = db.transaction('sync', 'readwrite'); const rows = await new Promise((r) => { const q = t0.objectStore('sync').getAll(); q.onsuccess = () => r(q.result); });
  for (const m of rows) t0.objectStore('sync').put({ ...m, own: 'f-' + m.key, mine: true, fileId: 'f-' + m.key });
  await new Promise((r) => (t0.oncomplete = r));
  const p = H.fresh(await H.pack(db));
  fakeIdbReset(); mem.clear();
  await H.writeClone(db, p);
  const got = await H.pack(db);
  assert.deepEqual(H.missing(p, got), []);
  const node = localStorage.getItem('gitara-node');
  assert.ok(node && node !== 'n-old', 'nov uređaj');
  assert.equal(localStorage.getItem('gitara-hlc'), '0000000000000009:0001', 'sat ostaje');
  for (const [, m] of got.stores.sync) { assert.ok(!m.own && !m.mine, 'nijedan fajl stare adrese nije „moj“'); assert.ok(m.hlc); assert.equal(m.fileId, 'f-' + m.key); }
  for (const k of ['snapFile', 'snapFiles', 'snapAt', 'sinceSnap']) assert.equal(await D.syncMeta.state(k), undefined, k);
  assert.equal(await D.syncMeta.state('pageToken'), '7');
});

test('stara i nova adresa obe rade (prelazak prekinut): bez gubitka na Drive-u', async () => {
  let t = 1_000_000; const now = () => t;
  const dev = (name, drive, base) => {
    const d = memDevice(name, now);
    if (base) { // kopija kao na novoj adresi: isti podaci, redovi sinhronizacije bez „moj fajl“, bez svog snapshot-a
      for (const [k, v] of base.data) d.data.set(k, structuredClone(v));
      for (const [k, v] of base.meta) d.meta.set(k, H.freshRow(v));
      for (const [k, v] of base.state) if (!H.OWN_STATE.includes(k)) d.state.set(k, structuredClone(v));
    }
    d.engine = createEngine(d.local, drive.remote, { node: name, now });
    d.sync = async () => { t += 1000; return d.engine.sync(); };
    return d;
  };
  const song = (i, x = {}) => ({ id: 's' + i, title: 'P' + i, ...x });
  { // izmena na novoj adresi stiže svuda
    const drive = memDrive(), X = dev('X', drive), C = dev('C', drive);
    for (let i = 0; i < 3; i++) X.edit('song:s' + i, song(i));
    await X.sync(); await C.sync();
    const X2 = dev('Xn', drive, X);
    t += 5000; X2.edit('song:s1', song(1, { title: 'nova adresa' }));
    await X2.sync(); await X.sync(); await X.sync(); await C.sync();
    assert.ok(drive.fileOf('song:s1').length >= 1, 'pesma ostaje na Drive-u');
    assert.equal(C.data.get('song:s1').title, 'nova adresa');
    const N = dev('N', drive); await N.sync();
    assert.equal(N.data.get('song:s1')?.title, 'nova adresa', 'nov uređaj dobija izmenu');
  }
  { // mnogo pesama odjednom (snapshot) na novoj adresi
    const drive = memDrive(), X = dev('X', drive);
    for (let i = 0; i < 25; i++) X.edit('song:s' + i, song(i));
    await X.sync();
    const X2 = dev('Xn', drive, X);
    for (let i = 100; i < 170; i++) X2.edit('song:s' + i, song(i));
    await X2.sync(); await X.sync(); await X.sync();
    assert.equal(X.data.size, 95, 'stara adresa dobija sve');
    for (let i = 200; i < 270; i++) X.edit('song:s' + i, song(i));
    await X.sync();
    const N = dev('N', drive); await N.sync();
    assert.equal([...N.data.keys()].filter((k) => /song:s1\d\d$/.test(k)).length, 70, 'nov uređaj dobija svih 70');
  }
});

test('prazna adresa = bez pesama i bez ičega za sinhronizaciju (vežbe, snimci, ključ nisu „prazno“)', async () => {
  for (const [k, v] of [['practice', { v: 1, games: { pauk: { best: 95 } } }], ['freeplayRecs', [{ id: 'r1' }]], ['myEx', [{ id: 'e1' }]], ['geminiKey', 'k'.repeat(39)]]) {
    fakeIdbReset(); mem.clear();
    await D.settings.set(k, v);
    assert.ok(!H.isEmpty(await H.pack(db)), k);
  }
  fakeIdbReset(); mem.clear(); await D.settings.set('lang', 'sr');
  assert.ok(H.isEmpty(await H.pack(db)), 'samo jezik = prazno');
});

test('neuspela kopija vraća baš ono što je bilo (ne briše sve)', async () => {
  await D.settings.set('lang', 'en'); await D.songs.put(song('demo1', { demo: true }));
  const cur = await H.pack(db);
  await fill();
  const p = await H.pack(db);
  fakeIdbReset(); mem.clear();
  await D.settings.set('lang', 'en'); await D.songs.put(song('demo1', { demo: true }));
  const before = await H.pack(db);
  const prev = await H.writeClone(db, p);
  await H.undo(db, before, prev.ls);
  assert.equal(await D.settings.get('lang'), 'en');
  assert.ok(await D.songs.get('demo1'));
  assert.equal(await D.songs.get('a'), undefined);
  assert.equal(localStorage.getItem('marli-autobk'), null);
  assert.deepEqual(H.missing(before, await H.pack(db)), [], 'tačno kao pre');
  assert.ok(cur);
});

test('ponovni prenos posle brisanja na novoj adresi: ništa obrisano se ne vraća; dodato ide u sinhronizaciju', async () => {
  await D.songs.put(song('a')); await D.songs.put(song('b'));
  await D.settings.set('setlists', [{ id: 'L1', name: 'Gig' }, { id: 'L2', name: 'Stari' }]);
  await D.settings.set('students', [{ id: 'u1', name: 'A' }, { id: 'u2', name: 'B' }]);
  const t0 = db.transaction('sync', 'readwrite'); const all = await new Promise((r) => { const q = t0.objectStore('sync').getAll(); q.onsuccess = () => r(q.result); });
  for (const m of all) t0.objectStore('sync').put({ ...m, dirty: false, own: 'f-' + m.key, mine: true });
  await new Promise((r) => (t0.oncomplete = r));
  await D.settings.set('syncCfg', { on: true, id: 'old' });
  localStorage.setItem('gitara-node', 'n-old');
  const oldPack = await H.pack(db);
  oldPack.stores.songs.push(['z', song('z')]); oldPack.stores.lib.push(['z', { id: 'z', title: 'Pesma z' }]); // nova pesma samo na staroj adresi
  // nova adresa (posle kopije): sopstveni uređaj; obrisani b, L2, u2
  await D.settings.set('syncCfg', { on: true, id: 'new' });
  localStorage.setItem('gitara-node', 'n-new');
  await D.songs.remove('b');
  await D.settings.set('setlists', [{ id: 'L1', name: 'Gig' }]);
  await D.settings.set('students', [{ id: 'u1', name: 'A' }]);
  const info = await H.writeAdd(db, oldPack, opts);
  for (const m of info.merged) await D.settings.set(m.key, m.value);
  const now = await H.pack(db);
  const row = (k) => (now.stores.sync.find((x) => x[0] === k) || [])[1];
  assert.ok(!now.stores.songs.find((x) => x[0] === 'b'), 'obrisana pesma se ne vraća');
  assert.deepEqual((await D.settings.get('setlists')).map((x) => x.id), ['L1'], 'obrisana lista se ne vraća');
  assert.deepEqual((await D.settings.get('students')).map((x) => x.id), ['u1'], 'obrisan učenik se ne vraća');
  assert.ok(await D.songs.get('z'), 'nova pesma je dodata');
  assert.ok(row('song:z').dirty && !row('song:z').own && /n-new/.test(row('song:z').hlc), 'dodata pesma čeka slanje sa ovog uređaja');
  assert.equal(localStorage.getItem('gitara-node'), 'n-new');
  assert.equal((await D.settings.get('syncCfg')).id, 'new');
  assert.deepEqual(H.missingAdded(info, now), []);
});

test('liste i folderi se broje iz pravih nizova', async () => {
  await D.settings.set('setlists', [{ id: '1' }, { id: '2' }]); await D.settings.set('folders', [{ id: 'f' }]); await D.settings.set('courses', [{ id: 'c' }]);
  assert.equal(H.counts(await H.pack(db)).lists, 4);
});

test('zaglavljen prelazak se javlja sam: samo ID uređaja, vrsta, verzija — bez imejla', async () => {
  const sent = [], f0 = globalThis.fetch;
  globalThis.fetch = async (u, o) => { sent.push({ u, body: JSON.parse(o.body) }); return {}; };
  try {
    localStorage.setItem('marli-fb-url-test', 'https://lazno/'); localStorage.setItem('marli-fb-email', 'neko@primer.rs');
    H.report('stara: nova adresa se ne javlja 95 s', '2.5.90');
    assert.equal(sent.length, 1); assert.equal(sent[0].u, 'https://lazno/');
    const b = sent[0].body;
    assert.equal(b.kind, 'event'); assert.equal(b.step, 'nova adresa'); assert.equal(b.ok, 'ne'); assert.equal(b.email, '');
    assert.match(b.note, /^zaglavljeno · stara: nova adresa se ne javlja 95 s · /); assert.match(b.uid, /^d/); assert.equal(b.version, '2.5.90');
    assert.ok(!JSON.stringify(b).includes('primer.rs'), 'imejl nikad ne ide');
  } finally { globalThis.fetch = f0; }
});
