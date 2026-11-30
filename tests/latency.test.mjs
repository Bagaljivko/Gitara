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
