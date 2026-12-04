// Vidi standinHooks.mjs. Postavlja i najmanji „pregledač“ (localStorage, navigator, document) za module iz src/.
import { register } from 'node:module';

export function useStandins(names) {
  register('./standinHooks.mjs', import.meta.url, { data: { names } });
  browserGlobals();
}

export function memStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() };
}
export function browserGlobals() {
  globalThis.window ??= globalThis;
  globalThis.localStorage ??= memStorage();
  if (!globalThis.navigator || !('onLine' in globalThis.navigator)) Object.defineProperty(globalThis, 'navigator', { value: { language: 'sr', onLine: true, userAgent: 'node-test' }, configurable: true });
  globalThis.document ??= { hidden: false, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), body: { classList: { add() {}, remove() {}, toggle() {} } } };
  globalThis.location ??= { hash: '', reload() {} };
}
