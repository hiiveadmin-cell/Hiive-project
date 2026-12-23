import { SESSION_TTL_MS } from '@hiive/shared';

const SES_KEY = 'hiive-admin-session';
const TOKEN_KEY = 'hiive-api-token';

interface StoredSession {
  uid: string;
  exp: number;
}

export function loadPersistedSession(): { uid: string | null; expired: boolean } {
  try {
    const raw = localStorage.getItem(SES_KEY) ?? sessionStorage.getItem(SES_KEY);
    if (!raw) return { uid: null, expired: false };
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.uid || typeof parsed.exp !== 'number') {
      clearPersistedSession();
      return { uid: null, expired: false };
    }
    if (Date.now() > parsed.exp) {
      clearPersistedSession();
      return { uid: null, expired: true };
    }
    localStorage.setItem(SES_KEY, JSON.stringify({ uid: parsed.uid, exp: parsed.exp }));
    sessionStorage.removeItem(SES_KEY);
    return { uid: parsed.uid, expired: false };
  } catch {
    return { uid: null, expired: false };
  }
}

export function savePersistedSession(uid: string): void {
  const payload = JSON.stringify({ uid, exp: Date.now() + SESSION_TTL_MS });
  try {
    localStorage.setItem(SES_KEY, payload);
    sessionStorage.removeItem(SES_KEY);
  } catch {
    return;
  }
}

export function clearPersistedSession(): void {
  try {
    localStorage.removeItem(SES_KEY);
    sessionStorage.removeItem(SES_KEY);
  } catch {
    return;
  }
}

export function isPersistedSessionExpired(): boolean {
  try {
    const raw = localStorage.getItem(SES_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      clearPersistedSession();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function readPersistedApiToken(): string | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
    if (token && !localStorage.getItem(TOKEN_KEY)) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    }
    return token;
  } catch {
    return null;
  }
}

export function writePersistedApiToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    return;
  }
}
