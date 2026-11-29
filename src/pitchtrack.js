// Praćenje tona žice za tuner.
// - Prag jačine se prilagođava prostoriji: prve sekunde se meri pozadinska buka, prag je malo iznad nje.
// - Prvo očitavanje se prikazuje odmah (posle ~2 kadra), a tek stabilan ton (~100 ms) sme da označi žicu zelenom.
// - Ton se prati dok zvoni i gasi se; govor i buka se odbijaju po nestabilnosti visine i udaljenosti od žica.
import { yin, rms } from './audio.js';

export const GUITAR = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4 (MIDI)
/** v2.5: granice tunera (centi). green: kazaljka pozeleni; keep: već zeleno ostaje do; done: presuda za „gotovo“. */
export const TUNE = { normal: { green: 4, keep: 6, done: 3 }, precise: { green: 2, keep: 3, done: 1.5 } };

/** Tri nivoa osetljivosti. Visoka: tihe gitare i tihe sobe. Niska: bučna mesta. */
export const SENSITIVITY = {
  low: { onMult: 4.0, offMult: 2.0, minLevel: 0.0025, prob: 0.88, window: 100, tail: 0.02, lostMs: 350 },
  medium: { onMult: 2.4, offMult: 1.4, minLevel: 0.0011, prob: 0.82, window: 150, tail: 0.008, lostMs: 500 },
  high: { onMult: 1.7, offMult: 1.2, minLevel: 0.0006, prob: 0.78, window: 180, tail: 0.004, lostMs: 650 },
};

// „Auto“: osetljivost se bira sama prema izmerenoj buci u sobi i stalno se prilagođava.
// Tiha soba → kao „Visoka“, uobičajena → „Srednja“, bučna → „Niska“ (glatko između, po logaritmu buke).
const AUTO_QUIET = 0.00025, AUTO_NORMAL = 0.0007, AUTO_NOISY = 0.0025; // RMS nivo buke
// U tihoj sobi: pragovi jačine kao „Visoka“ (čuje i tihe žice), ali filtriranje govora kao „Srednja“
const AUTO_QUIET_CFG = { ...SENSITIVITY.medium, onMult: SENSITIVITY.high.onMult, offMult: SENSITIVITY.high.offMult, minLevel: SENSITIVITY.high.minLevel, tail: SENSITIVITY.high.tail };
export function autoConfig(floor) {
  const l = Math.log(Math.max(floor, 1e-6));
  const a = Math.log(AUTO_QUIET), m = Math.log(AUTO_NORMAL), z = Math.log(AUTO_NOISY);
  const [from, to, k] = l <= m
    ? [AUTO_QUIET_CFG, SENSITIVITY.medium, Math.max(0, Math.min(1, (l - a) / (m - a)))]
    : [SENSITIVITY.medium, SENSITIVITY.low, Math.max(0, Math.min(1, (l - m) / (z - m)))];
  const out = {};
  for (const key of Object.keys(from)) out[key] = from[key] + (to[key] - from[key]) * k;
  return out;
}

const CALIBRATE_MS = 1000;   // merenje buke u prostoriji na početku
const ONSET_RATIO = 1.8;     // skok jačine koji se računa kao trzaj
const ARM_MS = 300;          // posle trzaja ovoliko čekamo prvi jasan ton
const SHOW_FRAMES = 2;       // dva saglasna očitavanja → kazaljka se pomera
const ATTACK_MS = 110;      // prvih ~110 ms posle trzaja žica zvuči malo „visoko“ — ta očitavanja se preskaču, da kazaljka ne skoči
const STABLE_MS = 60;       // ovoliko dugo stabilan ton → zeleno (i žica gotova)
const STABLE_CENTS = 20;     // dozvoljeno kolebanje visine dok se proverava stabilnost
const JUMP_CENTS = 60;       // veći skok = nova nota (npr. druga žica)
const UNSTABLE_MS = 500;     // prozor za proveru „klizanja“ (govor, pevanje)
const UNSTABLE_BREAKS = 3;
const MIX_PROB = 0.62;        // donja granica „čistoće“ kada zvone dve žice (samo za postojane očitavanja)
const ESTABLISHED_MS = 250;  // slabija očitavanja tek kada prava žica već ovoliko čisto zvoni (govor ne stigne dotle)
const MIX_MS = 2000;          // posle prelaska na drugu žicu: koliko dugo još prihvatamo mešana očitavanja
const OCT_FIX_CENTS = 60;    // ispravka oktave samo ako je rezultat blizu žice
const MIX_RATIO = 0.03;       // filter samo dok se prethodna žica još jasno čuje (jača od ~-15 dB u odnosu na novu)
// v2.5: presuda „naštimovano“ tek kad se ton smiri — prve desetinke posle trzaja žica zvuči malo više,
// a na kraju (gašenje) malo niže; zato se ocenjuje sredina tona: medijana poslednjih ~200 ms, posle ~200 ms od trzaja.
const SETTLE_MS = 200;       // od trzaja do prve presude
const JUDGE_MS = 200;        // presuda = medijana očitavanja u ovom prozoru
const JUDGE_SPREAD = 6;      // očitavanja u prozoru se ne smeju razilaziti više od ovoga (centi) — inače ključ se upravo okreće
const FADE = 0.12;           // ispod ovog dela početne jačine ton se gasi — više se ne presuđuje
const SWITCH_FRAMES = 4;     // nova žica koja se čuje postojano 4 kadra (~80 ms) — prihvati je i bez jasnog trzaja   // ovoliko prekida stabilnosti u prozoru = nije žica

