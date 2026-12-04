// migrate.js: prelazak na novu Google vezu prekinut na pola (zatvorena aplikacija, nestala mreža) nastavlja tamo gde je
// stao — bez duplikata na novoj vezi, bez ponovnog „označi sve“, bez dvaput kopiranih PDF-ova, čišćenje samo jednom.
// Pravi motor sinhronizacije + lažni Drive (tests/helpers/syncFakes.mjs); Drive/stara veza/baza su zamene u memoriji.
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { useStandins } from './helpers/standins.mjs';
import { createEngine } from '../src/syncEngine.js';
import { memDrive, memDevice } from './helpers/syncFakes.mjs';

useStandins(['db.js', 'ui.js', 'drive.js', 'oldAuth.js', 'feedback.js', 'backups.js']);
const db = await import('./helpers/standins/db.js');
const drive = await import('./helpers/standins/drive.js');
const old = await import('./helpers/standins/oldAuth.js');
const bk = await import('./helpers/standins/backups.js');
const M = await import('../src/migrate.js');

// ~90 KB po pesmi: biblioteka ide u više delova (kao velika biblioteka sa slikama), pa prekid pada između delova
const song = (i) => ({ id: 's' + i, title: 'Pesma ' + i, sections: [{ name: 'S', lines: [{ text: `tekst ${i} `.repeat(9000) }] }] });

/** Uređaj sa pravim motorom i „S“ kao sync.js u aplikaciji (migRebase / migUpload / migVerify). */
function device(oldD, newD) {
  const d = memDevice('A');
  let engine = createEngine(d.local, oldD.remote, { node: 'A', ask: async () => true });
  const S = {
    rebases: 0,
    async migRebase() { // = syncLocal.rebaseForNewSpace: ista verzija, „čeka slanje“, stanje Drive-a od nule; od sada nova veza
      S.rebases++;
      for (const [k, m] of d.meta) if (m.hlc) d.meta.set(k, { hlc: m.hlc, base: '', dirty: true, deleted: !!m.deleted });
      for (const k of ['pageToken', 'snapAt', 'snapFile', 'snapFiles', 'snapsSeen', 'sinceSnap', 'refetch']) d.state.delete(k);
      engine = createEngine(d.local, newD.remote, { node: 'A', ask: async () => true });
    },
    async migUpload(tk, n = 6) {
      let r = null;
      for (let i = 0; i < n; i++) {
        try { await engine.sync({ move: true }); r = { ok: true }; } catch (e) { return { ok: false, code: e.code }; }
        if (!d.pending()) return r;
      }
      return r;
    },
    async migVerify() { return engine.verify(); },
  };
  db.syncMeta.pendingFn = async () => d.pending();
  return { d, S, sync: () => engine.sync() };
}
const keysOn = (D) => [...D.files.values()].filter((f) => !f.removed && f.props.k && f.props.k !== 'snapshot').map((f) => f.props.k);

beforeEach(() => { db.reset(); drive.reset(); old.reset(); bk.calls.length = 0; });

test('slanje na novu vezu prekinuto posle par fajlova → nastavak: sve stiže, bez duplikata, „označi sve“ samo jednom', async () => {
  const oldD = memDrive(), newD = memDrive();
  const A = device(oldD, newD);
  for (let i = 0; i < 40; i++) A.d.edit('song:s' + i, song(i));
  await A.sync();
  const put = newD.remote.put; let n = 0;
  newD.remote.put = async (...a) => { if (++n > 1) throw Object.assign(new Error('net'), { code: 'OFFLINE' }); return put(...a); };
  assert.equal(await M.uploadAll(A.S, { token: 't' }, true), false, 'prvi pokušaj prekinut');
  assert.ok((await db.settings.get('mig')).rebased, 'zapamćeno da je „označi sve“ urađeno');
  assert.ok(A.d.pending() > 0, 'nešto i dalje čeka');
  newD.remote.put = put; // aplikacija ponovo otvorena, mreža tu
  assert.equal(await M.uploadAll(A.S, { token: 't' }, true), true);
  assert.equal(A.S.rebases, 1, 'posle nastavka se ne označava sve ponovo');
  const keys = keysOn(newD);
  assert.equal(keys.length, new Set(keys).size, 'bez duplikata na novoj vezi');
  const v = await A.S.migVerify();
  assert.equal(v.missing.length, 0); assert.equal(v.total, 40);
  assert.equal((await db.settings.get('mig')).verified.n, 40);
  assert.equal(keysOn(oldD).length, new Set(keysOn(oldD)).size, 'stara veza netaknuta');
});

