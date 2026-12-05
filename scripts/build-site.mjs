// Objavljena kopija aplikacije: jedno mesto za korake objave (GitHub Pages, Cloudflare Pages i testovi --built).
// Kopira fajlove aplikacije, upisuje verziju u adrese fajlova i smanjuje JS/CSS; izvorni kod ostaje čitljiv.
//   node scripts/build-site.mjs [izlaz]   (podrazumevano _site)
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const FILES = ['index.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', '.nojekyll', 'src', 'icons', 'screenshots', 'assets', 'vendor', 'fonts', 'courses', 'docs/novosti', 'docs/vodic'];

export function buildSite(out) {
  out = resolve(ROOT, out);
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  for (const f of FILES) cpSync(join(ROOT, f), join(out, f), { recursive: true });
  const run = (c) => execSync(c, { cwd: ROOT, stdio: 'inherit', shell: '/bin/bash' });
  run(`node scripts/version-urls.mjs ${out}`);
  run(`npx --yes esbuild@0.24.2 ${out}/src/*.js --minify --target=es2022 --format=esm --outdir=${out}/src --allow-overwrite --log-level=warning`);
  run(`npx --yes esbuild@0.24.2 ${out}/src/styles.css ${out}/src/practice.css ${out}/src/freeplay.css --minify --outdir=${out}/src --allow-overwrite --log-level=warning`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildSite(process.argv[2] || '_site');
