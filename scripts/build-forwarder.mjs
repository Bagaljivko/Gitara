// Stara adresa posle dana prelaska (javni repozitorijum „Gitara“): ista stranica za prelazak (predaja.html) kao
// index.html i 404.html (svaki stari link → isto mesto na novoj adresi), stranica privatnosti (Google prozor za
// prijavu je traži), service worker koji uklanja stari, i ništa od koda aplikacije.
// Upotreba: node scripts/build-forwarder.mjs <folder>
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export function buildForwarder(out) {
  out = resolve(ROOT, out);
  rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'src'), { recursive: true }); mkdirSync(join(out, 'icons'), { recursive: true });
  cpSync(join(ROOT, 'tools/forwarder'), out, { recursive: true });
  const page = readFileSync(join(ROOT, 'predaja.html'), 'utf8');
  for (const f of ['index.html', '404.html', 'predaja.html']) writeFileSync(join(out, f), page);
  cpSync(join(ROOT, 'privacy.html'), join(out, 'privacy.html'));
  writeFileSync(join(out, '.nojekyll'), '');
  for (const f of ['marli-192.png', 'icon-192.png', 'favicon-32.png', 'marli-apple-touch-180.png']) cpSync(join(ROOT, 'icons', f), join(out, 'icons', f));
  const run = (c) => execSync(c, { cwd: ROOT, stdio: 'inherit', shell: '/bin/bash' });
  run(`npx --yes esbuild@0.24.2 src/handoff.js --minify --target=es2022 --format=esm --outfile=${out}/src/handoff.js --log-level=warning`);
  run(`npx --yes esbuild@0.24.2 src/styles.css --minify --outfile=${out}/src/styles.css --log-level=warning`);
  return out;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildForwarder(process.argv[2] || '_forwarder');
