// Zajednički zapis dijagnostike (Podešavanja → Dijagnostika): jedno mesto, jedna granica veličine, i maskiranje
// ključeva, tokena i imejlova pre upisa — da ništa tajno ne završi u zapisu ni u poslatom izveštaju.
// Zapis ostaje samo na ovom uređaju (nije u sinhronizaciji ni u rezervnoj kopiji — vidi EXCL_LOCAL u backups.js).
// Rana zaštita u index.html piše u isti ključ sa istom granicom (test proverava da se MAX poklapa sa DIAG_MAX).
export const DIAG_KEY = 'gitara-diag';
export const DIAG_MAX = 80; // poslednjih 80 zapisa
export const DIAG_MSG = 300; // najviše znakova po poruci

const PATTERNS = [
  [/AIza[\w-]{20,}/g, 'AIza…'], // Gemini / Google API ključ (stari oblik)
  [/\bAQ\.[\w.-]{10,}/g, 'AQ.…'], // noviji Google oblik ključa
  [/\bya29\.[\w.-]{10,}/g, 'ya29.…'], // Google pristupni token
  [/\b1\/\/[\w.-]{10,}/g, '1//…'], // Google token za osvežavanje
  [/\b(Bearer|bearer)\s+[\w.~+/=-]{8,}/g, '$1 …'],
  [/([?&](?:key|access_token|token|code)=)[^&\s#]+/gi, '$1…'], // ključ u adresi zahteva
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '…@…'], // imejl
];
/** Maskira ključeve, tokene i imejlove u tekstu. */
export function redact(s) {
  let out = String(s ?? '');
  for (const [re, to] of PATTERNS) out = out.replace(re, to);
  return out;
}

/** Upiše jedan zapis: k = vrsta (npr. 'sync'), m = poruka, extra = dodatna polja (ms, s…). */
export function logDiag(k, m = '', extra = {}) {
  try {
    const L = JSON.parse(localStorage.getItem(DIAG_KEY) || '[]');
    const e = { t: Date.now(), k, ...extra };
    if (m !== '' && m != null) e.m = redact(m).slice(0, DIAG_MSG);
    L.push(e);
    localStorage.setItem(DIAG_KEY, JSON.stringify(L.slice(-DIAG_MAX)));
  } catch {}
}
