// v2.5.79: jedan prikaz obrasca, provera obrasca, čitanje upisanog ritma
import test from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, patternIssues, patternLine, patternHTML, countLabels, groupOf } from '../src/rhythm.js';
import { parseStrumText } from '../src/rhythmPicker.js';

test('nijedan obrazac iz biblioteke nema napomenu', () => {
  for (const p of PATTERNS) assert.deepEqual(patternIssues(p, { bpm: 90 }), [], p.id);
});
test('provera: ruka, dužina, takt, brzina', () => {
  assert.ok(patternIssues({ sig: '4/4', steps: 'DUUDDUDU' }).includes('hand'));
  assert.ok(!patternIssues({ sig: '4/4', steps: 'DDDDDDDD' }).includes('hand'), 'sve dole je u redu');
  assert.ok(patternIssues({ sig: '4/4', steps: 'D-DU-UD' }).includes('len'));
  assert.ok(patternIssues({ sig: '3/4', steps: 'D-DUDU' }, { sig: '4/4' }).includes('sig'));
  assert.ok(patternIssues({ sig: '4/4', steps: 'D-DUx-DU-UDUx-DU' }, { bpm: 130 }).includes('fast'));
  assert.ok(!patternIssues({ sig: '4/4', steps: 'D-DUx-DU-UDUx-DU' }, { bpm: 90 }).includes('fast'));
  assert.deepEqual(patternIssues({ sig: '6/8', steps: 'DDUDDU' }), [], '6/8 se ne proverava za ruku');
});
test('„D D U U D U“ i „DDUUDU“ su folk, „D DU UDU“ ostaje sa pauzama', () => {
  assert.equal(parseStrumText('D D U U D U').steps, 'D-DU-UDU');
  assert.equal(parseStrumText('DDUUDU').steps, 'D-DU-UDU');
  assert.equal(parseStrumText('D DU UDU').steps, 'D-DU-UDU');
  assert.equal(parseStrumText('D D D D').steps, 'D-D-D-D-');
  assert.equal(parseStrumText('↓ ↓↑ ↑↓↑').steps, 'D-DU-UDU');
  assert.equal(parseStrumText('D D U U D U').matched, 'folk');
});
test('jedinstven prikaz: grupe po dobi, 1 e & a, pauza kao bleda strelica', () => {
  const b = PATTERNS.find((p) => p.id === 'bossa');
  assert.equal(groupOf(b), 4);
  assert.equal(patternLine(b), 'B··↑ B·↓· B··↑ B·↓·');
  const c = countLabels(b);
  assert.equal(c[0], '1'); assert.equal(c[4], '2'); assert.equal(new Set([c[1], c[2], c[3]]).size, 3, 'e, &, a su različiti');
  const h = patternHTML({ sig: '4/4', steps: 'D-DU-UDU' });
  assert.equal((h.match(/class="pbeat"/g) || []).length, 4);
  assert.match(h, /s-rest" data-i="1"><b>↑/);
  assert.match(h, /s-rest" data-i="4"><b>↓/);
  assert.equal(groupOf({ sig: '6/8', steps: 'D-UD-U' }), 3);
  assert.match(patternHTML({ sig: '4/4', steps: 'DUDUDUDU', swing: true }), /pswing/);
});
