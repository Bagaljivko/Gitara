// feedback.js: utisci, dijagnostika i događaji idu u red na uređaju i šalju se tačno jednom (bez mreže čekaju; greška
// ne gubi ništa; dva slanja odjednom ne prave duplikate); šta ide uz utisak; retko pitanje posle runde (najviše dvaput).
// Prava tabela se nikad ne zove: fetch je zamena koja beleži zahteve.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { useStandins } from './helpers/standins.mjs';

useStandins(['ui.js', 'diag.js']);
const ui = await import('./helpers/standins/ui.js');
const diag = await import('./helpers/standins/diag.js');
const F = await import('../src/feedback.js');

let sent = [], fail = 0, gate = null;
globalThis.fetch = async (url, o) => { if (gate) await gate; if (fail > 0) { fail--; throw new Error('net'); } sent.push({ url, body: JSON.parse(o.body), mode: o.mode }); return { ok: true }; };
const q = () => JSON.parse(localStorage.getItem('marli-fb-q') || '[]');

beforeEach(() => { localStorage.clear(); ui.reset(); sent = []; fail = 0; gate = null; navigator.onLine = true; diag.state.report = 'IZVESTAJ'; diag.state.calls = 0; localStorage.setItem('marli-fb-url-test', 'https://example.invalid/test'); });

test('utisak: ide na test adresu, jednom, sa izveštajem; red je posle prazan', async () => {
  await F.sendFeedback({ type: 'bug', text: 'Ne radi', screen: '#/pesme', email: 'a@b.rs' });
  await F.flush();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://example.invalid/test', 'nikad prava tabela iz testa');
  assert.equal(sent[0].mode, 'no-cors');
  const b = sent[0].body;
  assert.equal(b.kind, 'feedback'); assert.equal(b.text, 'Ne radi'); assert.equal(b.tech, 'IZVESTAJ'); assert.equal(b.email, 'a@b.rs');
  assert.match(b.uid, /^d[a-z0-9]+$/); assert.ok(b.version && b.device);
  assert.equal(q().length, 0);
});

test('utisak bez tehničkih podataka: izveštaj se ni ne pravi', async () => {
  await F.sendFeedback({ type: 'idea', text: 'x', tech: false });
  await F.flush();
  assert.equal(sent[0].body.tech, ''); assert.equal(diag.state.calls, 0);
});

test('bez mreže: čeka u redu; kad se mreža vrati — šalje se sve, redom, po jednom', async () => {
  navigator.onLine = false;
  await F.sendFeedback({ type: 'bug', text: '1', tech: false });
  await F.sendFeedback({ type: 'bug', text: '2', tech: false });
  F.sendEvent({ step: 'veze', ok: 'da' });
  await F.flush();
  assert.equal(sent.length, 0); assert.equal(F.pendingCount(), 3);
  navigator.onLine = true;
  assert.equal(await F.flush(), 3);
  assert.deepEqual(sent.map((s) => s.body.text || s.body.step), ['1', '2', 'veze']);
  assert.equal(F.pendingCount(), 0);
});

test('greška pri slanju: ništa se ne gubi, sledeći put se šalje ostatak (bez duplikata)', async () => {
  navigator.onLine = false;
  for (const x of ['a', 'b', 'c']) { await F.sendFeedback({ type: 'bug', text: x, tech: false }); await new Promise((r) => setTimeout(r, 2)); }
  navigator.onLine = true;
  sent = []; fail = 0;
  let n = 0; const real = globalThis.fetch;
  globalThis.fetch = async (...a) => { if (++n === 2) throw new Error('net'); return real(...a); };
  await F.flush();
  assert.deepEqual(sent.map((s) => s.body.text), ['a']); assert.equal(F.pendingCount(), 2);
  globalThis.fetch = real;
  await F.flush();
  assert.deepEqual(sent.map((s) => s.body.text), ['a', 'b', 'c']);
});

test('dva slanja odjednom (npr. „online“ + novi utisak) → svaki zahtev tačno jednom', async () => {
  navigator.onLine = false;
  await F.sendFeedback({ type: 'bug', text: 'x', tech: false });
  navigator.onLine = true;
  let open; gate = new Promise((r) => { open = r; });
  const a = F.flush(), b = F.flush();
  assert.equal(a, b, 'isto slanje');
  open(); gate = null; await Promise.all([a, b]);
  assert.equal(sent.length, 1);
});

test('red čuva najviše 20 (najnovije)', async () => {
  navigator.onLine = false;
  for (let i = 0; i < 25; i++) F.sendEvent({ step: 's' + i });
  assert.equal(F.pendingCount(), 20);
  assert.equal(q()[0].step, 's5');
});

test('događaj (prelazak) nema imejl ni sadržaj; dijagnostika ide sa skraćenim izveštajem', async () => {
  localStorage.setItem('marli-fb-email', 'a@b.rs');
  F.sendEvent({ step: 'veze', ok: 'da' });
  diag.state.report = 'R'.repeat(50000);
  await F.sendDiagnostics('beleška');
  await F.flush();
  assert.equal(sent[0].body.email, '');
  assert.equal(sent[1].body.kind, 'diag'); assert.equal(sent[1].body.report.length, 45000); assert.equal(sent[1].body.note, 'beleška');
});

test('deviceLabel: kratko ime uređaja, bez punog „user agent“ teksta', () => {
  assert.equal(F.deviceLabel('Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/120 Mobile Safari'), 'Android · Chrome');
  assert.equal(F.deviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit Version/17 Mobile Safari'), 'iPhone/iPad · Safari');
  assert.equal(F.deviceLabel('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Edg/120'), 'Windows · Edge');
});

test('retko pitanje posle runde: prvi put posle „Delova pesme“ ili 3. runde; drugi put tek posle 14 dana i 5 dana korišćenja; pa nikad', () => {
  assert.equal(F.askAfterRound('promene'), null); assert.equal(F.askAfterRound('promene'), null);
  assert.ok(F.askAfterRound('promene'), 'treća runda');
  assert.equal(F.askAfterRound('pesma'), null, 'odmah posle — ne');
  const a = JSON.parse(localStorage.getItem('marli-fb-ask')); a.at = Date.now() - 15 * 864e5; a.days = [1, 2, 3, 4, 5];
  localStorage.setItem('marli-fb-ask', JSON.stringify(a));
  assert.ok(F.askAfterRound('promene'), 'drugi put');
  const b = JSON.parse(localStorage.getItem('marli-fb-ask')); b.at = 0; localStorage.setItem('marli-fb-ask', JSON.stringify(b));
  for (let i = 0; i < 10; i++) assert.equal(F.askAfterRound('pesma'), null, 'nikad treći put');
});

test('greška do 2.5.88: dve stavke iz iste milisekunde — posle slanja prve, druga se brisala neposlata', async () => {
  const now = Date.now; Date.now = () => 1_800_000_000_000;
  try {
    navigator.onLine = false;
    await F.sendEvent({ step: 'a' }); await F.sendEvent({ step: 'b' });
    navigator.onLine = true;
    assert.equal(await F.flush(), 2);
    assert.deepEqual(sent.map((s) => s.body.step), ['a', 'b']);
    assert.ok(!('qid' in sent[0].body), 'oznaka reda ostaje na uređaju');
  } finally { Date.now = now; }
});
