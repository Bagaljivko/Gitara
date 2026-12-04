// backups.js (rezervne kopije): šta ide u kopiju, šta ostaje samo na uređaju, dnevna kopija (jednom dnevno, bez
// duplikata, raspored čuvanja 7 + 4 nedelje), vraćanje (oštećene vrednosti, ključ, link za čas) i kopija koja čeka.
// Drive, baza i prozori su zamene u memoriji (tests/helpers/standins/), ostalo je pravi kod.
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { useStandins } from './helpers/standins.mjs';

useStandins(['db.js', 'ui.js', 'drive.js', 'driveGate.js']);
const db = await import('./helpers/standins/db.js');
const drive = await import('./helpers/standins/drive.js');
const ui = await import('./helpers/standins/ui.js');
const gate = await import('./helpers/standins/driveGate.js');
const B = await import('../src/backups.js');

const KEY = 'AIzaSyA-test-key-not-real-000000000000';
const isoLocal = (ms = Date.now()) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const daysAgo = (n) => isoLocal(Date.now() - n * 864e5);

beforeEach(() => {
  db.reset(); drive.reset(); ui.reset(); localStorage.clear(); gate.state.cooling = false; gate.state.ran = {};
  db.store.set('drive', { connected: true });
  drive.state.songs = [{ id: 's1', title: 'Pesma' }];
});

test('buildFull: podešavanja i oznake uređaja — samo ono što pripada korisniku, ne prijava ni stanje ovog uređaja', async () => {
  db.store.set('setlists', [{ id: 'l1' }]); db.store.set('geminiKey', KEY);
  for (const k of ['driveToken', 'driveRT', 'syncCfg', 'mig', 'held:secret']) db.store.set(k, 'x');
  localStorage.setItem('marli-tour-done', '1'); localStorage.setItem('gitara-lang', 'en');
  for (const k of ['gitara-diag', 'gitara-node', 'marli-fb-email', 'marli-last-sync', 'marli-bk-pending', 'drugo-ime']) localStorage.setItem(k, 'x');
  const d = await B.buildFull();
  assert.equal(d.app, 'marli'); assert.equal(d.type, 'full');
  assert.deepEqual(Object.keys(d.settings).sort(), ['geminiKey', 'setlists'], 'stanje prijave (drive) i ovog uređaja ne idu');
  for (const k of ['driveToken', 'driveRT', 'syncCfg', 'mig', 'held:secret']) assert.ok(!(k in d.settings), k + ' ne sme u kopiju');
  assert.deepEqual(Object.keys(d.local), ['gitara-lang', 'marli-tour-done'], 'samo korisnikove oznake, stalnim redom');
  assert.deepEqual(d.songs, [{ id: 's1', title: 'Pesma' }]);
});

test('keepDaily: 7 najnovijih + po jedna iz 4 nedelje pre toga', () => {
  const dates = Array.from({ length: 60 }, (_, i) => isoLocal(Date.UTC(2026, 10, 30) - i * 864e5));
  const keep = B.keepDaily(dates);
  for (const d of dates.slice(0, 7)) assert.ok(keep.has(d), 'novija: ' + d);
  assert.equal(keep.size, 11);
  const older = [...keep].filter((d) => !dates.slice(0, 7).includes(d));
  assert.equal(new Set(older.map((d) => { const t = Date.parse(d + 'T12:00:00Z'); return Math.floor((t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5) / 6048e5); })).size, 4, 'iz 4 različite nedelje');
  assert.deepEqual([...B.keepDaily(['2026-01-01', '2026-01-01'])], ['2026-01-01'], 'isti dan dvaput = jedan');
});

test('dailyDate: prepoznaje i sažetu i staru dnevnu kopiju', () => {
  assert.equal(B.dailyDate(B.DAILY + '2026-12-04.json.gz'), '2026-12-04');
  assert.equal(B.dailyDate(B.DAILY + '2026-12-04.json'), '2026-12-04');
  assert.equal(B.dailyDate('MARLI – pesme.json'), '');
});

