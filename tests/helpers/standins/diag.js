// Lažni diag.js: izveštaj dijagnostike je zadati tekst.
export const state = { report: 'IZVESTAJ', calls: 0 };
export async function buildReport() { state.calls++; return state.report; }
