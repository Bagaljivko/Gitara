// Najmanji IndexedDB u memoriji — tačno ono što koriste src/db.js i src/syncLocal.js (prodavnice sa keyPath ili
// spoljnim ključem, autoIncrement, jedan indeks, get/put/add/delete/getAll/getAllKeys/count/clear, transakcija sa
// oncomplete posle svih zahteva, i onih iz povratnih poziva). Rezultati stižu asinhrono, kao u pregledaču.
// installFakeIdb() postavlja globalThis.indexedDB; fakeIdbReset() prazni sve prodavnice (između testova).
const dbs = new Map();
const cmp = (a, b) => (typeof a === typeof b ? (a < b ? -1 : a > b ? 1 : 0) : typeof a === 'number' ? -1 : 1);
const clone = (v) => (v === undefined ? undefined : structuredClone(v));

class Store {
  constructor(name, { keyPath = null, autoIncrement = false } = {}) { Object.assign(this, { name, keyPath, autoIncrement, rows: new Map(), seq: 0, indexes: {} }); }
  key(v, k) { if (k !== undefined) return k; if (this.keyPath) { if (v[this.keyPath] === undefined && this.autoIncrement) v[this.keyPath] = ++this.seq; return v[this.keyPath]; } if (this.autoIncrement) return ++this.seq; throw new Error('DataError: no key'); }
  sorted() { return [...this.rows.entries()].sort((a, b) => cmp(a[0], b[0])); }
}
class ObjectStoreHandle {
  constructor(tx, st) { this.tx = tx; this.st = st; }
  get keyPath() { return this.st.keyPath; } // v2.5.90: handoff.js (upis sa ili bez spoljnog ključa)
  createIndex(name, path) { this.st.indexes[name] = path; return {}; }
  index(name) { const path = this.st.indexes[name]; const all = () => this.st.sorted().filter(([, v]) => v && v[path] !== undefined);
    return { getAll: (q) => this.tx.req(() => all().filter(([, v]) => q === undefined || v[path] === q).map(([, v]) => clone(v))),
      getAllKeys: (q) => this.tx.req(() => all().filter(([, v]) => q === undefined || v[path] === q).map(([k]) => k)) }; }
  get(k) { return this.tx.req(() => clone(this.st.rows.get(k))); }
  put(v, k) { const val = clone(v); return this.tx.req(() => { const key = this.st.key(val, k); this.st.rows.set(key, val); return key; }, true); }
  add(v, k) { return this.put(v, k); }
  delete(k) { return this.tx.req(() => { this.st.rows.delete(k); }, true); }
  clear() { return this.tx.req(() => { this.st.rows.clear(); }, true); }
  count() { return this.tx.req(() => this.st.rows.size); }
  getAll(q, n) { return this.tx.req(() => this.st.sorted().filter(([k]) => q == null || k === q).slice(0, n || undefined).map(([, v]) => clone(v))); }
  getAllKeys(q, n) { return this.tx.req(() => this.st.sorted().filter(([k]) => q == null || k === q).slice(0, n || undefined).map(([k]) => k)); }
}
class Tx {
  constructor(db, names, mode) { Object.assign(this, { db, names: [].concat(names), mode, pending: 0, done: false, oncomplete: null, onerror: null, onabort: null, error: null }); this.check(); }
  objectStore(n) { if (!this.names.includes(n)) throw new Error('NotFoundError: ' + n); return new ObjectStoreHandle(this, this.db.stores.get(n)); }
  req(fn, write) {
    if (this.done) throw Object.assign(new Error('TransactionInactiveError'), { name: 'TransactionInactiveError' });
    if (write && this.mode !== 'readwrite' && this.mode !== 'versionchange') throw Object.assign(new Error('ReadOnlyError'), { name: 'ReadOnlyError' });
    const r = { result: undefined, onsuccess: null, onerror: null, error: null }; this.pending++;
    setImmediate(() => { try { r.result = fn(); r.onsuccess && r.onsuccess({ target: r }); } catch (e) { r.error = this.error = e; r.onerror && r.onerror(e); } this.pending--; this.check(); });
    return r;
  }
  check() { setImmediate(() => setImmediate(() => { if (this.done || this.pending) return; this.done = true; if (this.error) this.onerror && this.onerror(this.error); else this.oncomplete && this.oncomplete(); })); }
}
class Db {
  constructor(name) { Object.assign(this, { name, version: 0, stores: new Map(), onversionchange: null, onclose: null }); }
  get objectStoreNames() { const s = this.stores; return { contains: (n) => s.has(n), length: s.size }; }
  createObjectStore(n, o) { const st = new Store(n, o); this.stores.set(n, st); return new ObjectStoreHandle(this._up, st); }
  transaction(names, mode = 'readonly') { return new Tx(this, names, mode); }
  close() {}
}
export function installFakeIdb() {
  globalThis.indexedDB = {
    open(name, version) {
      const r = { result: null, onsuccess: null, onerror: null, onupgradeneeded: null };
      setImmediate(() => {
        let db = dbs.get(name); if (!db) { db = new Db(name); dbs.set(name, db); }
        if (version > db.version) { db._up = new Tx(db, [], 'versionchange'); db._up.done = false; r.result = db; r.onupgradeneeded && r.onupgradeneeded({ oldVersion: db.version }); db.version = version; db._up.done = true; }
        r.result = db; r.onsuccess && r.onsuccess();
      });
      return r;
    },
  };
}
export function fakeIdbReset() { for (const db of dbs.values()) for (const st of db.stores.values()) { st.rows.clear(); st.seq = 0; } } // db.js drži otvorenu vezu — prazne se prodavnice, ne baza
/** Sirov pogled u prodavnicu (za provere u testu). */
export const peek = (dbName, store) => new Map(dbs.get(dbName)?.stores.get(store)?.rows || []);