test('autoBackup: jednom dnevno; ista sadržina sledećeg dana se ne šalje ponovo', async () => {
  assert.equal(await B.autoBackup(), 'saved');
  assert.equal(drive.calls.filter((c) => c[0] === 'save').length, 1);
  assert.match([...drive.files.values()][0].name, new RegExp(isoLocal() + '\\.json(\\.gz)?$'));
  assert.equal(await B.autoBackup(), 'skip', 'isti dan → ništa');
  const info = B.autoInfo(); localStorage.setItem('marli-autobk', JSON.stringify({ ...info, day: daysAgo(1) }));
  assert.equal(await B.autoBackup(), 'same', 'nov dan, iste pesme → bez slanja');
  assert.equal(drive.calls.filter((c) => c[0] === 'save').length, 1);
});

test('autoBackup: isključena, bez veze ili bez mreže → ne radi ništa', async () => {
  db.store.set('autoBackup', false); assert.equal(await B.autoBackup(), 'skip');
  db.store.delete('autoBackup'); db.store.set('drive', { connected: false }); assert.equal(await B.autoBackup(), 'skip');
  db.store.set('drive', { connected: true }); navigator.onLine = false; assert.equal(await B.autoBackup(), 'skip'); navigator.onLine = true;
  assert.equal(drive.calls.length, 0);
});

test('autoBackup: prazna aplikacija se ne čuva', async () => {
  drive.state.songs = []; assert.equal(await B.autoBackup(), 'skip'); assert.equal(drive.files.size, 0);
});

test('autoBackup: uz sinhronizaciju — drugi uređaj je danas već sačuvao → nema duplikata', async () => {
  db.store.set('syncCfg', { on: true });
  drive.files.set('x', { id: 'x', name: B.DAILY + isoLocal() + '.json.gz', body: '', modifiedTime: new Date().toISOString() });
  assert.equal(await B.autoBackup(), 'same');
  assert.equal(drive.calls.filter((c) => c[0] === 'save').length, 0);
});

test('autoBackup: čišćenje po rasporedu (7 + 4 nedelje) i stara „.json“ za danas', async () => {
  for (let i = 1; i <= 45; i++) drive.files.set('o' + i, { id: 'o' + i, name: B.DAILY + daysAgo(i) + '.json.gz', body: '', modifiedTime: new Date().toISOString() });
  drive.files.set('t', { id: 't', name: B.DAILY + isoLocal() + '.json', body: '', modifiedTime: new Date().toISOString() });
  assert.equal(await B.autoBackup({ force: true }), 'saved');
  const left = [...drive.files.values()].map((f) => B.dailyDate(f.name));
  assert.equal(left.length, 11, 'ostaje 7 + 4');
  assert.equal(left.filter((d) => d === isoLocal()).length, 1, 'danas samo nova (sažeta) kopija');
});

test('autoBackup: Drive ne prima → „later“, i sutra se pokušava ponovo', async () => {
  drive.state.online = false;
  assert.equal(await B.autoBackup(), 'later');
  assert.notEqual(B.autoInfo().day, isoLocal(), 'dan nije zabeležen kao urađen');
});

