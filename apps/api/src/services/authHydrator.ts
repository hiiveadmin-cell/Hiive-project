import type { AdminUser, PartnerSignupCategory, UserRole } from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';
import { dataStore } from './dataStore.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function resolveActiveUserForToken(uid: string): Promise<AdminUser | null> {
  const stateUsers = dataStore.getState().users;
  const existing = stateUsers.find((u) => u.id === uid);
  if (existing && !existing.active) return null;
  if (existing && existing.role !== 'partner') return existing;

  const sb = getSupabaseAdmin();
  if (!sb) return existing ?? null;

  try {
    // Partner memory mein hai, to database se dobara check karo
    if (existing) {
      const { data: row, error: rowError } = await sb
        .from('site_partners')
        .select('name')
        .eq('id', uid)
        .maybeSingle();
      if (rowError) return existing;
      if (row) {
        existing.name = String(row.name);
        return existing;
      }

      const { data: old, error: oldError } = await sb
        .from('profiles')
        .select('active')
        .eq('legacy_id', uid)
        .maybeSingle();
      if (oldError) return existing;
      if (old) return old.active === false ? null : existing;

      // Partner delete ho chuka hai
      const i = stateUsers.findIndex((u) => u.id === uid);
      if (i >= 0) stateUsers.splice(i, 1);
      return null;
    }

    const orFilter = UUID_RE.test(uid)
      ? `legacy_id.eq.${uid},auth_user_id.eq.${uid},id.eq.${uid}`
      : `legacy_id.eq.${uid}`;

    const { data: prof } = await sb
      .from('profiles')
      .select('legacy_id, full_name, email, role, partner_category, hackathon_scope, mentor_id, jury_id, active')
      .or(orFilter)
      .maybeSingle();

    if (prof) {
      if (prof.active === false) return null;
      const role = prof.role as UserRole;
      const hydrated: AdminUser = {
        id: uid,
        name: String(prof.full_name || prof.email || uid),
        email: String(prof.email || ''),
        role,
        hacks:
          Array.isArray(prof.hackathon_scope) && prof.hackathon_scope.length
            ? (prof.hackathon_scope as string[])
            : role === 'admin' || role === 'superadmin'
              ? ['*']
              : ['biodegradable-packaging'],
        active: true,
        ...(prof.partner_category ? { partnerCategory: prof.partner_category as PartnerSignupCategory } : {}),
        ...(prof.mentor_id ? { mentorId: String(prof.mentor_id) } : {}),
        ...(prof.jury_id ? { juryId: String(prof.jury_id) } : {}),
      };
      if (!stateUsers.some((u) => u.id === hydrated.id)) {
        stateUsers.push(hydrated);
      }
      return hydrated;
    }

    const { data: sp } = await sb.from('site_partners').select('id, name').eq('id', uid).maybeSingle();
    if (sp) {
      const partner: AdminUser = {
        id: uid,
        name: String(sp.name),
        email: (await sb.from('partner_accounts').select('email').eq('partner_id', uid).maybeSingle()).data?.email || uid + '@partner.hiive',
        role: 'partner',
        hacks: ['biodegradable-packaging'],
        active: true,
      };
      stateUsers.push(partner);
      return partner;
    }

    if (UUID_RE.test(uid)) {
      const { data, error } = await sb.auth.admin.getUserById(uid);
      if (!error && data?.user) {
        const meta = data.user.user_metadata as
          | { name?: string; role?: UserRole }
          | undefined;
        const role: UserRole = meta?.role || 'participant';
        const email = data.user.email || '';
        const hydrated: AdminUser = {
          id: uid,
          name: meta?.name || email.split('@')[0] || uid,
          email,
          role,
          hacks:
            role === 'admin' || role === 'superadmin'
              ? ['*']
              : ['biodegradable-packaging'],
          active: true,
        };
        if (!stateUsers.some((u) => u.id === hydrated.id)) {
          stateUsers.push(hydrated);
        }
        return hydrated;
      }
    }
  } catch (err) {
    console.error('[authHydrator] Failed to hydrate user for token:', err);
    return existing ?? null;
  }

  return null;
}