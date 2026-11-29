// v2.5.72 (agent marli-sinhronizacija) — uređaj koji dve nedelje nije mogao da sinhronizuje, prelazak na novu vezu,
// slike učenika (sph:), ensure (2.5.71) i pun pregled (2.5.70). Samo motor + lažni Drive (bez pregledača, bez mreže).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/syncEngine.js';
import { memDrive, memDevice } from './helpers/syncFakes.mjs';

const song = (i, extra = {}) => ({ id: 's' + i, title: 'Pesma ' + i, sections: [{ name: 'S', lines: [{ text: `tekst ${i} `.repeat(20) }] }], ...extra });
const photo = (n = 60000) => 'data:image/jpeg;base64,' + Buffer.from(Array.from({ length: n }, () => Math.random() * 256 | 0)).toString('base64');
function dev(name, drive, opts = {}) {
  const d = memDevice(name, opts.now);
  d.asked = [];
  d.answer = true;
  d.bind = (dr) => { d.drive = dr; d.engine = createEngine(d.local, dr.remote, { node: name, now: opts.now, ask: async (kind, info) => { d.asked.push({ kind, ...info }); return d.answer; } }); };
  d.bind(drive);
  d.sync = (o) => d.engine.sync(o);
  d.rebase = (dr) => { // = syncLocal.rebaseForNewSpace
    for (const [k, m] of d.meta) if (m.hlc) d.meta.set(k, { hlc: m.hlc, base: '', dirty: true, deleted: !!m.deleted });
    for (const k of ['pageToken', 'snapAt', 'snapFile', 'snapFiles', 'snapsSeen', 'sinceSnap', 'refetch']) d.state.delete(k);
    d.bind(dr);
  };
  d.ensure = async () => { const v = await d.engine.verify(); if (v.error) return v; for (const k of v.missing) { const m = await d.local.meta(k); if (m && !m.deleted) await d.local.setMeta(k, { dirty: true }); } return v; }; // = syncRunner 'ensure' (bez seed)
  d.refull = () => { d.state.set('pageToken', ''); d.state.set('snapsSeen', {}); };                                                             // = syncRunner 'refull'
  return d;
}
/** Telefon (sve novo, 20 slika) i računar koji je 2 nedelje bez veze; telefon prelazi prvi. */
async function incident({ now, t }) {
  const oldD = memDrive(), newD = memDrive();
  const phone = dev('phone', oldD, { now }), pc = dev('pc', oldD, { now });
  for (let i = 0; i < 70; i++) phone.edit('song:s' + i, song(i));
  phone.edit('students', [{ id: 'u0', name: 'Ana' }]);
  await phone.sync(); await pc.sync();
  // --- računar od sada ne može do Drive-a (403 rateLimitExceeded) ---
  t.v += 14 * 864e5;
  for (let i = 0; i < 20; i++) phone.edit('sph:u' + i, { id: 'u' + i, u: photo(), at: t.v });
  phone.edit('students', Array.from({ length: 20 }, (_, i) => ({ id: 'u' + i, name: 'Učenik ' + i })));
  await phone.sync();
  phone.rebase(newD); await phone.sync({ move: true });
  assert.equal((await phone.engine.verify()).missing.length, 0);
  return { oldD, newD, phone, pc };
}
const clock = () => { const t = { v: 1e12 }; return { t, now: () => t.v }; };

test('OK: stale PC (no local edits) moves after the phone — gets all 20 photos, its old copies never win', async () => {
  const c = clock(); const { newD, phone, pc } = await incident(c);
  pc.rebase(newD); await pc.sync({ move: true }); await phone.sync();
  for (let i = 0; i < 20; i++) assert.ok(pc.data.get('sph:u' + i), 'slika ' + i);
  assert.equal(pc.data.get('students').length, 20);
  assert.equal(phone.data.get('students').length, 20);
  assert.equal((await pc.engine.verify()).missing.length, 0);
});

test('v2.5.72: one snapshot part fails to download during the PC\'s first pull of the new connection → it is retried next round and the photos arrive', async () => {
  const c = clock(); const { newD, phone, pc } = await incident(c);
  const snaps = [...newD.files.entries()].filter(([, f]) => f.props.k === 'snapshot').map(([id]) => id);
  assert.ok(snaps.length >= 2, 'delova: ' + snaps.length);
  // jedan deo (sa slikama) jednom ne stigne (403 rateLimitExceeded / istek vremena) — motor to proguta
  const get = newD.remote.get; let failed = 0;
  const bad = snaps[snaps.length - 1];
  newD.remote.get = async (id) => { if (id === bad && !failed) { failed++; throw Object.assign(new Error('busy 403 rateLimitExceeded'), { code: 'RETRY' }); } return get(id); };
  pc.rebase(newD);
  const r = await pc.sync({ move: true });           // krug „uspe“
  assert.equal(failed, 1);
  const v = await pc.engine.verify();
  assert.equal(v.missing.length, 0, 'provera prelaska kaže: sve je u redu');   // prelazak se završava kao uspešan
  const miss = () => Array.from({ length: 20 }, (_, i) => 'sph:u' + i).filter((k) => !pc.data.has(k)).length;
  const before = miss();
  assert.ok(before > 0, 'očekivano: bar jedna slika fali na računaru');
  c.t.v += 60000; await pc.sync();   // sledeći običan krug: propušteni deo se traži ponovo
  assert.equal(miss(), 0, 'propušteni deo nije stigao u sledećem krugu');
  assert.equal(Object.keys(pc.state.get('snapPending') || {}).length, 0, 'deo i dalje „čeka“');
});

