// Jedan „radnik“ sinhronizacije: u Web Worker-u (syncWorker.js) ili, gde Worker ne može, na glavnoj niti.
// Poruke: init / sync / seed / reset / token / answer  →  status / applied / needToken / ask / done
import { createEngine, SyncError } from './syncEngine.js';
import { createLocal, seed, resetForAccount, rebaseForNewSpace } from './syncLocal.js';
import { createDrive } from './syncDrive.js';

export function createRunner(post) {
  const waiting = new Map();
  let seq = 0, engine = null, drive = null, running = null, again = false, node = '', paused = false, src = 'new'; // v2.5.66: 'old' = stara Google veza (samo za poslednje preuzimanje pre prelaska)
  const request = (msg) => new Promise((resolve, reject) => { const id = ++seq; waiting.set(id, { resolve, reject }); post({ ...msg, id }); });
  let token = '', tokenExp = 0;
  async function getToken(force) {
    if (!force && token && Date.now() < tokenExp) return token;
    const r = await request({ t: 'needToken', force: !!force, src });
    if (!r || !r.token) throw new SyncError('auth', r && r.offline ? 'OFFLINE' : 'AUTH');
    token = r.token; tokenExp = r.exp || Date.now() + 50 * 60000;
    return token;
  }
  // v2.5.66: svi poslovi sa Drive-om jedan za drugim — i preko zamene motora (nova prijava, prelazak): nikad dva kruga odjednom
  let q = Promise.resolve();
  const ser = (fn) => { const p = q.then(fn, fn); q = p.catch(() => {}); return p; };
  function make() {
    drive = createDrive(getToken);
    engine = createEngine(createLocal(), drive, {
      node,
      ask: (kind, info) => request({ t: 'ask', kind, info }),
      onStatus: (s) => post({ t: 'status', s }),
      onApplied: (keys) => post({ t: 'applied', keys }),
    });
  }
  async function syncLoop() {
    do {
      again = false;
      try { const r = await ser(() => engine.sync()); post({ t: 'done', ok: true, sent: r.sent, pulled: r.pulled.length, newer: r.newer }); }
      catch (e) { post({ t: 'done', ok: false, code: (e && e.code) || 'ERR', msg: String((e && e.message) || e).slice(0, 200) }); again = false; }
    } while (again);
  }
  return async function onMessage(m) {
    if (m.t === 'init') { node = m.node; token = m.token || ''; tokenExp = m.exp || 0; make(); post({ t: 'ready' }); return; }
    if (m.t === 'setToken') { token = m.token; tokenExp = m.exp || Date.now() + 50 * 60000; return; } // nov nalog / nova prijava
    if (m.t === 'token' || m.t === 'answer') { const w = waiting.get(m.id); if (w) { waiting.delete(m.id); w.resolve(m.value); } return; }
    if (m.t === 'seed') { await seed(node); post({ t: 'seeded', id: m.id }); return; }
    if (m.t === 'reset') { await ser(async () => { await resetForAccount(); make(); }); post({ t: 'wasReset', id: m.id }); return; }
    // v2.5.66: prelazak na novu Google vezu — ista verzija stavki, nova (prazna) fascikla; provera posle slanja
    // v2.5.71: sve što ovaj uređaj ima mora da postoji na Drive-u (ista ili novija verzija): stavke bez oznake verzije je
    // dobijaju (seed — ništa se ne prepisuje), a one kojih nema na Drive-u ponovo „čekaju slanje“ (ista verzija)
    if (m.t === 'ensure') { let value = null; try { value = await ser(async () => { await seed(node); const v = await engine.verify(); if (v && !v.error) { const L = createLocal(); const real = []; for (const k of v.missing) { const mm = await L.meta(k); if (mm && !mm.deleted) { await L.setMeta(k, { dirty: true }); real.push(k); } } return { total: v.total, missing: real }; } return v ? { total: v.total, missing: [], error: v.error || 'ERR' } : null; }); } catch (e) { value = { error: String((e && e.code) || (e && e.message) || e) }; } post({ t: 'ensured', id: m.id, value }); return; }
    if (m.t === 'refull') { await ser(async () => { const L = createLocal(); await L.setState('pageToken', ''); await L.setState('snapsSeen', {}); }); post({ t: 'refulled', id: m.id }); return; } // v2.5.70
    if (m.t === 'rebase') { await ser(async () => { await rebaseForNewSpace(); await seed(node); token = ''; tokenExp = 0; make(); }); post({ t: 'rebased', id: m.id }); return; }
    if (m.t === 'importAll') { try { const n = await ser(() => engine.importAll()); post({ t: 'imported', id: m.id, value: { ok: true, n } }); } catch (e) { post({ t: 'imported', id: m.id, value: { ok: false, code: (e && e.code) || 'ERR' } }); } return; }
    if (m.t === 'syncOnce') { try { const r = await ser(() => engine.sync({ move: !!m.move, pullOnly: !!m.pullOnly })); post({ t: 'once', id: m.id, value: { ok: true, sent: r.sent, pulled: r.pulled.length } }); } catch (e) { post({ t: 'once', id: m.id, value: { ok: false, code: (e && e.code) || 'ERR', msg: String((e && e.message) || e).slice(0, 200) } }); } return; }
    if (m.t === 'verify') { try { post({ t: 'verified', id: m.id, value: await ser(() => engine.verify()) }); } catch (e) { post({ t: 'verified', id: m.id, value: { error: (e && e.code) || 'ERR' } }); } return; }
    if (m.t === 'source') { src = m.src === 'old' ? 'old' : 'new'; token = m.token || ''; tokenExp = m.exp || 0; post({ t: 'sourceSet', id: m.id }); return; }
    if (m.t === 'about') { try { post({ t: 'about', id: m.id, value: await drive.about() }); } catch (e) { post({ t: 'about', id: m.id, error: (e && e.code) || 'ERR' }); } return; }
    // promena naloga: sačekaj tekući krug i ne počinji novi dok se nalog ne promeni (nikad pola na jednom, pola na drugom)
    if (m.t === 'pause') { paused = true; again = false; if (running) await running; post({ t: 'paused', id: m.id }); return; }
    if (m.t === 'resume') { paused = false; return; }
    if (m.t === 'sync') {
      if (paused) { post({ t: 'done', ok: false, code: 'PAUSED' }); return; }
      if (running) { again = true; return; }
      running = syncLoop().finally(() => { running = null; });
    }
  };
}
