// Ceo paket pre spajanja u main (i pri izdanju). Jedna komanda, redom, nikad dva pokretanja odjednom:
//   node scripts/verify.mjs            provera + jedinični + browser (paralelno)
//   node scripts/verify.mjs --release  … + objavljena kopija (--built), jednom, pri izdanju
// Zaključavanje (tests/.verify.lock): drugo pokretanje odbija dok prvo radi. Ako se neki fajl promeni tokom rada → NEUSPEH
// („počni ispočetka“), jer rezultat više ne važi za ono što bi se objavilo. Kraj: jedan red — verzija · rezultat · vreme.
import { readFileSync, writeFileSync, existsSync, unlinkSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RELEASE = process.argv.includes('--release');
const LOCK = join(ROOT, 'tests/.verify.lock');
const t0 = Date.now();
const say = (s) => console.log(`[verify] ${s}`);
const fail = (s) => { say('NEUSPEH: ' + s); cleanup(); process.exit(1); };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
function cleanup() { try { if (JSON.parse(readFileSync(LOCK, 'utf8')).pid === process.pid) unlinkSync(LOCK); } catch {} }

// --- zaključavanje ---
if (existsSync(LOCK)) {
  let l = {}; try { l = JSON.parse(readFileSync(LOCK, 'utf8')); } catch {}
  if (l.pid && alive(l.pid)) { say(`već radi (pid ${l.pid}, od ${l.at}) — nikad dva pokretanja odjednom`); process.exit(2); }
}
writeFileSync(LOCK, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
process.on('SIGINT', () => { cleanup(); process.exit(130); });
process.on('SIGTERM', () => { cleanup(); process.exit(143); });

// --- otisak stabla: svi praćeni i novi fajlovi (bez izlaza testova) ---
const OUT = /^tests\/(\.verify\.lock|e2e\/(last-report\.txt|timings\.json|coverage-map\.json|shots\/))/;
function treeHash() {
  const files = execSync('git ls-files -co --exclude-standard', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !OUT.test(f)).sort();
  const h = createHash('sha256');
  for (const f of files) { h.update(f + '\0'); try { h.update(readFileSync(join(ROOT, f))); } catch { h.update('-'); } }
  return h.digest('hex').slice(0, 16);
}
const tree0 = treeHash();

// --- provera pre testova: sintaksa i verzija ---
const ver = readFileSync(join(ROOT, 'src/version.js'), 'utf8').match(/APP_VERSION = '([\d.]+)'/)?.[1];
if (!ver) fail('src/version.js bez APP_VERSION');
const wn = readFileSync(join(ROOT, 'src/whatsnew.js'), 'utf8').match(/NOTES = \[\s*\{ v: '([\d.]+)'/)?.[1];
if (wn !== ver) fail(`verzija ${ver}, a prvo „Šta je novo“ je ${wn} (src/whatsnew.js)`);
if (!readFileSync(join(ROOT, 'docs/novosti/index.html'), 'utf8').includes(`id="v${ver}"`)) fail(`docs/novosti/index.html nema odeljak id="v${ver}"`);
const js = [...readdirSync(join(ROOT, 'src')).filter((f) => f.endsWith('.js')).map((f) => 'src/' + f), ...readdirSync(join(ROOT, 'scripts')).filter((f) => /\.m?js$/.test(f)).map((f) => 'scripts/' + f), 'sw.js'];
for (const f of js) { const r = spawnSync(process.execPath, ['--check', f], { cwd: ROOT, encoding: 'utf8' }); if (r.status) fail(`sintaksa: ${f}\n${r.stderr.split('\n').slice(0, 5).join('\n')}`); }
say(`provera OK · ${ver} · ${js.length} fajlova · stablo ${tree0}`);

// --- testovi, redom ---
const steps = [['jedinični', ['--test', ...readdirSync(join(ROOT, 'tests')).filter((f) => f.endsWith('.test.mjs')).sort().map((f) => 'tests/' + f)]], ['browser', ['tests/e2e/run.mjs']]];
if (RELEASE) steps.push(['objavljena kopija', ['tests/e2e/run.mjs', '--built']]);
const times = [];
for (const [name, a] of steps) {
  const ts = Date.now(); say(`${name}…`);
  const r = spawnSync(process.execPath, a, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, MARLI_VERIFY: '1' } });
  times.push(`${name} ${((Date.now() - ts) / 60000).toFixed(1)} min`);
  if (r.status !== 0) fail(`${name} (kod ${r.status}) · ${times.join(' · ')}`);
  if (treeHash() !== tree0) fail(`fajl se promenio tokom „${name}“ — rezultat ne važi, pokreni ispočetka`);
}
cleanup();
say(`${ver} · SVE ZELENO${RELEASE ? ' (sa objavljenom kopijom)' : ''} · ${times.join(' · ')} · ukupno ${((Date.now() - t0) / 60000).toFixed(1)} min · stablo ${tree0}`);
