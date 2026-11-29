// Vežbe → „Ritam“ na stazi.
// Početnik / Normalno: prazna debela E tačno na udarac (četvrtine, osmine, pauze) — note klize do linije.
// Nivoi 2–4: udaranje akorda po obrascima iz aplikacije (rhythm.js): strelice dole/gore preko bloka akorda.
// Ocenjuje se ritam (rano/kasno); akord se ovde ne proverava. Dugme „Podesi kašnjenje“ važi za sve igre.
import { Metronome, PATTERNS, chordNotes, patternHTML } from './rhythm.js';
import { pluck, strum } from './synth.js';
import { getLatency, setLatency } from './practiceListen.js';
import { trackGame, chordItem } from './practiceTrack.js';

const pat = (id) => PATTERNS.find((p) => p.id === id);
// Početnik/Normalno: osam taktova u osminama (x = udarac, - = pauza)
const L1_BARS = ['x-x-x-x-', 'x-x-x-x-', 'xxxxx-x-', 'x---x-x-', 'xxxxxxxx', 'x-xxx-x-', 'x---x---', 'x-x-x---'];
const LEVELS = {
  2: { pattern: pat('downs'), chords: ['Em', 'Em', 'Em', 'Em', 'Em', 'Em', 'Em', 'Em'] },
  3: { pattern: pat('folk'), chords: ['G', 'G', 'C', 'C', 'G', 'G', 'C', 'G'] },
  4: { pattern: pat('rock'), chords: ['Am', 'Am', 'F', 'F', 'Am', 'Am', 'F', 'Am'] },
};

// v2.5.75: vežbe po stilu ritma (zahtev vlasnika; obrasci i tempa: agent za akustiku, redosled: agent nastavnik).
// Samo 4/4 (staza zasad ne ume 3/4, 6/8 i šafl). Koraci 1–4 unutar stila: polako → jedan akord → sa promenama → ciljni tempo.
// Rumba i bosa su ovde ispravljene u odnosu na obrasce za pesme (rhythm.js se ne menja — pesme čuvaju svoj obrazac):
// rumba: udar dlanom na 2 i 4 + udarac „i“ posle 2; bosa („laka“, udarana): bas palcem na svaku dobu, ruka kao klatno.
export const STYLES = [
  { id: 'umpa', steps: 'B-D-B-D-', chords: ['G', 'C', 'D7', 'G'], start: 70, target: 110 },
  { id: 'dvojka', steps: 'B-DUB-DU', chords: ['Am', 'Dm', 'E7', 'Am'], start: 70, target: 120 },
  { id: 'rege', steps: '-U-U-U-U', chords: ['A', 'D', 'A', 'E'], start: 65, target: 90 },
  { id: 'rumba', steps: 'D-xU-UxU', chords: ['Am', 'G', 'F', 'E'], start: 70, target: 110 },
  { id: 'bosa', steps: 'B--UB-D-B--UB-D-', chords: ['Am7', 'Dm7', 'G7', 'Cmaj7'], start: 54, target: 76 },
].map((x) => ({ ...x, pattern: { sig: '4/4', steps: x.steps } }));
const STYLE_KEY = 'gitara-pr-ritam-stil';
const getStyle = () => { try { const v = localStorage.getItem(STYLE_KEY) || ''; return STYLES.some((x) => x.id === v) ? v : ''; } catch { return ''; } };
/** Runda jednog stila po koraku (nivou): 1 polako (4 takta, početni tempo), 2 jedan akord, 3 promene, 4 promene u ciljnom tempu. */
export function styleRound(st, level) {
  const step = level === '4' ? 4 : level === '3' ? 3 : level === '2' ? 2 : 1;
  const chords = step >= 3 ? [...st.chords, ...st.chords] : Array(step === 1 ? 4 : 8).fill(st.chords[0]);
  return { step, chords, bpm: step === 1 ? st.start : step === 4 ? st.target : 0 };
}

