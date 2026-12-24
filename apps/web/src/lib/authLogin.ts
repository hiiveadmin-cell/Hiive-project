import type { AdminUser } from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';
import { supabase } from './supabase';

export type VerifyCredentialsFn = (
  identifier: string,
  password: string
) => { ok: true; user: AdminUser } | { ok: false; error: string };

export type LoginAuthResult =
  | { ok: true; user: AdminUser; token?: string }
  | { ok: false; error: string; countAgainstLockout?: boolean };

export async function authenticateWithPassword(
  identifier: string,
  password: string,
  verifyCredentials: VerifyCredentialsFn
): Promise<LoginAuthResult> {
  const clean = identifier.trim();

  if (hasApiBackend()) {
    const res = await apiFetch<{ token?: string; user?: AdminUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: clean, password }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    if (res.data.token && res.data.user) {
      if (supabase) {
        // Partners are saved in Supabase, so it needs its own session
        const { error } = await supabase.auth.signInWithPassword({
          email: res.data.user.email,
          password,
        });
        if (error && ['admin', 'superadmin'].includes(res.data.user.role)) {
          window.alert(`Supabase sign-in failed: ${error.message}`);
        }
      }
      return { ok: true, user: res.data.user, token: res.data.token };
    }
    return { ok: false, error: 'Unable to sign in right now. Please try again.' };
  }

  if (supabase && clean.includes('@')) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: clean,
      password,
    });
    if (error) {
      return { ok: false, error: error.message, countAgainstLockout: true };
    }
    const meta = data.user?.user_metadata as
      | { name?: string; user_id?: string; role?: AdminUser['role'] }
      | undefined;
    const role: AdminUser['role'] = meta?.role || 'participant';
    const sbUser: AdminUser = {
      id: meta?.user_id || data.user?.id || clean.split('@')[0],
      name: meta?.name || clean.split('@')[0],
      email: clean,
      role,
      hacks: role === 'admin' || role === 'superadmin' ? ['*'] : ['biodegradable-packaging'],
      active: true,
      last: new Date().toISOString(),
    };
    return { ok: true, user: sbUser };
  }

  const res = verifyCredentials(clean, password);
  if (!res.ok) {
    return { ok: false, error: res.error, countAgainstLockout: true };
  }
  return { ok: true, user: res.user };
}