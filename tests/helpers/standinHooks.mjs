// Zamene modula za jedinične testove (Node module hooks): kad modul iz src/ uveze './db.js', './drive.js'… dobija
// lažnu verziju iz tests/helpers/standins/ (u memoriji, bez IndexedDB, mreže i prozora). Test uveze istu lažnu
// verziju (isti URL = isti primerak) i njome postavlja stanje i čita šta se desilo.
// Upotreba: import { useStandins } from './helpers/standins.mjs'; useStandins(['db.js', 'drive.js']); pa dinamički import('../src/x.js').
let names = new Set();
export async function initialize(data) { names = new Set(data.names); }
export async function resolve(spec, ctx, next) {
  const base = spec.startsWith('./') ? spec.slice(2) : null;
  if (base && names.has(base) && ctx.parentURL && /\/src\/[^/]+\.js$/.test(ctx.parentURL)) return { url: new URL('./standins/' + base, import.meta.url).href, shortCircuit: true };
  return next(spec, ctx);
}
