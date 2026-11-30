// v2.5.80: udarci koji stalno kasne isto → ponuda „Podesi kašnjenje zvuka“
import test from 'node:test';
import assert from 'node:assert/strict';
import { lateBiasOf, median } from '../src/latencyCalib.js';

test('medijana i sistematsko kašnjenje', () => {
  assert.equal(median([5, 1, 3]), 3);
  const late = Array.from({ length: 10 }, (_, i) => ({ dt: 180 + (i % 3) * 10 }));
  assert.equal(lateBiasOf(late), 190);
  const mixed = Array.from({ length: 10 }, (_, i) => ({ dt: i % 2 ? 120 : -60 }));
  assert.equal(lateBiasOf(mixed), 0, 'rano i kasno izmešano = svirač, ne zvuk');
  assert.equal(lateBiasOf(late.slice(0, 5)), 0, 'premalo udaraca');
  assert.equal(lateBiasOf([...late, { score: 0 }]), 190, 'promašaji bez dt se ne računaju');
});

test('v2.5.81: podešavanja vežbi — spajanje uređaja', async () => {
  globalThis.localStorage ??= undefined;
  const { mergePrefs, isSyncedPref } = await import('../src/prefsSync.js');
  assert.ok(isSyncedPref('gitara-rh-sub') && isSyncedPref('gitara-pr-speed-pauk') && !isSyncedPref('gitara-practice-latency') && !isSyncedPref('gitara-tour'));
  // ovde promenjeno (sub), sa drugog uređaja stiglo (gap): oba ostaju
  const r = mergePrefs({ 'gitara-rh-sub': '3', 'gitara-rh-gap': '' }, { 'gitara-rh-sub': '1', 'gitara-rh-gap': '' }, { 'gitara-rh-sub': '1', 'gitara-rh-gap': '2:2' });
  assert.deepEqual(r.merged, { 'gitara-rh-sub': '3', 'gitara-rh-gap': '2:2' });
  assert.deepEqual(r.apply, { 'gitara-rh-gap': '2:2' });
  assert.equal(r.push, true);
  // novi uređaj bez ičega: prima sve, ne šalje
  const n = mergePrefs({}, {}, { 'gitara-dict-root': 'G' });
  assert.deepEqual([n.apply, n.push], [{ 'gitara-dict-root': 'G' }, false]);
  // ključ koji ne sme da se sinhronizuje ne ulazi
  assert.deepEqual(mergePrefs({ 'gitara-tour': '1' }, {}, {}).merged, {});
});

test('v2.5.81: izveštaj za roditelja', async () => {
  const { reportText } = await import('../src/teachReport.js');
  const w = { days: [600000, 0, 1200000, 0, 0, 0, 0], total: 1800000, streak: 2, songs: [{ title: 'Lane moje', to: 80 }] };
  const s = reportText({ name: 'Ana', teacher: 'Mile', w, hw: 'G–C 5 min', tasks: { d: 1, n: 3 }, next: 1, when: () => 'sutra u 17:00' });
  assert.equal(s.split('\n').length, 9);
  assert.equal(reportText({ name: 'Ana', w: null }).split('\n').length, 4);
});

test('v2.5.82: štimovanja — nova, svoje (granice), nazivi', async () => {
  const T = await import('../src/tunings.js');
  assert.deepEqual(T.tuningOf('openD').names, ['D', 'A', 'D', 'F#', 'A', 'D']);
  assert.deepEqual(T.tuningOf('dropC').midi, [36, 43, 48, 53, 57, 62]);
  assert.deepEqual(T.cleanCustom([30, 45, 50, 55, 59, 70]), [35, 45, 50, 55, 59, 69], 'najviše 5 polutonova od standardnog');
  assert.equal(T.cleanCustom([1, 2]), null);
  T.setCustomTuning([38, 45, 50, 55, 59, 64]);
  assert.deepEqual(T.tuningOf('custom').names, ['D', 'A', 'D', 'G', 'B', 'E']);
  assert.equal(T.cleanTuning('custom'), 'standard', 'pesma ne nosi „Svoje“');
  assert.equal(T.cleanTunerTuning('custom'), 'custom');
  assert.ok(T.TUNER_IDS.length === T.TUNING_IDS.length + 1 && T.TUNING_IDS.length === 11);
});
