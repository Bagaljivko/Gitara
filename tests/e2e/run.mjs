// MARLI browser testovi: node tests/e2e/run.mjs [--only ime,ime] [--built] [--base URL] [--list] [--jobs N] [--serial]
//   --built   testira kopiju kakva se objavljuje (isti koraci kao .github/workflows/deploy.yml: verzija u adresama + minify)
//   --base    testira već pokrenut server (npr. objavljenu stranicu)
//   --jobs N  broj radnika (podrazumevano 3, ili manje na slabijoj mašini); --serial = jedan po jedan (kao ranije)
// Paralelno: svaki radnik je svoj proces sa svojim Chromium-om; specifikacije se dele od najduže (po poslednjim vremenima).
// Specifikacije osetljive na vreme (export const serial = true) idu posle, same, jedna po jedna.
// Izveštaj: tests/e2e/last-report.txt. Pun prolaz izvornog koda upisuje i tests/e2e/timings.json (vremena) i
// tests/e2e/coverage-map.json (koje fajlove iz src/ svaka specifikacija učitava — za scripts/affected.mjs).
import { readdirSync, writeFileSync, mkdtempSync, cpSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { tmpdir, cpus } from 'node:os';
import { createServer } from 'node:http';
import { chromium, Fail } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const args = process.argv.slice(2);
const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const only = arg('--only') ? arg('--only').split(',') : null;
const WORKER = args.includes('--worker');
const TIMINGS = join(HERE, 'timings.json'), COVER = join(HERE, 'coverage-map.json');

// --- statički server (bez zavisnosti) ---
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.ico': 'image/x-icon' };
function serve(dir) {
  return new Promise((res) => {
    const srv = createServer((req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
      try { const buf = readFileSync(join(dir, p)); rsp.writeHead(200, { 'content-type': TYPES[p.slice(p.lastIndexOf('.'))] || 'application/octet-stream', 'cache-control': 'no-store' }); rsp.end(buf); }
      catch { rsp.writeHead(404); rsp.end('not found'); }
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
function buildCopy() {
  const out = mkdtempSync(join(tmpdir(), 'marli-built-'));
  for (const f of ['index.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', 'src', 'icons', 'screenshots', 'assets', 'vendor', 'fonts', 'courses']) cpSync(join(ROOT, f), join(out, f), { recursive: true });
  mkdirSync(join(out, 'docs'), { recursive: true }); cpSync(join(ROOT, 'docs/novosti'), join(out, 'docs/novosti'), { recursive: true });
  execSync(`node scripts/version-urls.mjs ${out}`, { cwd: ROOT, stdio: 'inherit' });
  execSync(`npx --yes esbuild@0.24.2 ${out}/src/*.js --minify --target=es2022 --format=esm --outdir=${out}/src --allow-overwrite --log-level=warning`, { cwd: ROOT, stdio: 'inherit', shell: '/bin/bash' });
  execSync(`npx --yes esbuild@0.24.2 ${out}/src/styles.css ${out}/src/practice.css ${out}/src/freeplay.css --minify --outdir=${out}/src --allow-overwrite --log-level=warning`, { cwd: ROOT, stdio: 'inherit', shell: '/bin/bash' });
  return out;
}

const FEEDBACK_URL = readFileSync(join(ROOT, 'src/feedback.js'), 'utf8').match(/FEEDBACK_URL = '([^']+)'/)[1]; // prava tabela — u testovima se presreće
const allSpecs = readdirSync(join(HERE, 'specs')).filter((f) => f.endsWith('.mjs')).sort().map((f) => f.replace('.mjs', ''));
if (args.includes('--list')) { for (const id of allSpecs) { const m = await import(pathToFileURL(join(HERE, 'specs', id + '.mjs'))); console.log(id.padEnd(22), (m.serial ? '[sam] ' : '') + m.name); } process.exit(0); }
const specs = WORKER ? arg('--specs').split(',').filter(Boolean) : allSpecs.filter((id) => !only || only.some((o) => id.includes(o)));

/** Jedna specifikacija u ovom procesu. Beleži i koje fajlove iz src/ su njene stranice učitale (za izbor testova po izmeni). */
async function runOne(browser, base, ver, id) {
  const m = await import(pathToFileURL(join(HERE, 'specs', id + '.mjs')));
  const files = new Set();
  const all = []; let over = false;
  // Prave Google skripte (tabela „MARLI utisci“, pomoćnici za prijavu) se u testovima nikad ne zovu: tabela dobija lažan
  // odgovor i svaki zahtev se beleži u ctx.sheet (specifikacija može da proveri šta je poslato), pomoćnici se prekidaju.
  // Ruta specifikacije na stranici ima prednost nad ovom (Playwright), pa specifikacije i dalje mogu da zadaju svoj odgovor.
  const sheet = [];
  const track = async (c) => {
    all.push(c);
    c.on('request', (r) => { try { const u = new URL(r.url()); if (u.origin === new URL(base).origin) files.add(u.pathname.replace(/^\//, '').replace(/\?.*$/, '')); } catch {} });
    await c.route(/^https:\/\/script\.google(usercontent)?\.com\//, (r) => {
      const u = r.request().url();
      if (u.startsWith(FEEDBACK_URL)) { sheet.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"test":true}' }); }
      return r.abort('blockedbyclient');
    });
    return c;
  };
  // isti Browser, samo newContext prijavljuje zahteve (specifikacije i lib.open zovu ctx.browser.newContext);
  // posle kraja (ili isteka vremena) specifikacija više ne može da otvori nov kontekst — ne radi dalje u pozadini
  const br = new Proxy(browser, { get: (t, k) => (k === 'newContext' ? async (...a) => { if (over) throw new Fail('specifikacija je završena (isteklo vreme)'); return track(await t.newContext(...a)); } : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
  const ctx = { browser: br, base, ver, root: ROOT, opened: [], note: [], sheet };
  const ts = Date.now(); let res = 'PASS', detail = '';
  try {
    await Promise.race([m.run(ctx), new Promise((_, rej) => setTimeout(() => rej(new Fail('vreme isteklo (' + (m.timeout || 240) + ' s)')), (m.timeout || 240) * 1000))]);
    for (const pg of ctx.opened.flatMap((c) => c.pages())) if (pg.errs && pg.errs.length && !m.allowErrors) throw new Fail('greške na stranici', pg.errs.slice(0, 5));
  } catch (e) { res = 'FAIL'; detail = (e.message || String(e)).split('\n')[0] + (e.detail !== undefined ? ' ' + JSON.stringify(e.detail).slice(0, 900) : ''); }
  // zatvori SVE kontekste specifikacije (i one van ctx.opened): posle isteka vremena njen kod staje na prvom sledećem koraku
  over = true; for (const c of new Set([...ctx.opened, ...all])) await c.close().catch(() => {});
  const ms = Date.now() - ts;
  return { id, res, ms, files: [...files].filter((f) => /^(src|courses|index\.html|sw\.js)/.test(f)).sort(), line: `${res} ${id} — ${m.name} (${(ms / 1000).toFixed(0)} s)${ctx.note.length ? ' · ' + ctx.note.join(' · ') : ''}${detail ? '\n     ' + detail : ''}` };
}

const ver = readFileSync(join(ROOT, 'src/version.js'), 'utf8').match(/APP_VERSION = '([\d.]+)'/)[1];

// --- radnik: pokreće dodeljene specifikacije, svaki rezultat kao jedan red „@@{json}“ za glavni proces ---
if (WORKER) {
  const browser = await chromium.launch();
  for (const id of specs) { const r = await runOne(browser, arg('--base'), ver, id); process.stdout.write('@@' + JSON.stringify(r) + '\n'); }
  await browser.close();
  process.exit(0);
}

// --- glavni proces ---
let srv = null, base = arg('--base');
const built = args.includes('--built');
if (!base) { const dir = built ? buildCopy() : ROOT; srv = await serve(dir); base = `http://127.0.0.1:${srv.address().port}/`; }
const jobs = args.includes('--serial') ? 1 : Math.max(1, Number(arg('--jobs')) || Math.min(3, Math.max(1, cpus().length - 1)));
const isSerial = async (id) => !!(await import(pathToFileURL(join(HERE, 'specs', id + '.mjs')))).serial;
const serialIds = [], parIds = [];
for (const id of specs) (jobs > 1 && !(await isSerial(id)) ? parIds : serialIds).push(id);

const lines = []; const results = []; const t0 = Date.now();
const log = (s) => { lines.push(s); console.log(s); };
log(`MARLI ${ver} — e2e ${new Date().toISOString()} — ${base}${built ? ' (objavljena kopija)' : ''} — ${jobs > 1 ? `${jobs} radnika, ${parIds.length} paralelno + ${serialIds.length} samo` : 'jedan po jedan'}`);
const done = (r) => { results.push(r); log(r.line); };

if (parIds.length) {
  // podela: od najduže (poslednja vremena) na radnika sa najmanje posla
  let tm = {}; try { tm = JSON.parse(readFileSync(TIMINGS, 'utf8')); } catch {}
  const buckets = Array.from({ length: Math.min(jobs, parIds.length) }, () => ({ ms: 0, ids: [] }));
  for (const id of [...parIds].sort((a, b) => (tm[b] || 30000) - (tm[a] || 30000))) { const w = buckets.reduce((x, y) => (y.ms < x.ms ? y : x)); w.ids.push(id); w.ms += tm[id] || 30000; }
  await Promise.all(buckets.map((b) => new Promise((resolve) => {
    const ch = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', '--base', base, '--specs', b.ids.join(','), ...(args.includes('--approve-tuner') ? ['--approve-tuner'] : [])], { cwd: ROOT, env: process.env, stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = ''; const seen = new Set();
    ch.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l.startsWith('@@')) { const r = JSON.parse(l.slice(2)); seen.add(r.id); done(r); } else if (l.trim()) console.log('  ' + l); } });
    // radnik je pao (npr. Chromium) — šta nije stiglo da se izvrši je FAIL, ne preskočeno
    ch.on('close', (code) => { for (const id of b.ids) if (!seen.has(id)) done({ id, res: 'FAIL', ms: 0, files: [], line: `FAIL ${id} — radnik se prekinuo (kod ${code}) pre ove specifikacije` }); resolve(); });
  })));
}
if (serialIds.length) {
  const browser = await chromium.launch();
  for (const id of serialIds) done(await runOne(browser, base, ver, id));
  await browser.close();
}

const pass = results.filter((r) => r.res === 'PASS').length, fail = results.length - pass;
log(`DONE ${pass} PASS, ${fail} FAIL, ${((Date.now() - t0) / 60000).toFixed(1)} min (zbir vremena specifikacija ${(results.reduce((a, r) => a + r.ms, 0) / 60000).toFixed(1)} min)`);
if (fail) log('NEUSPELO: ' + results.filter((r) => r.res !== 'PASS').map((r) => r.id).join(', '));
writeFileSync(join(HERE, 'last-report.txt'), lines.join('\n') + '\n');
// vremena i mapa fajlova: samo iz punog prolaza izvornog koda (isti fajlovi kao u src/, bez filtera)
if (!built && !arg('--base') && !only && !fail) {
  const tm = {}; for (const r of results) tm[r.id] = r.ms;
  writeFileSync(TIMINGS, JSON.stringify(tm, null, 0).replace(/,"/g, ',\n"') + '\n');
  const cov = {}; for (const r of results) cov[r.id] = r.files;
  writeFileSync(COVER, JSON.stringify(cov, null, 1) + '\n');
}
srv?.close();
process.exit(fail ? 1 : 0);
