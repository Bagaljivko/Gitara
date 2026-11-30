// v2.5.80: podešavanje kašnjenja zvuka — zajedničko za sve igre na stazi (ranije samo u Ritmu).
// Dva takta uz klik: udaraj na svaki klik; razlika između klika i trzaja koji mikrofon čuje je kašnjenje ovog uređaja
// (bluetooth slušalice dodaju 150–300 ms). Čuva se samo na ovom uređaju (gitara-practice-latency).
import { Metronome } from './rhythm.js';
import { getLatency, setLatency } from './practiceListen.js';
import { t } from './i18n.js';

/** Srednja vrednost (medijana) razlika — pomoćno i za proveru posle runde. */
export function median(xs) { const a = xs.filter((x) => Number.isFinite(x)).sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : null; }

/** Posle runde: da li udarci sistematski kasne (kasni zvuk, ne svirač)? Vraća ms ili 0. */
export function lateBiasOf(judged) {
  const d = judged.filter((it) => Number.isFinite(it.dt)).map((it) => it.dt);
  if (d.length < 8) return 0;
  const m = median(d), late = d.filter((x) => x > 40).length / d.length;
  return m > 70 && late >= 0.6 ? Math.round(m) : 0;
}

export async function calibrateLatency(api) {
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
          const offs = expect.map((at) => { let b = null; for (const o of onsets) if (Math.abs(o - at) < 300 && (b == null || Math.abs(o - at) < Math.abs(b - at))) b = o; return b == null ? null : b - at; }).filter((x) => x != null);
          if (offs.length < 5) { api.feedback('miss', t('pr.calib.fail')); api.stopNow(); return; }
          const lat = Math.max(0, Math.min(350, assumed + median(offs)));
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