export class PitchTracker {
  constructor({ a4 = 440, sensitivity = 'auto' } = {}) {
    this.a4 = a4;
    this.allowed = [0, 1, 2, 3, 4, 5];
    this.strings = GUITAR;
    this.setSensitivity(sensitivity);
    this.reset();
  }

  setSensitivity(level) {
    this.auto = !SENSITIVITY[level]; // 'auto' (i sve nepoznato) = sama bira
    this.level = this.auto ? 'auto' : level;
    this.cfg = this.auto ? SENSITIVITY.medium : SENSITIVITY[level];
  }

  reset() {
    this.state = 'idle';
    this.floor = 0;
    this.calib = [];
    this.calibStart = 0;
    this.calibDone = false;
    this.room = 0; this.roomCalib = []; this.autoFloor = -1; // „Auto“: buka sobe bez tonova sa visinom
    this.hist = [];
    this.release();
    this.muteUntil = 0;
  }

  release() { this.judgeQ = []; this.attack = false; this.cand = null; this.cleanSince = 0; this.mixUntil = 0; this.mixed = false; this.prevSid = -1; this.state = 'idle'; this.sid = -1; this.recent = []; this.run = []; this.peak = 0; this.lastGood = 0; this.breaks = []; this.shown = false; this.lastLevel = 0; }

  /** Merenje buke je u toku (prva sekunda). */
  get calibrating() { return !this.calibDone; }

  setAllowed(ids) { this.allowed = ids; if (this.sid >= 0 && !ids.includes(this.sid)) this.release(); }

  /** Privremeno ignoriši mikrofon (npr. dok aplikacija sama svira referentni ton). */
  mute(ms, now) { this.muteUntil = Math.max(this.muteUntil, now + ms); this.release(); }

  /** Druga štimovanja (npr. Drop D): MIDI brojevi šest žica. */
  setTuning(midi) { this.strings = midi && midi.length === 6 ? midi : GUITAR; this.release(); }

  target(sid) { return this.a4 * Math.pow(2, (this.strings[sid] - 69) / 12); }

  classify(freq) {
    let best = -1, bc = Infinity;
    for (const id of this.allowed) {
      const c = 1200 * Math.log2(freq / this.target(id));
      if (Math.abs(c) < Math.abs(bc)) { bc = c; best = id; }
    }
    return Math.abs(bc) <= this.cfg.window ? { sid: best, cents: bc } : null;
  }

  /** Prilagodljiv nivo buke: brzo prati pad, sporo rast (da glasna nota ne podigne prag). */
  updateFloor(level, now) {
    if (!this.calibStart) this.calibStart = now;
    if (!this.calibDone) {
      // Tipična tišina u sobi (60. percentil — vrhovi poput kucanja ne podižu prag)
      // Dok zvoni nota, ne računaj je kao buku.
      if (this.state === 'idle') {
        this.calib.push(level);
        const s = [...this.calib].sort((a, b) => a - b);
        this.floor = s[Math.floor(s.length * 0.6)];
      }
      if (now - this.calibStart >= CALIBRATE_MS) this.calibDone = true;
      return;
    }
    if (this.state !== 'idle') return;
    this.floor = level < this.floor ? this.floor * 0.9 + level * 0.1 : this.floor * 0.997 + level * 0.003;
  }

