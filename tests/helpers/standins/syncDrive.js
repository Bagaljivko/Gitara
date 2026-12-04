// Lažni syncDrive.js: skrivena fascikla na Drive-u = memDrive iz syncFakes; svaki poziv prvo traži ključ (kao pravi).
import { memDrive } from '../syncFakes.mjs';
export const state = { drive: memDrive(), calls: 0 };
export function createDrive(getToken) {
  const wrap = {};
  for (const k of ['startToken', 'changes', 'list', 'get', 'put', 'del']) wrap[k] = async (...a) => { state.calls++; await getToken(false); return state.drive.remote[k](...a); };
  wrap.about = async () => { await getToken(false); return { id: 'acct', email: 'test@example.invalid' }; };
  return wrap;
}
export function reset() { state.drive = memDrive(); state.calls = 0; }
