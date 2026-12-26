import { checkLauncherAccess, SESSION_KEY, loginUrl } from './launcher-access.js';
export { SESSION_KEY, loginUrl };
export async function checkSession(storage = localStorage, request = fetch) { return await checkLauncherAccess(storage, request) ? 'approved' : 'login'; }
export function accessState(rows) { for (const state of ['aprobado', 'pendiente', 'rechazado']) { if (rows.some(row => row.estado === state)) return state; } return null; }

export async function launcherSession(storage = localStorage, request = fetch, pause = () => new Promise(resolve => setTimeout(resolve, 750))) {
  try {
    return await checkLauncherAccess(storage, request);
  } catch (error) {
    if (!(error instanceof TypeError) && !['TimeoutError','AbortError'].includes(error.name)) throw error;
    await pause();
    return checkLauncherAccess(storage, request);
  }
}