  /**
   * „Auto“: koliko je soba bučna, mereno samo iz zvuka BEZ jasne visine (ventilator, saobraćaj, žamor).
   * Žica koja zvoni ima jasnu visinu, pa se ne računa kao buka — inače bi tuner, pokrenut dok žica
   * još zvoni, nekoliko sekundi bio prestrog.
   */
  updateRoom(buf, sampleRate, level, now) {
    if (this.state !== 'idle') return;
    // Lagano: svaki treći kadar, na 4× manjoj rezoluciji (dovoljno da se razlikuje „ton“ od „šuma“);
    // na slabijim telefonima to je ~16 puta manje računanja nego puna provera.
    if ((this.roomTick = (this.roomTick || 0) + 1) % 3 && this.calibDone) return;
    const lp = this.lowpass(buf, sampleRate), D = 4;
    const n = Math.floor(lp.length / D);
    if (!this.dec || this.dec.length !== n) this.dec = new Float32Array(n);
    for (let i = 0; i < n; i++) this.dec[i] = lp[i * D];
    const y = yin(this.dec, sampleRate / D, { minFreq: 70, maxFreq: 420 });
    if (y && y.prob >= 0.5) return; // ton sa visinom — nije buka sobe
    if (!this.calibDone) {
      this.roomCalib.push(level);
      const s = [...this.roomCalib].sort((a, b) => a - b);
      this.room = s[Math.floor(s.length * 0.6)];
    } else {
      this.room = level < this.room ? this.room * 0.9 + level * 0.1 : this.room * 0.997 + level * 0.003;
    }
    if (this.room !== this.autoFloor) { this.autoFloor = this.room; this.cfg = autoConfig(this.room); }
  }

