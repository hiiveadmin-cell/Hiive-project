export const LOGIN_PATH = '/login';
export const SIGNUP_PATH = '/signup';

export function normalizeLegacyHashPath(hash: string): string | null {
  if (!hash.startsWith('#/')) return null;
  const raw = hash.slice(1);
  if (raw === '/admin/login' || raw.startsWith('/admin/login?')) {
    return raw.replace('/admin/login', LOGIN_PATH);
  }
  if (raw === '/admin/signup' || raw.startsWith('/admin/signup?')) {
    return raw.replace('/admin/signup', SIGNUP_PATH);
  }
  return raw;
}