test('applyFull: oštećene vrednosti, nevažeći ključ i prijava iz kopije se ne primenjuju', async () => {
  localStorage.setItem('gitara-node', 'moj-uredjaj');
  await B.applyFull({ app: 'marli', type: 'full', songs: [], settings: {
    students: 'nije-niz', practice: [1, 2], notes: [{ id: 'n' }], tema: 'tamna', driveToken: 'tudji', geminiKey: 'loš ključ!', keySync: false,
  }, local: { 'marli-tour-done': '1', 'gitara-node': 'tudji-uredjaj', 'gitara-diag': '[]', 'strano': 'x' } });
  assert.equal(drive.state.restored.mode, 'replace');
  assert.equal(await db.settings.get('students'), undefined, 'učenici kao tekst se preskaču');
  assert.equal(await db.settings.get('practice'), undefined, 'practice kao niz se preskače');
  assert.deepEqual(await db.settings.get('notes'), [{ id: 'n' }]);
  assert.equal(await db.settings.get('tema'), 'tamna');
  assert.equal(await db.settings.get('driveToken'), undefined, 'tuđa prijava se ne vraća');
  assert.equal(await db.settings.get('geminiKey'), undefined, 'nevažeći ključ se ne upisuje');
  assert.equal(db.keySync, false);
  assert.equal(localStorage.getItem('marli-tour-done'), '1');
  assert.equal(localStorage.getItem('gitara-node'), 'moj-uredjaj', 'identitet uređaja ostaje');
  assert.equal(localStorage.getItem('strano'), null);
});

test('applyFull: važeći ključ se vraća (sa razmacima skinutim)', async () => {
  await B.applyFull({ app: 'marli', type: 'full', songs: [], settings: { geminiKey: '  ' + KEY + ' ' }, local: {} });
  assert.equal(await db.settings.get('geminiKey'), KEY);
});

test('applyFull: link za čas — važeći link ovog uređaja ostaje, novi iz kopije se dodaju', async () => {
  db.store.set('classLinks', [{ id: 'a', fileId: 'NOVI' }, { id: 'c', fileId: 'C' }]);
  await B.applyFull({ app: 'marli', type: 'full', songs: [], settings: { classLinks: [{ id: 'a', fileId: 'STARI' }, { id: 'b', fileId: 'B' }] }, local: {} });
  const L = await db.settings.get('classLinks');
  assert.deepEqual(L.map((x) => x.id + ':' + x.fileId).sort(), ['a:NOVI', 'b:B', 'c:C']);
});

test('build → apply: kopija vraća isto (krug)', async () => {
  db.store.set('notes', [{ id: 'n1' }]); db.store.set('geminiKey', KEY); localStorage.setItem('marli-tour-done', '1');
  const data = JSON.parse(JSON.stringify(await B.buildFull()));
  db.reset(); localStorage.clear();
  await B.applyFull(data);
  assert.deepEqual(await db.settings.get('notes'), [{ id: 'n1' }]);
  assert.equal(await db.settings.get('geminiKey'), KEY);
  assert.equal(localStorage.getItem('marli-tour-done'), '1');
  assert.deepEqual(drive.state.restored.parsed.songs, [{ id: 's1', title: 'Pesma' }]);
});

test('kopija koja čeka: posle 3 dana se odustaje; uspeh je briše', async (t) => {
  mock.timers.enable({ apis: ['setTimeout'] }); t.after(() => mock.timers.reset()); // ponovni pokušaj (90 s) se ne čeka stvarno
  localStorage.setItem('marli-bk-pending', JSON.stringify({ kind: 'full', at: Date.now() - 4 * 864e5 }));
  assert.equal(await B.runPending(), false); assert.equal(localStorage.getItem('marli-bk-pending'), null);
  localStorage.setItem('marli-bk-pending', JSON.stringify({ kind: 'songs', at: Date.now() }));
  gate.state.cooling = true; assert.equal(await B.runPending(), false, 'dok Google traži pauzu — čeka');
  gate.state.cooling = false; assert.equal(await B.runPending(), true);
  assert.equal(localStorage.getItem('marli-bk-pending'), null);
  assert.equal(B.lastBackups().songs.where, 'drive');
  assert.ok(drive.files.size === 1 && [...drive.files.values()][0].name === drive.BK_SONGS);
});

test('gotAnything: korisna kopija se nudi samo ako sinhronizacija nije donela pesme/liste/ključ', () => {
  assert.equal(B.gotAnything(['song:1']), true);
  assert.equal(B.gotAnything(['secret']), true);
  assert.equal(B.gotAnything(['st:theme']), false);
  assert.equal(B.gotAnything(undefined), false);
});
