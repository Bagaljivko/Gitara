// Koje testove pokrenuti za ovu izmenu (tokom rada; pre spajanja u main i izdanja uvek ide CEO paket — scripts/verify.mjs).
//   node scripts/affected.mjs                 izmene u odnosu na origin/main + neprijavljene izmene
//   node scripts/affected.mjs src/tuner.js …   zadati fajlovi
//   node scripts/affected.mjs --run            i pokreni izabrane (jedinične, pa browser)
// Jedinični testovi: po uvozima (test → modul → modul …). Browser testovi: po tests/e2e/coverage-map.json (koje fajlove
// svaka specifikacija učitava — upisuje ga pun prolaz `node tests/e2e/run.mjs`) i po ručnoj mapi ispod (fajlovi koje
// specifikacija čita iz Node-a). Zajednički fajl, nepoznat fajl ili nema mape → SVE. Ispisuje šta je izabrano i zašto.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const RUN = args.includes('--run');
const sh = (c) => { try { return execSync(c, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };

// --- izmenjeni fajlovi ---
let changed = args.filter((a) => !a.startsWith('--'));
if (!changed.length) {
  const mb = sh('git merge-base HEAD origin/main') || 'HEAD';
  changed = [...new Set([...sh(`git diff --name-only ${mb}`).split('\n'), ...sh('git ls-files --others --exclude-standard').split('\n')].filter(Boolean))];
}
changed = changed.map((f) => relative(ROOT, resolve(ROOT, f)));

// Zajednički kod: izmena bilo čega ovde pokreće sve (učitava ga skoro svaka specifikacija ili ceo test alat).
export const SHARED = [
  'index.html', 'sw.js', 'manifest.webmanifest', 'package.json', 'src/styles.css', 'src/main.js', 'src/ui.js', 'src/db.js',
  'src/i18n.js', 'src/i18n-en.js', 'src/naming.js', 'src/version.js', 'src/music.js', 'src/synth.js', 'src/wakelock.js',
  'src/syncClock.js', 'src/sync.js', 'src/syncEngine.js', 'src/syncDrive.js', 'src/syncRunner.js', 'src/syncLocal.js',
  'src/drive.js', 'src/driveGate.js', 'src/backups.js', 'src/teach.js',
  'tests/e2e/lib.mjs', 'tests/e2e/run.mjs', 'tests/sim/driveSim.mjs', 'scripts/affected.mjs', 'scripts/verify.mjs',
  'scripts/version-urls.mjs', 'scripts/update-sw.mjs', '.github/workflows/deploy.yml',
];
const isShared = (f) => SHARED.includes(f) || f.startsWith('tests/helpers/');
// Fajlovi koje specifikacija čita iz Node-a (mapa po zahtevima ih ne vidi)
let tunerFiles = []; try { tunerFiles = Object.keys(JSON.parse(readFileSync(join(ROOT, 'tests/e2e/tuner-files.json'), 'utf8'))); } catch {}
const HARD = {
  '02-tuner-guard': (f) => tunerFiles.includes(f) || f === 'tests/e2e/tuner-files.json',
  '03-release': (f) => /^(src\/(version|whatsnew|i18n|i18n-en|practiceText|tabText)\.js|sw\.js|docs\/novosti\/)/.test(f),
  '59-migration': (f) => f.startsWith('tests/sim/') || /^src\/(migrate|migLinks|oldAuth)\.js$/.test(f),
  '65-': (f) => f.startsWith('tests/sim/'), '66-': (f) => f.startsWith('tests/sim/'),
};
// Ne utiču na testove
const IGNORE = (f) => /^(ROADMAP\.md|README\.md|CLAUDE\.md|\.claude\/|\.github\/workflows\/nightly\.yml|docs\/(?!novosti\/)|monetisation\/|tests\/e2e\/(timings|coverage-map)\.json|tests\/e2e\/README\.md)/.test(f) || !existsSync(join(ROOT, f)) && !/^src\//.test(f);

// --- jedinični testovi: graf uvoza ---
const IMP = /(?:import|export)\s[^'"`]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g;
const depsCache = new Map();
function deps(file) {
  if (depsCache.has(file)) return depsCache.get(file);
  const out = new Set(); depsCache.set(file, out);
  let txt = ''; try { txt = readFileSync(join(ROOT, file), 'utf8'); } catch { return out; }
  for (const m of txt.matchAll(IMP)) { const s = m[1] || m[2] || m[3]; if (!s || !s.startsWith('.')) continue; const r = relative(ROOT, resolve(ROOT, dirname(file), s)); if (existsSync(join(ROOT, r)) && statSync(join(ROOT, r)).isFile()) out.add(r); }
  // testovi koji učitavaju fajlove iz src/ po imenu (readFileSync / fetch) — računaj i njih
  for (const m of txt.matchAll(/['"`](?:\.\.\/)*(src\/[\w./-]+\.(?:js|json|css))['"`]/g)) if (existsSync(join(ROOT, m[1]))) out.add(m[1]);
  return out;
}
function closure(file) { const seen = new Set(), st = [file]; while (st.length) { const f = st.pop(); for (const d of deps(f)) if (!seen.has(d)) { seen.add(d); st.push(d); } } return seen; }
const unitAll = readdirSync(join(ROOT, 'tests')).filter((f) => f.endsWith('.test.mjs')).map((f) => 'tests/' + f);
// ovi skeniraju ceo src/ (readdirSync) — brzi su, idu uvek
const unitAlways = unitAll.filter((f) => /readdirSync\([^)]*src/.test(readFileSync(join(ROOT, f), 'utf8')));

// --- browser testovi ---
const specAll = readdirSync(join(ROOT, 'tests/e2e/specs')).filter((f) => f.endsWith('.mjs')).map((f) => f.replace('.mjs', ''));
let cov = null; try { cov = JSON.parse(readFileSync(join(ROOT, 'tests/e2e/coverage-map.json'), 'utf8')); } catch {}
const why = [];
// Zastarela mapa: komit mape stariji od poslednjeg komita koji je menjao src/ (ili index.html, sw.js, courses/) → mapa se ne koristi
const tMap = Number(sh('git log -1 --format=%ct -- tests/e2e/coverage-map.json')) || 0;
const tSrc = Number(sh('git log -1 --format=%ct -- src index.html sw.js courses')) || 0;
if (cov && tMap < tSrc) { cov = null; why.push('mapa pokrivenosti je starija od poslednje izmene src/ (pun prolaz je obnavlja) → browser: po pravilima bez mape'); }

const relevant = changed.filter((f) => !IGNORE(f));
let unit = new Set(), spec = new Set(), all = false;
if (!relevant.length) why.push('nema izmena koje utiču na testove' + (changed.length ? ` (${changed.length} fajl(ova): dokumentacija i sl.)` : ''));
for (const f of relevant) {
  if (isShared(f)) { all = true; why.push(`${f} → zajednički kod → SVE`); continue; }
  if (/^tests\/[^/]+\.test\.mjs$/.test(f)) { unit.add(f); why.push(`${f} → sam test`); continue; }
  const sm = f.match(/^tests\/e2e\/specs\/(.+)\.mjs$/); if (sm) { spec.add(sm[1]); why.push(`${f} → sama specifikacija`); continue; }
  const us = unitAll.filter((t) => closure(t).has(f)); us.forEach((t) => unit.add(t));
  let ss = [];
  if (cov) ss = specAll.filter((s) => (cov[s] || []).includes(f));
  ss.push(...specAll.filter((s) => Object.entries(HARD).some(([k, fn]) => s.startsWith(k) && fn(f))));
  ss = [...new Set(ss)]; ss.forEach((s) => spec.add(s));
  const inMap = cov && Object.values(cov).some((l) => l.includes(f));
  if (/^src\//.test(f) && !inMap && !ss.length) {
    // nepoznat fajl (nov, ili mapa zastarela / još ne postoji) — browser testovi: sve
    specAll.forEach((s) => spec.add(s));
    why.push(`${f} → ${cov ? 'nije u mapi pokrivenosti' : 'nema mape pokrivenosti (pokreni pun browser prolaz jednom)'} → svi browser testovi${us.length ? `, jedinični: ${us.length}` : ''}`);
  } else why.push(`${f} → jedinični: ${us.length ? us.map((t) => t.slice(6, -9)).join(', ') : '–'} · browser: ${ss.length ? ss.join(', ') : '–'}`);
}
if (all) { unit = new Set(unitAll); spec = new Set(specAll); }
else if (unit.size || spec.size) unitAlways.forEach((t) => unit.add(t));

console.log(`Izmenjeno: ${changed.length} fajl(ova)`);
for (const w of why) console.log('  ' + w);
console.log(`Izabrano: jedinični ${unit.size}/${unitAll.length}, browser ${spec.size}/${specAll.length}${all ? ' (SVE)' : ''}`);
if (unit.size) console.log('  jedinični: ' + [...unit].map((t) => t.slice(6, -9)).sort().join(' '));
if (spec.size && !all) console.log('  browser:   ' + [...spec].sort().join(' '));
console.log('Podsetnik: pre spajanja u main i izdanja — ceo paket (node scripts/verify.mjs).');

if (RUN) {
  let ok = true;
  if (unit.size) ok = spawnSync(process.execPath, ['--test', ...[...unit].sort()], { cwd: ROOT, stdio: 'inherit' }).status === 0 && ok;
  if (ok && spec.size) ok = spawnSync(process.execPath, ['tests/e2e/run.mjs', ...(all ? [] : ['--only', [...spec].sort().join(',')])], { cwd: ROOT, stdio: 'inherit' }).status === 0 && ok;
  process.exit(ok ? 0 : 1);
}