  /**
   * Obradi jedan kadar zvuka.
   * @returns {{state:'idle'}|{state:'tracking', sid, freq, cents, stable:boolean}}
   */
  process(buf, sampleRate, now) {
    const level = rms(buf);
    if (now < this.muteUntil) return { state: 'idle' };
    this.updateFloor(level, now);
    if (this.auto) this.updateRoom(buf, sampleRate, level, now);
    const cfg = this.cfg;
    const onLevel = Math.max(cfg.minLevel, this.floor * cfg.onMult);
    const offLevel = Math.max(cfg.minLevel * 0.7, this.floor * cfg.offMult);

    const hist = this.hist;
    const before = hist.length ? Math.min(...hist) : 0;
    hist.push(level);
    if (hist.length > 6) hist.shift();
    if (this.state === 'idle') {
      if (level < onLevel || this.calibrating && now - this.calibStart < 300) return { state: 'idle' };
      // Trzaj žice = nagao skok jačine u odnosu na poslednjih ~120 ms (nezavisno od same glasnoće).
      if (level < before * ONSET_RATIO) return { state: 'idle' };
      this.state = 'listening';
      this.onsetAt = now;
      this.attack = true; // novi trzaj iz tišine
      this.peak = level;
    }
    // Posle trzaja mora brzo da se pojavi jasan ton žice; inače (govor, kucanje) čekaj sledeći trzaj.
    if (!this.shown && now - this.onsetAt > ARM_MS) { this.release(); return { state: 'idle' }; }
    this.peak = Math.max(this.peak, level);
    // Ton se ugasio (ispod buke ili daleko ispod početne jačine)
    if (level < offLevel || level < this.peak * cfg.tail) { this.release(); return { state: 'idle' }; }

    // v2.4.1: kad je poznata viša žica (D, G, H, e), dovoljna je polovina prozora (~43 ms): upola manje računanja,
    // a debele žice (E, A) i dalje dobijaju ceo prozor (treba im više perioda za tačnost).
    // (samo kad zvoni jedna, jasno glasna žica i ton se smirio — inače kraći prozor slabije razdvaja žice i šum)
    if (this.sid >= 0 && this.shown && !this.mixed && now - this.onsetAt > SETTLE_MS && level > Math.max(cfg.minLevel * 8, this.floor * 12) && this.target(this.sid) > 140 && buf.length >= 4096) buf = buf.subarray(buf.length >> 1);
    let sig = this.lowpass(buf, sampleRate);
    // Prethodna žica još zvoni: slušaj kroz uzak filter oko žice koju pratimo, da je druga ne „povuče“
    // (bez ovoga je npr. D uz A koja zvoni izgledao ~6 centi nisko iako je bio tačan).
    let filtered = null;
    if (this.sid >= 0 && this.mixed && this.prevSid >= 0 && this.prevSid !== this.sid) {
      // samo dok je prethodna žica dovoljno glasna da smeta (inače filter više šteti nego koristi)
      const pPrev = goertzel(sig, sampleRate, this.target(this.prevSid));
      const pCur = goertzel(sig, sampleRate, this.target(this.sid));
      if (pPrev > pCur * MIX_RATIO) filtered = this.bandpass(sig, sampleRate, this.target(this.sid));
    }
    let r = this.pitch(sig, sampleRate);
    if (filtered) {
      // Filter je usmeren na žicu koju pratimo — ali ako se jasno čuje NOVA žica (npr. vraćanje na prethodnu),
      // to mora da se vidi u nefiltriranom zvuku; inače meri kroz filter.
      const raw = r, cls = raw && raw.prob > this.cfg.prob ? this.classify(raw.freq) : null;
      if (!(cls && cls.sid !== this.sid)) r = this.pitch(filtered, sampleRate);
    }
    const prevLevel = this.lastLevel;
    this.lastLevel = level;
    let freq = r && r.prob > cfg.prob ? r.freq : 0;
    // Dve žice zvone zajedno → očitavanje je manje „čisto“. Slabije očitavanje se prihvata samo ako je
    // postojano: ista nota koju već pratimo, ili nova žica koja se čuje nekoliko kadrova zaredom (dole).
    let loose = false;
    // prava žica već čisto zvoni — ili smo upravo prešli sa nje na drugu, a ona još zvoni
    const established = (this.cleanSince && now - this.cleanSince >= ESTABLISHED_MS) || now < this.mixUntil;
    if (!freq && established && r && r.prob > MIX_PROB && this.sid >= 0 && this.recent.length) {
      const ref = median(this.recent);
      const sameNote = Math.abs(1200 * Math.log2(r.freq / ref)) < 35;
      const cls = this.classify(r.freq);
      const candNote = this.cand && cls && cls.sid === this.cand.sid && Math.abs(1200 * Math.log2(r.freq / this.cand.freq)) < 35;
      if (sameNote || candNote || (cls && cls.sid !== this.sid)) { freq = r.freq; loose = true; }
    }
    // Dok nota zvoni i slabi, YIN ponekad skoči oktavu dole/gore. Ako je očitavanje
    // tačno 1/2, 1/3, 2… od tona koji već pratimo, to je ista nota — ispravi ga.
    if (freq && this.sid >= 0 && this.recent.length) {
      const ref = median(this.recent);
      for (const k of [0.5, 1 / 3, 0.25, 2]) {
        if (Math.abs(1200 * Math.log2((freq / k) / ref)) < 35) { freq /= k; break; }
      }
    }
    let reading = freq ? this.classify(freq) : null;
    // Kad dve žice zvone zajedno (npr. prethodna još zvoni), očitavanje ume da „padne“ oktavu ili
    // dve (G3 196 Hz se čuje kao 98 Hz). Ako nijedna žica nije blizu, probaj oktavu/kvintu gore ili oktavu dole.
    // v2.5.78 (agenti za akustiku i QA): spasavanje oktavom/kvintom NAGORE samo dok druga žica još zvoni — kod jedne žice
    // ono je pretvaralo žicu daleko od tona u drugu, „naštimovanu“ žicu (A spuštena 2 polutona → G zelena; e oktavu niže → e zelena)
    if (freq && !reading) {
      const mixing = this.sid >= 0 || now < this.mixUntil;
      for (const k of mixing ? [2, 3, 0.5] : [0.5]) {
        const c = this.classify(freq * k);
        if (c && Math.abs(c.cents) < OCT_FIX_CENTS) { freq *= k; reading = c; break; }
      }
    }
    // Nova nota (druga žica ili velik skok) se prihvata samo uz novi trzaj (skok jačine);
    // bez toga je to šum u repu tona ili govor preko gitare — preskoči očitavanje.
    // Druga žica dok prethodna još zvoni: novi trzaj samo malo podigne jačinu, pa se prepoznaje i
    // (1) po porastu u odnosu na najtiši kadar u poslednjih ~120 ms, i (2) po tome što se nova nota
    // čuje postojano nekoliko kadrova zaredom (~80 ms). Govor ne prolazi: visina mu stalno klizi.
    if (reading && this.sid >= 0 && this.recent.length) {
      const jump = reading.sid !== this.sid || Math.abs(1200 * Math.log2(freq / median(this.recent))) > JUMP_CENTS;
      if (jump) {
        const c = this.cand;
        if (c && c.sid === reading.sid && Math.abs(1200 * Math.log2(freq / c.freq)) < 35) c.n++;
        else this.cand = { sid: reading.sid, freq, n: 1 };
        const onset = !loose && (level > prevLevel * 1.5);
        if (onset || this.cand.n >= SWITCH_FRAMES || (!loose && now - this.lastGood > cfg.lostMs)) {
          if (this.cleanSince || now < this.mixUntil) { this.mixUntil = now + MIX_MS; this.mixed = true; this.prevSid = this.sid; } // prethodna žica još zvoni
          this.cand = null;
          this.cleanSince = 0;
          this.judgeQ = [];
          this.recent = [];
          this.run = [];
          this.shown = false;
          this.breaks = [];
          this.onsetAt = now;
          this.peak = level;
        } else reading = null;
      } else this.cand = null;
    }
    if (!reading) {
      if (this.sid >= 0 && now - this.lastGood <= cfg.lostMs) return this.shown ? this.output(now) : { state: 'idle' }; // kratak prekid — zadrži
      if (this.sid >= 0) { this.release(); return { state: 'idle' }; }
      this.run = [];
      // v2.5.78: jasan, postojan ton daleko od svake žice — „daleko“ (najbliža žica i za koliko), umesto ničega ili pogrešne žice
      if (freq && r.prob >= cfg.prob && freq > 60 && freq < 700) {
        let best = -1, bc = Infinity;
        for (const id of this.allowed) { const c = 1200 * Math.log2(freq / this.target(id)); if (Math.abs(c) < Math.abs(bc)) { bc = c; best = id; } }
        const f0 = this.farRun && this.farRun.f;
        if (f0 && Math.abs(1200 * Math.log2(freq / f0)) < 30) this.farRun.n++; else this.farRun = { f: freq, n: 1 };
        if (this.farRun.n >= 5 && best >= 0) return { state: 'far', sid: best, cents: bc, freq };
      } else this.farRun = null;
      return { state: 'idle' };
    }
    this.farRun = null;
    r.freq = freq;
    // „run“ = uzastopna očitavanja u uskom opsegu → stabilnost.
    // Govor stalno klizi po visini: ako se niz prekida više puta u kratkom roku, ne prikazuj ništa.
    if (this.run.length && (this.run[0].sid !== reading.sid || Math.abs(1200 * Math.log2(r.freq / this.run[0].freq)) > STABLE_CENTS)) {
      this.run = [];
      this.breaks.push(now);
    }
    this.breaks = this.breaks.filter((t) => now - t < UNSTABLE_MS);
    this.run.push({ t: now, sid: reading.sid, freq: r.freq, loose });
    this.sid = reading.sid;
    this.recent.push(r.freq);
    if (this.recent.length > 5) this.recent.shift();
    this.lastGood = now;
    if (!loose) { (this.judgeQ ||= []).push({ t: now, f: freq }); while (this.judgeQ.length && now - this.judgeQ[0].t > JUDGE_MS) this.judgeQ.shift(); }
    if (this.breaks.length >= UNSTABLE_BREAKS) { this.release(); return { state: 'idle' }; } // visina klizi → nije žica
    // Napad trzaja: žica je tada zategnutija (ton malo viši). Ta očitavanja se ne prikazuju i ne ulaze u prosek,
    // da kazaljka ne skoči na „visoko“ — ali se i dalje proverava da li visina klizi (govor).
    if (this.attack && !this.shown) {
      if (now - this.onsetAt < ATTACK_MS) return { state: 'idle' };
      this.attack = false;
      this.run = this.run.slice(-1);
      this.recent = this.recent.slice(-1);
    }
    if (this.run.length < SHOW_FRAMES) return this.shown ? this.output(now) : { state: 'idle' };
    return this.output(now);
  }

