// v2.4.1: tuner sme da označi žicu kao naštimovanu samo kad stvarno jeste — i uvek kad jeste.
// Sintetičke žice (čelik, najlon, električna; čist zvuk i mikrofon telefona bez dubokih tonova), ista logika kao ekran:
// presuda (r.judge) mora biti unutar TUNE.normal.done ovoliko ms zaredom (DONE_HOLD u tuner.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PitchTracker, TUNE } from '../src/pitchtrack.js';
import { SR, pluck, roomNoise, lowCut, rng } from './helpers/guitarSynth.mjs';

const OPEN = [40, 45, 50, 55, 59, 64];
const HOLD = 350;
function ticked(cents, sid, timbre, mic, seed) {
  const r = rng(seed + sid); const y = new Float32Array(5 * SR); roomNoise(y, -62, r);
  pluck(y, 1, OPEN[sid], { timbre, cents, dur: 3 }, r); if (mic === 'phone') lowCut(y, 150);
  const tr = new PitchTracker({ a4: 440 }); tr.reset(); let since = 0; const judges = [];
  for (let s = 0; s + 4096 <= y.length; s += 960) {
    const now = ((s + 4096) / SR) * 1000; const q = tr.process(y.subarray(s, s + 4096), SR, now);
    if (q.state !== 'tracking' || q.judge == null) { since = 0; continue; }
    judges.push(q.judge);
    if (Math.abs(q.judge) <= TUNE.normal.done) { if (!since) since = now; if (now - since >= HOLD) return { done: true, judges }; } else since = 0;
  }
  return { done: false, judges };
}
const memo = new Map();
function sweep(cents) {
  if (memo.has(cents)) return memo.get(cents);
  let n = 0, tot = 0; const err = [];
  for (const mic of ['clean', 'phone']) for (const timbre of ['steel', 'nylon', 'electric']) for (let sid = 0; sid < 6; sid++) {
    const q = ticked(cents, sid, timbre, mic, 11); tot++; if (q.done) n++;
    if (q.judges.length) err.push(q.judges[q.judges.length >> 1] - cents);
  }
  err.sort((a, b) => a - b);
  const out = { n, tot, medErr: err[err.length >> 1] }; memo.set(cents, out); return out;
}

test('naštimovana žica (0 i −2 centa) se uvek označi', () => {
  for (const c of [0, -2]) { const s = sweep(c); assert.equal(s.n, s.tot, `${c} c: označeno ${s.n}/${s.tot}`); }
});
test('žica 6 ili 9 centi daleko se (skoro) nikad ne označi', () => {
  for (const c of [-9, 9, 6]) { const s = sweep(c); assert.equal(s.n, 0, `${c} c: označeno ${s.n}/${s.tot}`); }
  const s = sweep(-6); assert.ok(s.n <= 2, `−6 c: označeno ${s.n}/${s.tot}`); // debela E na čeliku zvuči ~3 c više u prvoj sekundi
});
test('presuda je tačna (medijana greške ≤ 1 cent)', () => {
  for (const c of [-6, 0, 6]) { const s = sweep(c); assert.ok(Math.abs(s.medErr) <= 1, `${c} c: greška ${s.medErr.toFixed(2)}`); }
});

// v2.5.78: žica daleko od tona ne sme da postane druga, „naštimovana“ žica (ranije: A dva polutona niže → G zelena,
// e oktavu niže → e zelena); umesto toga tuner kaže „daleko“ — najbliža žica i smer.
function farRun(midi, timbre, mic, seed, allowed = null) {
  const r = rng(seed); const y = new Float32Array(5 * SR); roomNoise(y, -62, r);
  pluck(y, 1, midi, { timbre, cents: 0, dur: 3 }, r); if (mic === 'phone') lowCut(y, 150);
  const tr = new PitchTracker({ a4: 440 }); tr.reset(); if (allowed) tr.setAllowed(allowed); let since = 0, done = null, far = null;
  for (let s = 0; s + 4096 <= y.length; s += 960) {
    const now = ((s + 4096) / SR) * 1000; const q = tr.process(y.subarray(s, s + 4096), SR, now);
    if (q.state === 'far' && !far) far = q;
    if (q.state !== 'tracking' || q.judge == null) { since = 0; continue; }
    if (Math.abs(q.judge) <= TUNE.normal.done) { if (!since) since = now; if (now - since >= HOLD && done == null) done = q.sid; } else since = 0;
  }
  return { done, far };
}
test('žica daleko od tona ne postaje druga naštimovana žica, nego „daleko“ sa smerom', () => {
  // e oktavu niže samo uz izabranu žicu: u „Auto“ je E3 isto što i debela E (E2) koju mikrofon čuje oktavu više — ne može da se razlikuje
  for (const [midi, why, al] of [[43, 'A spuštena na G2'], [38, 'E spuštena na D2'], [52, 'izabrana e, a žica oktavu niže (E3)', [5]]]) for (const mic of ['clean', 'phone']) for (const timbre of ['steel', 'nylon']) {
    const q = farRun(midi, timbre, mic, 7, al);
    assert.equal(q.done, null, `${why} (${timbre}, ${mic}): označena žica ${q.done}`);
  }
  const q = farRun(43, 'steel', 'clean', 7);
  assert.ok(q.far && q.far.cents < -100, `A na G2: nema „daleko“ (${JSON.stringify(q.far)})`);
});
