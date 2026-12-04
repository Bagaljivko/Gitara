// diagLog.js: jedan zapis dijagnostike za celu aplikaciju — jedna granica veličine (i rana zaštita u index.html
// koristi istu), i nijedan ključ, token ni imejl ne ostaje u zapisu (ni u ranoj zaštiti).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { browserGlobals } from './helpers/standins.mjs';

browserGlobals();
const D = await import('../src/diagLog.js');
const SECRETS = ['AIzaSyA1234567890abcdefghijklmnopqrstu', 'AQ.Ab8RN6Kq2abcdefghijklmnop', 'ya29.a0AfH6SMBxyzxyzxyz', '1//0gAbCdEfGhIjKlMn', 'ucenik.prezime@gmail.com'];
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

beforeEach(() => localStorage.clear());

test('redact: ključevi, tokeni, ključ u adresi i imejlovi su maskirani; običan tekst ostaje', () => {
  const s = `greška ${SECRETS.join(' ')} Bearer eyJhbGciOi.abc https://x.googleapis.com/v1?key=TAJNA123&alt=json sync 403`;
  const r = D.redact(s);
  for (const x of [...SECRETS, 'eyJhbGciOi', 'TAJNA123']) assert.ok(!r.includes(x), `ostalo: ${x} u ${r}`);
  assert.match(r, /^greška /); assert.match(r, /alt=json sync 403$/);
});

test('logDiag: maskira, skraćuje poruku na DIAG_MSG i čuva samo poslednjih DIAG_MAX', () => {
  for (let i = 0; i < D.DIAG_MAX + 15; i++) D.logDiag('sync', `#${i} ${SECRETS[i % SECRETS.length]} ` + 'x'.repeat(500), { ms: i });
  const L = JSON.parse(localStorage.getItem(D.DIAG_KEY));
  assert.equal(L.length, D.DIAG_MAX);
  assert.equal(L[0].m.split(' ')[0], '#15'); assert.equal(L.at(-1).ms, D.DIAG_MAX + 14);
  assert.ok(L.every((e) => e.k === 'sync' && e.m.length <= D.DIAG_MSG && typeof e.t === 'number'));
  const raw = localStorage.getItem(D.DIAG_KEY);
  for (const x of SECRETS) assert.ok(!raw.includes(x), x);
});

test('logDiag bez poruke ne upisuje prazno m; pokvaren zapis ne ruši aplikaciju', () => {
  localStorage.setItem(D.DIAG_KEY, '{pokvareno');
  D.logDiag('x'); // ne baca
  D.logDiag('discarded', '', { s: 'a' });
  localStorage.setItem(D.DIAG_KEY, '[]'); D.logDiag('discarded', '', { s: 'a' });
  assert.deepEqual(Object.keys(JSON.parse(localStorage.getItem(D.DIAG_KEY))[0]).sort(), ['k', 's', 't']);
});

test('rana zaštita u index.html: ista granica (MAX = DIAG_MAX) i isto maskiranje', () => {
  const max = +(/var KEY = 'gitara-diag', MAX = (\d+)/.exec(html) || [])[1];
  assert.equal(max, D.DIAG_MAX, 'MAX u index.html');
  const hide = new Function(/function hide\(s\) \{[\s\S]*?\n {6}\}/.exec(html)[0] + ';return hide')();
  const s = `boot ${SECRETS.join(' ')} Bearer eyJhbGciOi.abc ?access_token=TAJNA`;
  assert.equal(hide(s), D.redact(s));
});

test('niko u src/ ne piše sam u zapis dijagnostike (sve ide kroz diagLog.js)', () => {
  const dir = new URL('../src/', import.meta.url);
  const bad = readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'diagLog.js')
    .filter((f) => /setItem\(\s*['"]gitara-diag['"]/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(bad, []);
});