  /**
   * Visina tona, brže: grubo traženje na upola manjoj rezoluciji (4× manje računanja), pa precizno
   * doterivanje na punoj rezoluciji samo oko pronađenog perioda. Tačnost je ista, a na slabijim
   * telefonima ostaje vremena za glatko crtanje.
   */
  pitch(lp, sampleRate) {
    const n = lp.length >> 1;
    if (!this.half || this.half.length !== n) this.half = new Float32Array(n);
    const h = this.half;
    for (let i = 0; i < n; i++) h[i] = (lp[2 * i] + lp[2 * i + 1]) * 0.5;
    const c = yin(h, sampleRate / 2, { minFreq: 70, maxFreq: 420 });
    if (!c) return null;
    const tauMax = Math.min(Math.ceil(sampleRate / 70), lp.length >> 1), W = lp.length - tauMax;
    const t0 = sampleRate / c.freq;
    const lo = Math.max(3, Math.floor(t0) - 2), hi = Math.min(tauMax - 2, Math.ceil(t0) + 2);
    if (hi <= lo) return c;
    const d = (tau) => { let sum = 0; for (let i = 0; i < W; i++) { const x = lp[i] - lp[i + tau]; sum += x * x; } return sum; };
    let best = lo, bd = Infinity;
    for (let tau = lo; tau <= hi; tau++) { const v = d(tau); if (v < bd) { bd = v; best = tau; } }
    const s0 = d(best - 1), s2 = d(best + 1), den = 2 * (2 * bd - s2 - s0);
    const tau = den ? best + (s2 - s0) / den : best;
    return { freq: sampleRate / tau, prob: c.prob };
  }

