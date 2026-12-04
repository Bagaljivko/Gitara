// Lažni backups.js (za module koji samo pokreću dnevnu kopiju).
export const calls = [];
export async function autoBackup() { calls.push('auto'); return 'saved'; }
