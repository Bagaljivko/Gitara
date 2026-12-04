// Lažni oldAuth.js: stara Google veza (stari folder „Gitara“). Test zadaje fajlove i kvarove čitanja.
export const state = { token: true, files: [], failRead: new Set(), reads: [] };
export async function oldTokenSilent() { return state.token; }
export async function oldList(q) { return q.includes("name='Gitara'") ? [{ id: 'G', name: 'Gitara' }] : structuredClone(state.files); }
export async function oldRead(id) { state.reads.push(id); if (state.failRead.has(id)) { state.failRead.delete(id); throw Object.assign(new Error('net'), { code: 'offline' }); } return new Uint8Array([37, 80, 68, 70]); }
export function reset() { Object.assign(state, { token: true, files: [], failRead: new Set(), reads: [] }); }
