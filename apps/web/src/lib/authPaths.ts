export const LOGIN_PATH = '/login';

export function normalizeLegacyHashPath(hash: string): string | null {
  if (!hash.startsWith('#/')) return null;
  const raw = hash.slice(1);
  if (raw === '/admin/login' || raw.startsWith('/admin/login?')) {
    return raw.replace('/admin/login', LOGIN_PATH);
  }
  return raw;
}
