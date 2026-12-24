import { notifyUnauthorizedApiResponse } from './sessionGuard';
import { readPersistedApiToken, writePersistedApiToken } from './sessionPersistence';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || '';

export function hasApiBackend(): boolean {
  return Boolean(API_BASE);
}

export function getApiToken(): string | null {
  return readPersistedApiToken();
}

export function setApiToken(token: string | null): void {
  writePersistedApiToken(token);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  if (!API_BASE) {
    return { ok: false, status: 0, error: 'API URL is not configured.' };
  }
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getApiToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      notifyUnauthorizedApiResponse(path, res.status);
      return { ok: false, status: res.status, error: json.error || `Request failed (${res.status})` };
    }
    return { ok: true, data: json };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
