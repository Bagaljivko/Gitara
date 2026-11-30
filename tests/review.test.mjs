// v2.5.85: ponavljanje naučenih pesama
import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewState } from '../src/songReview.js';
const day = (n) => { const d = new Date(n * 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const T = 20000;
test('naučena pesma se vraća posle 7, pa 14 dana', () => {
  const ready = () => true;
  let r = reviewState({ a: { all: { lastDay: day(T - 8) } } }, {}, ready, T);
  assert.deepEqual(r.due.map((x) => [x.id, x.k]), [['a', 0]]);
  r = reviewState({ a: { all: { lastDay: day(T) } } }, r.rev, ready, T); // odsvirana posle roka
  assert.equal(r.rev.a.k, 1); assert.equal(r.due.length, 0);
  r = reviewState({ a: { all: { lastDay: day(T) } } }, r.rev, ready, T + 10);
  assert.equal(r.due.length, 0, 'posle 10 dana još nije (sad je 14)');
  r = reviewState({ a: { all: { lastDay: day(T) } } }, r.rev, ready, T + 14);
  assert.equal(r.due.length, 1);
  assert.equal(reviewState({ a: { all: { lastDay: day(T - 30) } } }, {}, () => false, T).due.length, 0, 'nenaučena pesma se ne ponavlja');
});
