// v2.5.89: dijagnostika i utisci nikad ne nose ključ ni token. Podmetnut Gemini ključ (u podešavanjima), ključ i token u
// zabeleženim greškama (rana zaštita u index.html i zapis iz aplikacije) i imejl u greškama → ništa od toga ne sme da bude
// u onome što ode u tabelu. Prava tabela se ne zove: run.mjs presreće svaki zahtev ka Google skriptama (ctx.sheet).
import { open, boot, expect } from '../lib.mjs';
export const name = 'Dijagnostika: podmetnut ključ i token se nikad ne šalju (tabela presretnuta)';
export const timeout = 90;
export const allowErrors = true; // greška sa ključem se baca namerno

const KEY = 'AIzaSyD' + 'PLANTEDtestKEY0123456789abcdefgh'; // 39 znakova, kao pravi ključ
const KEY2 = 'AQ.Ab8RN6' + 'PLANTEDnewFORMkey0123456789';
const TOKEN = 'ya29.a0' + 'PLANTEDaccessTOKENxyz0123456789';
const MAIL = 'podmetnut.ucenik@example.com';

export async function run(ctx) {
  const p = await open(ctx, 'phone'); await boot(p, ctx, '#/podesavanja');
  await p.evaluate(async ({ KEY, KEY2, TOKEN, MAIL }) => {
    const { settings } = await import('./src/db.js'); await settings.set('geminiKey', KEY);
    const { logDiag } = await import('./src/diagLog.js');
    logDiag('sync', `zahtev ?key=${KEY2}&alt=json Bearer ${TOKEN} za ${MAIL}`);
    setTimeout(() => { throw new Error(`pukao ${KEY} ${TOKEN}`); }, 0); // ide kroz ranu zaštitu u index.html
  }, { KEY, KEY2, TOKEN, MAIL });
  await p.waitForTimeout(300);
  const stored = await p.evaluate(() => localStorage.getItem('gitara-diag') || '');
  for (const s of [KEY, KEY2, TOKEN, MAIL]) expect(!stored.includes(s), 'zapis na uređaju ne sme da sadrži ' + s.slice(0, 8) + '…', stored.slice(-400));
  expect(/pukao AIza…/.test(stored), 'greška je zabeležena (maskirana)', stored.slice(-400));

  // zapis iz starije verzije (pre maskiranja) — izveštaj ga maskira pri slanju
  await p.evaluate(({ KEY2, MAIL }) => { const L = JSON.parse(localStorage.getItem('gitara-diag') || '[]'); L.push({ t: Date.now(), k: 'google', m: `stari zapis ${KEY2} ${MAIL}` }); localStorage.setItem('gitara-diag', JSON.stringify(L)); }, { KEY2, MAIL });
  // 1) „Pošalji dijagnostiku“ → prozor: beleška (nije obavezna), izveštaj sklopljen ispod, „Pošalji“
  const n0 = ctx.sheet.length;
  await p.click('[data-open="diag"]'); await p.waitForTimeout(300);
  await p.click('#diagSend'); await p.waitForSelector('.modal #diagNote');
  expect(!(await p.locator('.modal details').evaluate((d) => d.open)), 'izveštaj je sklopljen dok se ne otvori');
  expect(ctx.sheet.length === n0, 'ništa nije poslato pre „Pošalji“');
  await p.fill('#diagNote', 'skeniranje stalo na 90%');
  await p.click('.modal .btn.primary');
  // sačekaj da dijagnostika stigne: u objavljenoj kopiji aplikacija uvozi feedback.js sa ?v=…, pa bi uvoz iz testa
  // (druga kopija modula) poslao red dok je prvo slanje još u toku
  for (let i = 0; i < 30 && ctx.sheet.length < n0 + 1; i++) await p.waitForTimeout(200);
  // 2) utisak sa tehničkim izveštajem
  await p.evaluate(() => import('./src/feedback.js').then((m) => m.sendFeedback({ type: 'idea', text: 'test', screen: 'test', tech: true })));
  for (let i = 0; i < 30 && ctx.sheet.length < n0 + 2; i++) await p.waitForTimeout(200);
  const sent = ctx.sheet.slice(n0);
  expect(sent.length >= 2, 'dijagnostika i utisak su stigli do (lažne) tabele', sent.length);
  const kinds = sent.map((b) => { try { return JSON.parse(b).kind; } catch { return '?'; } });
  expect(kinds.includes('diag') && kinds.includes('feedback'), 'vrste poslatog', kinds);
  for (const b of sent) for (const s of [KEY, KEY2, TOKEN, KEY.slice(-4) + '"', MAIL]) expect(!b.includes(s), 'poslato ne sme da sadrži ' + s.slice(0, 8) + '…', b.slice(0, 300));
  const dg = JSON.parse(sent.find((b) => JSON.parse(b).kind === 'diag')), rep = dg.report;
  expect(dg.note === 'skeniranje stalo na 90%', 'beleška je poslata uz dijagnostiku', dg.note);
  expect(/ključ: ispravan oblik/.test(rep) && !/završava se na/.test(rep), 'u izveštaju samo oblik ključa, bez poslednja 4 znaka', rep.slice(0, 600));
  expect(p.errs.every((e) => /pukao/.test(e)), 'nema drugih grešaka na stranici', p.errs);
  await p.close();
}