test('v2.5.72: ordinary day (no move): bulk upload → snapshot only; one failed download on the other device is retried — nothing missing', async () => {
  const drive = memDrive(); const c = clock();
  const A = dev('A', drive, c), B = dev('B', drive, c);
  A.edit('song:s0', song(0)); await A.sync(); await B.sync();
  for (let i = 1; i <= 70; i++) A.edit('song:s' + i, song(i));  // > 60 odjednom (uvoz) → samo snapshot
  await A.sync();
  const get = drive.remote.get; let failed = 0;
  drive.remote.get = async (id) => { if (drive.files.get(id).props.k === 'snapshot' && !failed) { failed++; throw Object.assign(new Error('timeout'), { code: 'RETRY' }); } return get(id); };
  await B.sync();
  for (let i = 0; i < 4; i++) { c.t.v += 60000; await B.sync(); }
  const n = Array.from({ length: 70 }, (_, i) => 'song:s' + (i + 1)).filter((k) => !B.data.has(k)).length;
  assert.equal(n, 0, 'fali pesama: ' + n);
});

test('v2.5.72: stale PC touched the student list while cut off → lists are united by id (no student lost, the PC\'s change kept)', async () => {
  const c = clock(); const { newD, phone, pc } = await incident(c);
  c.t.v += 3600e3;
  pc.edit('students', [{ id: 'u0', name: 'Ana', note: 'prisustvo upisano na računaru' }]); // jedna sitna izmena na staroj listi
  pc.rebase(newD); await pc.sync({ move: true }); await phone.sync(); await pc.sync();
  for (const d of [phone, pc]) { const st = d.data.get('students'); assert.equal(st.length, 20, d.name + ': učenika ' + st.length); assert.equal(st.find((x) => x.id === 'u0').note, 'prisustvo upisano na računaru'); }
  await phone.sync(); await pc.sync(); assert.equal(phone.pending() + pc.pending(), 0, 'ne smiruje se');
});

test('v2.5.72: ensure while one snapshot part is unreadable → reported as an error; nothing is re-uploaded and no question is asked', async () => {
  const c = clock(); const drive = memDrive();
  const A = dev('A', drive, c);
  for (let i = 0; i < 90; i++) A.edit('song:s' + i, song(i));
  await A.sync();
  for (let i = 0; i < 10; i++) A.remove('song:s' + i); await A.sync(); A.asked.length = 0;
  for (let i = 10; i < 25; i++) A.remove('song:s' + i); A.answer = true; await A.sync(); A.asked.length = 0;
  A.rebase(drive === null ? null : (A.newD = memDrive())); await A.sync({ move: true });
  assert.equal((await A.engine.verify()).missing.length, 0);
  const D = A.newD, up0 = D.stats.bytesUp;
  const get = D.remote.get; let failed = 0;
  D.remote.get = async (id) => { if (!failed) { failed++; throw Object.assign(new Error('busy 403'), { code: 'RETRY' }); } return get(id); };
  const v = await A.ensure();
  D.remote.get = get;
  A.answer = false; // korisnik bira „Vrati ih“ (zvuči bezbedno)
  await A.sync(); await A.sync();
  assert.equal(v.error, 'unreadable'); assert.equal(v.missing.length, 0);
  assert.equal(D.stats.bytesUp, up0, 'nešto je ponovo poslato');
  assert.deepEqual(A.asked, []);
});

test('OK: ensure on a stale device does not let its old copy win and does not bring back what another device deleted', async () => {
  const c = clock(); const drive = memDrive();
  const A = dev('A', drive, c), B = dev('B', drive, c);
  for (let i = 0; i < 5; i++) A.edit('song:s' + i, song(i));
  await A.sync(); await B.sync();
  c.t.v += 864e5; A.edit('song:s1', song(1, { title: 'novo na A' })); A.remove('song:s2'); await A.sync();
  // B dve nedelje bez veze, pa ensure pre bilo kakvog preuzimanja
  c.t.v += 14 * 864e5;
  const v = await B.ensure(); assert.deepEqual(v.missing, []);
  await B.sync(); await A.sync();
  for (const d of [A, B]) { assert.equal(d.data.get('song:s1').title, 'novo na A'); assert.ok(!d.data.has('song:s2')); }
});

test('KNOWN LIMIT (not fixed): deletion older than 90 days (marker cleaned) + a device that slept through it: the move / ensure bring the item back everywhere', async () => {
  const c = clock(); const oldD = memDrive(), newD = memDrive();
  const A = dev('A', oldD, c), B = dev('B', oldD, c);
  A.edit('sph:u1', { id: 'u1', u: photo(2000), at: 1 }); A.edit('song:s1', song(1)); await A.sync(); await B.sync();
  c.t.v += 864e5; A.remove('sph:u1'); await A.sync();      // slika namerno obrisana na A; B to nikad nije preuzeo
  c.t.v += 100 * 864e5;
  A.meta.delete('sph:u1');                                  // = cleanTombs posle 90 dana (5 % šanse po krugu)
  A.rebase(newD); await A.sync({ move: true });
  B.rebase(newD); await B.sync({ move: true }); await A.sync();
  console.log(`   RISK 4: obrisana slika se vratila na A: ${A.data.has('sph:u1')}`);
  assert.ok(A.data.has('sph:u1'));
});
