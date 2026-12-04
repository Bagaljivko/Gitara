// Lažni driveGate.js: Google ne traži pauzu, posao „nije rađen skoro“ (menja test).
export const state = { cooling: false, ran: {} };
export const cooling = () => state.cooling;
export const coolLeft = () => 0;
export const ranRecently = (k, ms) => Date.now() - (state.ran[k] || 0) < ms;
export const markRan = (k) => { state.ran[k] = Date.now(); };
