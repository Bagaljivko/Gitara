// Lažni ui.js: beleži prozore i poruke; odgovor prozora zadaje test (answers.push(vrednost)).
export const dialogs = [], toasts = [], answers = [];
export async function dialog(o) { dialogs.push(o); return answers.length ? answers.shift() : null; }
export function toast(msg, kind) { toasts.push({ msg, kind }); }
export async function pickFile() { return null; }
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function reset() { dialogs.length = toasts.length = answers.length = 0; }
