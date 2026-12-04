// Lažni drive.js: imenovani fajlovi u folderu „Gitara“ (u memoriji), kopije i vraćanje.
export const BK_FULL = 'MARLI – cela aplikacija.json', BK_SONGS = 'MARLI – pesme.json';
export const BACKUP_SETTINGS = ['setlists', 'folders', 'practice'];
export const files = new Map(); // ime → { id, name, body, modifiedTime }
export const calls = [];
export const state = { online: true, songs: [], deleted: [], restored: null };
let nid = 1;
export async function fileToken() { return 'tok'; }
export async function backupSongs() { return structuredClone(state.songs); }
export async function backupDeleted() { return structuredClone(state.deleted); }
export async function listNamed(prefix) { calls.push(['list', prefix]); return [...files.values()].filter((f) => f.name.startsWith(prefix)).map((f) => ({ id: f.id, name: f.name, modifiedTime: f.modifiedTime })); }
export async function saveNamedQuiet(name, body) { calls.push(['save', name]); if (!state.online) return null; const at = Date.now(); const old = [...files.values()].find((f) => f.name === name); files.set(old ? old.id : 'd' + nid++, { id: old ? old.id : 'd' + (nid - 1), name, body, modifiedTime: new Date(at).toISOString() }); return at; }
export async function saveNamed(name, body) { return saveNamedQuiet(name, body); }
export async function deleteFileId(id) { calls.push(['del', id]); files.delete(id); }
export async function peekNamed(name) { const f = [...files.values()].find((x) => x.name === name); return f ? { modified: Date.parse(f.modifiedTime) } : null; }
export function parseBackupData(data) { if (!data || !Array.isArray(data.songs)) throw new Error('not a backup'); const st = {}; for (const k of BACKUP_SETTINGS) if (data.settings && k in data.settings) st[k] = data.settings[k]; return { songs: data.songs, settings: st, modified: 0 }; }
export async function applyRestore(parsed, mode, o) { state.restored = { parsed, mode, o }; }
export const formatDate = (ms) => new Date(ms).toISOString();
export function reset() { files.clear(); calls.length = 0; if (typeof folder !== "undefined") folder.length = 0; Object.assign(state, { online: true, songs: [], deleted: [], restored: null }); nid = 1; }
// folder „MARLI“ na Drive-u (PDF-ovi, kopije): saveToFolder / folderFiles
export const folder = [];
export async function saveToFolder(name, blob, mime) { calls.push(['folder', name]); const now = new Date().toISOString(); folder.push({ id: 'p' + folder.length, name, mime, createdTime: now, modifiedTime: now }); return true; }
export async function folderFiles() { return structuredClone(folder); }