/** Note na praznoj E po taktovima u osminama. */
function barNotes(bars) {
  const out = [];
  bars.forEach((steps, b) => [...steps].forEach((s, i) => { if (s === 'x') out.push({ kind: 'note', beat: b * 4 + i / 2, s: 0, f: 0, finger: 0, winBeats: 0.25, winCap: 160 }); }));
  return out;
}
/** Udarci po obrascu preko blokova akorda (jedan akord = jedan takt). */
function strumItems({ pattern, chords }, bars = chords.length) {
  const out = [], slot = 4 / pattern.steps.length;
  for (let b = 0; b < bars; b++) {
    out.push(chordItem(chords[b % chords.length], b * 4, 4, { deco: true }));
    [...pattern.steps].forEach((s, i) => {
      if (s === '-') return;
      const it = { kind: 'strum', beat: b * 4 + i * slot, dir: s === 'U' ? 'U' : 'D', winBeats: Math.min(0.5, slot / 2), winCap: 160 };
      if (s === 'x') { it.muted = true; it.deco = true; } // prigušeni udarac: vidi se, ne ocenjuje se
      if (s === 'B') it.bass = true; // v2.5.75: bas (jedna debela žica) — drugačiji znak na stazi
      out.push(it);
    });
  }
  return out;
}

