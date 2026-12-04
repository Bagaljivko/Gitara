// Paralelni browser testovi moraju da budu izolovani (CLAUDE.md, „Testovi“): bez fiksnih portova, bez zajedničkog
// profila pregledača, bez fiksnih putanja fajlova koje bi dve specifikacije pisale u isto vreme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const E2E = join(dirname(fileURLToPath(import.meta.url)), 'e2e');
const specs = readdirSync(join(E2E, 'specs')).filter((f) => f.endsWith('.mjs'));
const files = [...specs.map((f) => ['specs/' + f, readFileSync(join(E2E, 'specs', f), 'utf8')]), ['lib.mjs', readFileSync(join(E2E, 'lib.mjs'), 'utf8')], ['run.mjs', readFileSync(join(E2E, 'run.mjs'), 'utf8')]];
// Jedini dozvoljeni upisi u fajl iz specifikacije: obnova otiska štimera (samo uz --approve-tuner) i debug izlaz (env)
const WRITE_OK = { 'specs/02-tuner-guard.mjs': 1, 'specs/59-migration.mjs': 1 };

test('nema fiksnih portova: server i adrese uvek iz ctx.base / listen(0)', () => {
  for (const [f, t] of files) {
    assert.doesNotMatch(t, /\.listen\(\s*[1-9]\d*/, `${f}: listen na fiksnom portu`);
    assert.doesNotMatch(t, /(localhost|127\.0\.0\.1):\d{2,5}/, `${f}: fiksna adresa sa portom`);
  }
});

test('nema zajedničkog profila pregledača', () => {
  for (const [f, t] of files) assert.doesNotMatch(t, /launchPersistentContext|userDataDir/, `${f}: deljeni profil`);
});

test('slike ekrana: svaka specifikacija piše pod svojim imenom, bez ugrađenih putanja', () => {
  for (const f of specs) {
    const t = readFileSync(join(E2E, 'specs', f), 'utf8'), id = f.replace('.mjs', '');
    const shot = t.match(/const SHOT = (.*)/);
    if (shot) assert.ok(shot[1].includes(`MARLI_SHOTS + '${id}-'`), `${f}: SHOT mora da ima ime specifikacije ('${id}-')`);
    for (const m of t.matchAll(/screenshot\(\{\s*path:\s*([^})]*)/g)) {
      const p = m[1];
      assert.ok(/^`?\$?\{?SHOT|^SHOT/.test(p.trim()) || p.includes(`'${id}-`), `${f}: putanja slike bez imena specifikacije: ${p.slice(0, 80)}`);
    }
    assert.doesNotMatch(t, /['"`]\/tmp\//, `${f}: ugrađena /tmp putanja`);
  }
});

test('specifikacije ne upisuju fajlove (osim dozvoljenih izuzetaka)', () => {
  for (const f of specs) {
    const t = readFileSync(join(E2E, 'specs', f), 'utf8');
    if (WRITE_OK['specs/' + f]) continue;
    assert.doesNotMatch(t, /writeFileSync|appendFileSync|createWriteStream/, `${f}: upis u fajl iz specifikacije`);
  }
});