  /** Uzak filter oko jednog tona (dva prolaza, Q≈3): prigušuje drugu žicu koja još zvoni. */
  bandpass(src, sampleRate, f) {
    if (!this.bp || this.bp.length !== src.length) this.bp = new Float32Array(src.length);
    const w = 2 * Math.PI * f / sampleRate, q = 3, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al;
    const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x = src;
    for (let pass = 0; pass < 2; pass++) {
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      const out = this.bp;
      for (let i = 0; i < x.length; i++) {
        const y = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x[i]; y2 = y1; y1 = y; out[i] = y;
      }
      x = out;
    }
    return x;
  }

  /** Blagi niskopropusni filter (~1,2 kHz, dva prolaza): uklanja šištanje mikrofona, a osnovni ton i prvi prizvuci ostaju. */
  lowpass(buf, sampleRate) {
    if (!this.lp || this.lp.length !== buf.length) this.lp = new Float32Array(buf.length);
    const a = 1 - Math.exp(-2 * Math.PI * 1200 / sampleRate);
    const out = this.lp;
    let y1 = buf[0], y2 = buf[0];
    for (let i = 0; i < buf.length; i++) { y1 += a * (buf[i] - y1); y2 += a * (y1 - y2); out[i] = y2; }
    return out;
  }

  output(now) {
    const freq = median(this.recent);
    // „Stabilno“ (sme da pozeleni) samo uz čista očitavanja — slabija (dve žice zajedno) samo pomeraju kazaljku
    const stable = this.run.length >= 3 && now - this.run[0].t >= STABLE_MS && !this.run.slice(-3).some((x) => x.loose);
    if (stable && !this.cleanSince) this.cleanSince = now;
    this.shown = true;
    this.attack = false; // napad važi samo za trzaj iz tišine, ne i za prelazak na drugu žicu
    // v2.5: presuda (za zeleno i „gotovo“): smiren ton, ne gasi se, očitavanja složna → medijana poslednjih ~200 ms
    let judge = null;
    const q = this.judgeQ || [];
    const settled = stable && now - this.onsetAt >= SETTLE_MS;
    const fading = this.lastLevel < this.peak * FADE;
    if (settled && !fading && q.length >= 5 && q[q.length - 1].t - q[0].t >= JUDGE_MS * 0.7) {
      const c = q.map((x) => 1200 * Math.log2(x.f / this.target(this.sid))).sort((a, b) => a - b);
      if (c[c.length - 1] - c[0] <= JUDGE_SPREAD) judge = c[c.length >> 1];
    }
    return { state: 'tracking', sid: this.sid, freq, cents: 1200 * Math.log2(freq / this.target(this.sid)), stable, settled, fading, judge };
  }
}

/** Snaga signala na jednoj frekvenciji (Goertzel) — brzo, bez celog spektra. */
function goertzel(x, sampleRate, f) {
  const k = 2 * Math.cos(2 * Math.PI * f / sampleRate);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const s0 = x[i] + k * s1 - s2; s2 = s1; s1 = s0; }
  return s1 * s1 + s2 * s2 - k * s1 * s2;
}

function median(a) {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}
