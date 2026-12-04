// Lažni feedback.js: beleži događaje umesto slanja u tabelu „MARLI utisci“.
export const events = [];
export async function sendEvent(e) { events.push(e); return true; }
export function reset() { events.length = 0; }
