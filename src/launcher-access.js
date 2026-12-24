const BASE = 'https://hhenkvendzengggrgook.supabase.co';
const PUBLIC_KEY = 'sb_publishable_QSPDTmh3fd0FH-VvAjH5KQ_Rfvzr2x_';
export const SESSION_KEY = 'sb-hhenkvendzengggrgook-auth-token';
function readSession(storage) { try { return JSON.parse(storage.getItem(SESSION_KEY)); } catch { return null; } }
export function loginUrl(location) { return `/tmb-agent/auth/?returnTo=${encodeURIComponent(location.pathname + location.hash)}`; }
export async function checkLauncherAccess(storage = localStorage, request = fetch) {
  const session = readSession(storage);
  if (!session?.access_token || !Number.isFinite(session.expires_at) || session.expires_at * 1000 <= Date.now()) return null;
  const response = await request(`${BASE}/functions/v1/tmb-agent-admin`, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(12000),
    headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'capabilities' }),
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error('Servei d’accés no disponible');
  const data = await response.json();
  if (data?.ok !== true || typeof data.can_manage !== 'boolean') throw new Error('Resposta d’accés invàlida');
  try { const latest = JSON.parse(storage.getItem(SESSION_KEY)); if (latest?.access_token !== session.access_token) return null; } catch { return null; }
  return data;
}

export async function iphonePilotAllowed(storage = localStorage, request = fetch) {
  try {
    const current = readSession(storage);
    if (!(await checkLauncherAccess(storage, request))?.can_manage) return false;
    const response = await request(BASE + '/auth/v1/user', {
      headers: { apikey: PUBLIC_KEY, Authorization: 'Bearer ' + current.access_token },
      cache: 'no-store', signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return false;
    const { id } = await response.json();
    if (!id || id !== current.user?.id) return false;
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id)));
    return Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') ===
      'acc9bf26c3bbd9906956567686edc8914b5ad35140b09c7636a0bbd117e63f1f'
      && readSession(storage)?.access_token === current.access_token
      && current.expires_at * 1000 > Date.now();
  } catch { return false; }
}
