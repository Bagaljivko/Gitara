// v2.5.74 (agent marli-sinhronizacija): link podeljen sa jednog uređaja ne sme da obriše dnevno čišćenje na DRUGOM uređaju
// istog naloga (spisak podeljenog je po uređaju). Čišćenje briše samo fajlove koje je taj uređaj sam napravio.
import { readFileSync } from 'node:fs';
import { open, expect, eq } from '../lib.mjs';
import { createSim, installSim } from '../../sim/driveSim.mjs';
export const name = 'Deljenje sa dva uređaja: čišćenje na jednom ne briše linkove drugog';
export const timeout = 120;
const rd = (root, p, k) => (new RegExp(`${k}\\s*=\\s*'([^']*)'`).exec(readFileSync(new URL(p, root), 'utf8')) || [])[1];

export async function run(ctx) {
  const root = new URL('file://' + ctx.root.replace(/\/?$/, '/'));
  const NEW = { client: rd(root, 'src/drive.js', 'CLIENT_ID'), key: rd(root, 'src/shareConfig.js', 'SHARE_API_KEY'), helper: rd(root, 'src/shareConfig.js', 'TOKEN_HELPER') };
  const sim = createSim({ projects: { NEW: { apis: ['drive', 'youtube'] } }, clients: { [NEW.client]: { project: 'NEW' } }, keys: { [NEW.key]: { project: 'NEW', apis: ['drive', 'youtube'] } }, helpers: { [NEW.helper]: { client: NEW.client } } });
  const EMAIL = 'mile@x.test'; sim.addUser(EMAIL);
  const device = async () => {
    const p = await open(ctx, 'phone');
    await installSim(sim, p.context(), sim.device({ accounts: [EMAIL] }), { initScript: true });
    await p.goto(ctx.base + '#/pesme'); await p.waitForTimeout(600);
    return p;
  };
  const share = (p, title) => p.evaluate(async (title) => {
    const db = await import('./src/db.js'); const S = await import('./src/shareService.js');
    await (await import('./src/sync.js')).connectSync();
    const s = await db.songs.save({ title, artist: 'A', sections: [{ name: 'S', lines: [{ text: 'tekst ' + title, chords: [{ chord: 'G', position: 0 }] }] }] });
    const r = await Promise.race([S.publishOnly(S.songItem(s)), new Promise((r) => setTimeout(() => r({ timeout: document.body.innerText.slice(-300) }), 20000))]);
    return r && (r.fileId || r);
  }, title);
  const A = await device(), B = await device();
  const fa = await share(A, 'Sa telefona');
  const fb = await share(B, 'Sa računara');
  expect(typeof fa === 'string' && typeof fb === 'string' && fa !== fb, 'deljenje nije uspelo', { fa, fb, ea: A.errs, eb: B.errs });
  const pub = (id) => sim.listFiles({ owner: EMAIL, project: 'NEW' }).some((f) => f.id === id);
  expect(pub(fa) && pub(fb), 'fajlovi nisu na Drive-u');
  // sutradan: uređaj B čisti „siročiće“ (fajlovi stariji od 10 min koje ne poznaje)
  const n = await B.evaluate(async () => {
    const RealNow = Date.now; Date.now = () => RealNow() + 20 * 60000; // 20 min kasnije: fajlovi više nisu „upravo napravljeni“
    try { localStorage.removeItem('marli-last-orphans'); return await (await import('./src/shareService.js')).cleanupOrphans(); } finally { Date.now = RealNow; }
  });
  expect(pub(fa), 'čišćenje na drugom uređaju obrisalo je link sa prvog', { n });
  expect(pub(fb), 'čišćenje je obrisalo sopstveni važeći link');
  // sopstveni prekinuti fajl (bez zapisa) se i dalje čisti
  await B.evaluate(async (fb) => { const db = await import('./src/db.js'); const l = (await db.settings.get('shares', [])) || []; await db.settings.set('shares', l.filter((r) => r.fileId !== fb)); }, fb);
  const n2 = await B.evaluate(async () => {
    const RealNow = Date.now; Date.now = () => RealNow() + 20 * 60000;
    try { localStorage.removeItem('marli-last-orphans'); return await (await import('./src/shareService.js')).cleanupOrphans(); } finally { Date.now = RealNow; }
  });
  eq(n2, 1, 'sopstveni fajl bez zapisa nije očišćen');
  expect(pub(fa) && !pub(fb), 'posle drugog čišćenja', { a: pub(fa), b: pub(fb) });
  await A.close(); await B.close();
}