test('prekid i posle drugog pokušaja: treći nastavak i dalje bez duplikata', async () => {
  const oldD = memDrive(), newD = memDrive();
  const A = device(oldD, newD);
  for (let i = 0; i < 70; i++) A.d.edit('song:s' + i, song(i));
  await A.sync();
  const put = newD.remote.put; let budget = 2;
  newD.remote.put = async (...a) => { if (budget-- <= 0) throw Object.assign(new Error('net'), { code: 'OFFLINE' }); return put(...a); };
  assert.equal(await M.uploadAll(A.S, { token: 't' }, true), false);
  budget = 2; assert.equal(await M.uploadAll(A.S, { token: 't' }, true), false);
  newD.remote.put = put;
  assert.equal(await M.uploadAll(A.S, { token: 't' }, true), true);
  const keys = keysOn(newD);
  assert.equal(keys.length, new Set(keys).size);
  assert.equal((await A.S.migVerify()).missing.length, 0);
  assert.equal(A.S.rebases, 1);
});

/** copyOldFiles čeka 3 s između fajlova — lažni sat, da test traje milisekunde. */
async function withFakeTime(t, fn) {
  if (!t.fake) { mock.timers.enable({ apis: ['setTimeout'] }); t.after(() => mock.timers.reset()); t.fake = true; }
  const p = fn(); let done = false; p.finally(() => { done = true; }).catch(() => {});
  while (!done) { await new Promise((r) => setImmediate(r)); mock.timers.tick(3000); }
  return p;
}

test('PDF-ovi sa stare veze: prekid na drugom fajlu → nastavak kopira samo ostale (nijedan dvaput)', async (t) => {
  old.state.files = [
    { id: 'a', name: 'Akordi.pdf', mimeType: 'application/pdf' }, { id: 'b', name: 'Pesmarica.pdf', mimeType: 'application/pdf' },
    { id: 'c', name: 'Vezbe.PDF', mimeType: '' }, { id: 'k', name: 'MARLI – cela aplikacija.json', mimeType: 'application/json' },
  ];
  old.state.failRead.add('b');
  await assert.rejects(withFakeTime(t, () => M.copyOldFiles()));
  assert.deepEqual(drive.folder.map((f) => f.name), ['Akordi.pdf']);
  assert.deepEqual((await db.settings.get('mig')).copied, { a: 1 });
  const n = await withFakeTime(t, () => M.copyOldFiles());
  assert.equal(n, 2);
  assert.deepEqual(drive.folder.map((f) => f.name), ['Akordi.pdf', 'Pesmarica.pdf', 'Vezbe.PDF'], 'svaki PDF tačno jednom, kopije aplikacije ne');
  assert.equal(await withFakeTime(t, () => M.copyOldFiles()), 0, 'treći put — ništa novo');
});

test('PDF-ovi: bez starog ključa → null (pokušaće se ponovo), ništa se ne kopira', async () => {
  old.state.token = false; old.state.files = [{ id: 'a', name: 'A.pdf', mimeType: 'application/pdf' }];
  assert.equal(await M.copyOldFiles(), null);
  assert.equal(drive.folder.length, 0);
});

test('čišćenje kopiranih starih kopija: samo nepromenjene iz prvih 30 min posle prelaska, i samo jednom', async () => {
  const doneAt = Date.now() - 3600e3; const iso = (ms) => new Date(ms).toISOString();
  await db.settings.set('mig', { doneAt });
  drive.folder.push(
    { id: 'x1', name: 'MARLI – cela aplikacija.json', createdTime: iso(doneAt + 60e3), modifiedTime: iso(doneAt + 60e3) }, // kopirana stara → briše se
    { id: 'x2', name: 'MARLI – dnevna kopija 2026-12-01.json', createdTime: iso(doneAt + 120e3), modifiedTime: iso(doneAt + 125e3) }, // kopirana → briše se
    { id: 'k1', name: 'MARLI – pesme.json', createdTime: iso(doneAt + 60e3), modifiedTime: iso(doneAt + 600e3) }, // posle menjana → ostaje
    { id: 'k2', name: 'MARLI – cela aplikacija.json', createdTime: iso(doneAt + 40 * 60e3), modifiedTime: iso(doneAt + 40 * 60e3) }, // kasnije → ostaje
    { id: 'k3', name: 'Akordi.pdf', createdTime: iso(doneAt + 60e3), modifiedTime: iso(doneAt + 60e3) }, // nije kopija → ostaje
  );
  await M.cleanCopiedBackups();
  assert.deepEqual(drive.calls.filter((c) => c[0] === 'del').map((c) => c[1]).sort(), ['x1', 'x2']);
  assert.equal((await db.settings.get('mig')).cleanedN, 2);
  assert.deepEqual(bk.calls, ['auto'], 'prava današnja kopija odmah posle čišćenja');
  await M.cleanCopiedBackups();
  assert.equal(drive.calls.filter((c) => c[0] === 'del').length, 2, 'drugi put ništa');
});