export function createGame(api) {
  const { t } = api;
  let style = getStyle(), demoMet = null;
  const stopDemo = () => { if (demoMet) { demoMet.stop(); demoMet = null; const b = api.opts.querySelector('#rtHear'); if (b) b.textContent = '▶ ' + t('pr.stil.hear'); } };
  const drawOpts = () => {
    const st = STYLES.find((x) => x.id === style);
    api.opts.innerHTML = `<div class="pr-optlabel">${t('pr.stil.label')}</div>
      <div class="rx-tabs rt-stil" role="radiogroup" aria-label="${t('pr.stil.label')}">${[{ id: '' }, ...STYLES].map((x) => `<button type="button" role="radio" class="chip${x.id === style ? ' active' : ''}" data-stil="${x.id}" aria-checked="${x.id === style}">${t('pr.stil.' + (x.id || 'osn'))}</button>`).join('')}</div>
      ${st ? `<div class="card rt-card"><div class="rt-h"><b>${t('pr.stil.' + st.id)}</b><small>${st.chords.join(' · ')} · ${t('pr.stil.goal', { bpm: st.target })}</small></div>
        ${patternHTML(st.pattern)}
        <p class="small rt-tip">${t('pr.stil.tip.' + st.id)}</p>
        <p class="small muted">${t('pr.stil.steps', { a: st.start, b: st.target })}</p>
        <button type="button" class="btn small" id="rtHear">▶ ${t('pr.stil.hear')}</button></div>` : ''}
      <button class="btn small pr-calib" id="rtCalib">${t('pr.calib.btn')}</button>`;
  };
  drawOpts();
  api.onCleanup?.(stopDemo);
  api.opts.addEventListener('click', (e) => {
    if (e.target.closest('#rtCalib')) { stopDemo(); calibrate(); return; }
    const c = e.target.closest('[data-stil]');
    if (c && !api.running) { stopDemo(); style = c.dataset.stil; try { localStorage.setItem(STYLE_KEY, style); } catch {} drawOpts(); return; }
    if (e.target.closest('#rtHear')) {
      if (demoMet) { stopDemo(); return; }
      const st = STYLES.find((x) => x.id === style); if (!st || api.running) return;
      demoMet = new Metronome(); demoMet.bpm = st.start + 10; demoMet.sig = '4/4'; demoMet.pattern = st.pattern; demoMet.chords = st.chords; demoMet.maxBars = 4; demoMet.onEnd = stopDemo;
      demoMet.start(); e.target.closest('#rtHear').textContent = '■ ' + t('pr.stil.stop');
    }
  });
  api.stage.hidden = true;

  // ---------------- Podešavanje kašnjenja zvuka (uspravno, 2 takta uz klik) ----------------
  async function calibrate() {
    if (api.running) return;
    api.feedback('info', t('pr.calib.how'));
    await api.startCustom(async () => {
      const onsets = [], expect = [];
      await api.listen({ strums: true, onOnset: (o) => onsets.push(o.at) });
      const met = new Metronome();
      met.bpm = 80; met.sig = '4/4'; met.countIn = 1;
      met.onStep = (slot, beat, accent, info) => {
        if (beat == null) return;
        if (info.countIn) { api.feedback('', String(4 - info.countBeat)); return; }
        if (info.bar >= 2) {
          met.stop();
          setTimeout(() => {
            if (!api.running) return;
            const assumed = getLatency() ?? 60;
            const offs = expect.map((at) => { let b = null; for (const o of onsets) if (Math.abs(o - at) < 300 && (b == null || Math.abs(o - at) < Math.abs(b - at))) b = o; return b == null ? null : b - at; }).filter((x) => x != null).sort((a, b) => a - b);
            if (offs.length < 5) { api.feedback('miss', t('pr.calib.fail')); api.stopNow(); return; }
            const lat = Math.max(0, Math.min(350, assumed + offs[Math.floor(offs.length / 2)]));
            setLatency(lat);
            api.feedback('hit', t('pr.calib.done', { ms: Math.round(lat) }));
            api.stopNow();
          }, 500);
          return;
        }
        expect.push(info.at);
        api.feedback('', '●');
      };
      met.start();
      api.onCleanup(() => met.stop());
    });
  }

  return trackGame(api, {
    levels: [{ id: 'beg', label: t('pr.lvl.beg') }, { id: 'normal', label: t('pr.lvl.normal') }, { id: '2', label: '2' }, { id: '3', label: '3' }, { id: '4', label: '4' }],
    bpm: { start: 70, min: 40, max: 200, step: 5 },
    firstBpm: 60,
    round(level) {
      if (!STYLES.some((x) => x.id === style) && level === 'beg') return { items: barNotes(L1_BARS.slice(0, 4)), hintOf: () => t('pr.ritam.hintE') };
      if (!STYLES.some((x) => x.id === style) && level === 'normal') return { items: barNotes(L1_BARS) };
      const st = STYLES.find((x) => x.id === style);
      if (st) { // v2.5.75: stil — rezultat i najbolji tempo se pamte po stilu (practice.songs['ritam-stil'][stil] — sinhronizacija i kopija kao i ostalo)
        stopDemo();
        const r = styleRound(st, level);
        return { items: strumItems({ pattern: st.pattern, chords: r.chords }), fingersOf: () => [], key: ['ritam-stil', st.id], strict: true, ...(r.bpm ? { bpm: r.bpm } : {}), hintOf: () => t('pr.stil.tip.' + st.id) };
      }
      const L = LEVELS[level] || LEVELS[2];
      return { items: strumItems(L), fingersOf: () => [] };
    },
    listen(round, input) {
      // ritam: svaki trzaj/udarac se računa (nota i akord se ovde ne proveravaju)
      return { strums: true, onOnset: (o) => input(o.at, () => ({ ok: true })) };
    },
    demo: {
      bpm: 80,
      intro: t('pr.ritam.demo1'),
      items: () => [
        ...barNotes(['x-x-x-x-', 'xxxxx-x-']),
        ...strumItems({ pattern: pat('folk'), chords: ['G', 'C'] }).map((it) => ({ ...it, beat: it.beat + 8 })),
      ],
      fingersOf: (it) => (it.kind === 'note' ? [0] : []),
      play(it) {
        if (it.kind === 'note') pluck(82.41, { gain: 0.8, duration: 0.6, group: 'practice' });
        else strum(0, it.dir, { notes: chordNotes(it.beat < 12 ? 'G' : 'C'), group: 'practice' });
      },
      early: (i) => i === 6,
      captions: { 0: t('pr.ritam.demo2'), 4: t('pr.ritam.demo3'), 6: t('pr.ritam.demo4'), 9: t('pr.ritam.demo5'), 13: t('pr.ritam.demo6') },
    },
  });
}
