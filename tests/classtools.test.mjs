// v2.5.85: izazov nedelje (samo broj urađenih, zbir minuta) i provera intonacije
import test from 'node:test';
import assert from 'node:assert/strict';
import { tally, chalDone, live } from '../src/classChallenge.js';
import { judge } from '../src/intonation.js';
test('izazov: broji samo koliko je uradilo i sabira minute (bez imena)', () => {
  const r = tally([{ total: 600000, games: [{ id: 'pauk', n: 2 }] }, { total: 300000, games: [{ id: 'sluh', n: 1 }] }, null], 'pauk');
  assert.deepEqual(r, { done: 1, known: 2, min: 15 });
});
test('izazov: urađeno samo ako je igrano od dana kad je stigao; važi nedelju dana', () => {
  const at = new Date(2026, 10, 25, 18).getTime();
  assert.equal(chalDone({ lastDay: '2026-11-25' }, at), true);
  assert.equal(chalDone({ lastDay: '2026-11-24' }, at), false);
  assert.equal(chalDone(null, at), false);
  assert.ok(live({ g: 'pauk', at }, at + 6 * 864e5));
  assert.equal(live({ g: 'pauk', at }, at + 8 * 864e5), null);
  assert.equal(live({ g: 'xx', at }, at), null);
});
test('intonacija: centi, oktava i savet', () => {
  assert.equal(judge(329.63, 329.63).verdict, 'ok');
  assert.equal(judge(329.63, 329.63 * 2 ** (10 / 1200)).verdict, 'sharp');
  assert.equal(judge(329.63, 329.63 * 2 ** (-10 / 1200)).verdict, 'flat');
  assert.equal(judge(329.63, 329.63 * 2).cents, 0); // oktava se poravna
  assert.equal(judge(0, 330), null);
});
