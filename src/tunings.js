// Štimovanja gitare (MIDI brojevi žica od 6. do 1. žice) i nazivi tonova za prikaz.
// v2.5.82: još šest štimovanja i „Svoje“ (korisnik bira ton svake žice; čuva se i sinhronizuje kao 'tuningCustom').
import { dn } from './naming.js';
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const nameOfMidi = (m) => NAMES[((m % 12) + 12) % 12];
const T = (midi) => ({ midi, names: midi.map(nameOfMidi) });
export const TUNINGS = {
  standard: { midi: [40, 45, 50, 55, 59, 64], names: ['E', 'A', 'D', 'G', 'B', 'E'] },
  dropD: { midi: [38, 45, 50, 55, 59, 64], names: ['D', 'A', 'D', 'G', 'B', 'E'] },
  halfDown: { midi: [39, 44, 49, 54, 58, 63], names: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'Eb'] },
  dadgad: { midi: [38, 45, 50, 55, 57, 62], names: ['D', 'A', 'D', 'G', 'A', 'D'] },
  openG: { midi: [38, 43, 50, 55, 59, 62], names: ['D', 'G', 'D', 'G', 'B', 'D'] },
  fullDown: T([38, 43, 48, 53, 57, 62]), // D G C F A D
  dropC: T([36, 43, 48, 53, 57, 62]),    // C G C F A D
  openD: T([38, 45, 50, 54, 57, 62]),    // D A D F# A D
  openE: T([40, 47, 52, 56, 59, 64]),    // E B E G# B E
  openA: T([40, 45, 52, 57, 61, 64]),    // E A E A C# E
  openC: T([36, 43, 48, 55, 60, 64]),    // C G C G C E
};
/** Štimovanja koja pesma može da nosi (bez „Svoje“ — to je lično podešavanje tunera). */
export const TUNING_IDS = Object.keys(TUNINGS);
/** U tuneru: sva + „Svoje“. */
export const TUNER_IDS = [...TUNING_IDS, 'custom'];
let custom = null;
export const STD = TUNINGS.standard.midi;
/** Očisti „Svoje“ štimovanje: šest MIDI brojeva, svaka žica najviše 5 polutonova od standardnog. */
export function cleanCustom(m) {
  if (!Array.isArray(m) || m.length !== 6) return null;
  const out = m.map((v, i) => Math.max(STD[i] - 5, Math.min(STD[i] + 5, Math.round(Number(v)))));
  return out.every(Number.isFinite) ? out : null;
}
export function setCustomTuning(m) { const c = cleanCustom(m); custom = c ? T(c) : null; }
export const tuningOf = (id) => (id === 'custom' ? custom || TUNINGS.standard : TUNINGS[id] || TUNINGS.standard);
export const cleanTuning = (id) => (typeof id === 'string' && TUNINGS[id] ? id : 'standard');
export const cleanTunerTuning = (id) => (id === 'custom' ? 'custom' : cleanTuning(id));
/** Kratak zapis, npr. „D A D G B E“. */
export const tuningNotes = (id) => tuningOf(id).names.map((n) => dn(n)).join(' ');
