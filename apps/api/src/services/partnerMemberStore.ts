import {
  applyPartnerDefaultsToJuryRecord,
  applyPartnerDefaultsToMentorRecord,
  buildApprovedPartnerJuryRecord,
  buildApprovedPartnerMentorRecord,
  type AdminState,
  type AdminUser,
  type JuryMemberRecord,
  type MentorRecord,
  type PartnerMemberOptionalFields,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';
import {
  linkMentorAccount,
  mapMentorRowToRecord,
  persistMentorDecisionInSupabase,
  syncMentorsFromSupabase,
  upsertMentorInSupabase,
} from './mentorStore.js';
import {
  linkJuryAccount,
  mapJuryRowToRecord,
  persistJuryDecisionInSupabase,
  syncJuryFromSupabase,
  upsertJuryInSupabase,
} from './juryStore.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ensureProfileForApprovedMember(
  user: AdminUser,
  record: { id: string; email: string; mobile: string; name: string; hacks: string[] },
  role: 'mentor' | 'jury'
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const cleanEmail = record.email.trim().toLowerCase();
  const isRecordUuid = UUID_RE.test(record.id);
  const { data: existingProf } = await sb
    .from('profiles')
    .select('id')
    .eq('email', cleanEmail)
    .maybeSingle();

  const patch: Record<string, unknown> = {
    full_name: record.name,
    email: cleanEmail,
    mobile: record.mobile || null,
    role,
    hackathon_scope: record.hacks,
    active: true,
    ...(isRecordUuid
      ? role === 'mentor'
        ? { mentor_id: record.id }
        : { jury_id: record.id }
      : {}),
  };

  if (existingProf?.id) {
    const { error } = await sb.from('profiles').update(patch).eq('id', existingProf.id);
    if (error?.code === '42703') {
      const { jury_id: _omitted, ...fallbackPatch } = patch;
      await sb.from('profiles').update(fallbackPatch).eq('id', existingProf.id);
    }
    return;
  }

  const insertPayload: Record<string, unknown> = {
    legacy_id: user.id,
    ...patch,
  };
  const { error } = await sb.from('profiles').insert(insertPayload);
  if (error?.code === '42703') {
    const { jury_id: _omitted, ...fallbackInsert } = insertPayload;
    await sb.from('profiles').insert(fallbackInsert);
  }
}

function extractOptionalPartnerFields(
  body: Record<string, unknown>
): PartnerMemberOptionalFields {
  const optStr = (key: string, alt?: string): string | undefined => {
    if (key in body) return String(body[key] ?? '').trim();
    if (alt && alt in body) return String(body[alt] ?? '').trim();
    return undefined;
  };
  return {
    sal: optStr('sal', 'salutation'),
    org: optStr('org', 'org_name'),
    orgt: optStr('orgt', 'org_type'),
    orgEmail: optStr('orgEmail', 'org_email'),
    orgCity: optStr('orgCity', 'org_city'),
    desig: optStr('desig', 'designation'),
    dept: optStr('dept', 'department'),
    city: optStr('city'),
    state: optStr('state'),
    bio: optStr('bio'),
    hours: optStr('hours', 'hours_per_month'),
    mode: optStr('mode', 'mentoring_mode') ?? optStr('evaluation_mode'),
    ...(Array.isArray(body.hacks) ? { hacks: body.hacks.map((v) => String(v)) } : {}),
    ...(Array.isArray(body.langs) ? { langs: body.langs.map((v) => String(v)) } : {}),
    ...(Array.isArray(body.doms) ? { doms: body.doms.map((v) => String(v)) } : {}),
    ...(Array.isArray(body.areas) ? { areas: body.areas.map((v) => String(v)) } : {}),
    ...(body.exp !== undefined ? { exp: Number(body.exp) || 0 } : {}),
  };
}

export async function createPartnerApprovedMentor(
  state: AdminState,
  partnerUser: AdminUser,
  body: Record<string, unknown>
): Promise<MentorRecord> {
  const cleanEmail = String(body.email || '').trim().toLowerCase();
  const existing = state.mentors.find(
    (m) => m.email.trim().toLowerCase() === cleanEmail
  );
  const optionalFields = extractOptionalPartnerFields(body);

  const approvedCandidate = buildApprovedPartnerMentorRecord({
    partnerUser,
    id: existing?.id,
    ref: existing?.ref,
    name: String(body.name || existing?.name || ''),
    email: cleanEmail,
    mobile: String(body.mobile || body.phone || existing?.mobile || ''),
    optionalFields,
  });

  const saved = await upsertMentorInSupabase(approvedCandidate);
  saved.status = 'approved';
  saved.partnerId = partnerUser.id;
  saved.decided = approvedCandidate.decided;

  const idx = state.mentors.findIndex(
    (m) => m.id === saved.id || m.email.trim().toLowerCase() === cleanEmail
  );
  if (idx >= 0) state.mentors[idx] = saved;
  else state.mentors.unshift(saved);

  const linkedUser = linkMentorAccount(state.users, saved);
  await ensureProfileForApprovedMember(linkedUser, saved, 'mentor');
  return saved;
}

export async function associateMentorWithPartnerAutoApprove(
  state: AdminState,
  partnerUser: AdminUser,
  email: string
): Promise<{ ok: true; mentor: MentorRecord } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  await syncMentorsFromSupabase(state);
  let target = state.mentors.find((m) => m.email.trim().toLowerCase() === cleanEmail);

  const sb = getSupabaseAdmin();
  if (!target && sb) {
    const { data } = await sb
      .from('mentors')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (data) {
      target = mapMentorRowToRecord(data as Record<string, unknown>);
      state.mentors.unshift(target);
    }
  }

  if (!target) {
    const userAcct = state.users.find(
      (u) => u.role === 'mentor' && u.email.trim().toLowerCase() === cleanEmail
    );
    if (!userAcct) {
      return { ok: false, error: 'No mentor found with this email.' };
    }
    const created = await createPartnerApprovedMentor(state, partnerUser, {
      name: userAcct.name,
      email: userAcct.email,
      mobile: '',
    });
    return { ok: true, mentor: created };
  }

  const approved = applyPartnerDefaultsToMentorRecord(target, partnerUser);
  Object.assign(target, approved);

  if (sb) {
    const patch = {
      partner_id: partnerUser.id,
      assoc_org: true,
      org_name: target.org,
      org_type: target.orgt,
      org_email: target.orgEmail,
      status: 'approved',
      decided_at: target.decided?.at || new Date().toISOString(),
      decision_note: target.decided?.note || 'Approved automatically via Partner association',
    };
    const { error } = await sb
      .from('mentors')
      .update(patch)
      .eq('email', cleanEmail);
    if (error?.code === '42703') {
      const { partner_id: _omitted, ...legacyPatch } = patch;
      await sb.from('mentors').update(legacyPatch).eq('email', cleanEmail);
    }
    await persistMentorDecisionInSupabase(target);
  }

  const linkedUser = linkMentorAccount(state.users, target);
  await ensureProfileForApprovedMember(linkedUser, target, 'mentor');
  return { ok: true, mentor: target };
}

export async function createPartnerApprovedJury(
  state: AdminState,
  partnerUser: AdminUser,
  body: Record<string, unknown>
): Promise<JuryMemberRecord> {
  state.juryMembers = state.juryMembers || [];
  const cleanEmail = String(body.email || '').trim().toLowerCase();
  const existing = state.juryMembers.find(
    (j) => j.email.trim().toLowerCase() === cleanEmail
  );
  const optionalFields = extractOptionalPartnerFields(body);

  const approvedCandidate = buildApprovedPartnerJuryRecord({
    partnerUser,
    id: existing?.id,
    ref: existing?.ref,
    name: String(body.name || existing?.name || ''),
    email: cleanEmail,
    mobile: String(body.mobile || body.phone || existing?.mobile || ''),
    optionalFields,
  });

  const saved = await upsertJuryInSupabase(approvedCandidate);
  saved.status = 'approved';
  saved.partnerId = partnerUser.id;
  saved.decided = approvedCandidate.decided;

  const idx = state.juryMembers.findIndex(
    (j) => j.id === saved.id || j.email.trim().toLowerCase() === cleanEmail
  );
  if (idx >= 0) state.juryMembers[idx] = saved;
  else state.juryMembers.unshift(saved);

  const linkedUser = linkJuryAccount(state.users, saved);
  await ensureProfileForApprovedMember(linkedUser, saved, 'jury');
  return saved;
}

export async function associateJuryWithPartnerAutoApprove(
  state: AdminState,
  partnerUser: AdminUser,
  email: string
): Promise<{ ok: true; jury: JuryMemberRecord } | { ok: false; error: string }> {
  state.juryMembers = state.juryMembers || [];
  const cleanEmail = email.trim().toLowerCase();
  await syncJuryFromSupabase(state);

  let target = state.juryMembers.find((j) => j.email.trim().toLowerCase() === cleanEmail);
  const sb = getSupabaseAdmin();

  if (!target && sb) {
    const { data } = await sb
      .from('jury_members')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (data) {
      target = mapJuryRowToRecord(data as Record<string, unknown>);
      state.juryMembers.unshift(target);
    }
  }

  if (!target) {
    const userAcct = state.users.find(
      (u) => u.role === 'jury' && u.email.trim().toLowerCase() === cleanEmail
    );
    if (!userAcct) {
      return { ok: false, error: 'No jury member found with this email.' };
    }
    const created = await createPartnerApprovedJury(state, partnerUser, {
      name: userAcct.name,
      email: userAcct.email,
      mobile: '',
    });
    return { ok: true, jury: created };
  }

  const updated = applyPartnerDefaultsToJuryRecord(target, partnerUser);
  Object.assign(target, updated);

  if (sb) {
    const patch = {
      partner_id: partnerUser.id,
      assoc_org: true,
      org_name: target.org,
      org_type: target.orgt,
      org_email: target.orgEmail,
      status: 'approved',
      decided_at: target.decided?.at || new Date().toISOString(),
      decision_note: target.decided?.note || 'Approved automatically via Partner association',
    };
    const { error } = await sb
      .from('jury_members')
      .update(patch)
      .eq('email', cleanEmail);
    if (error?.code === '42703') {
      const { partner_id: _omitted, ...legacyPatch } = patch;
      await sb.from('jury_members').update(legacyPatch).eq('email', cleanEmail);
    }
    await persistJuryDecisionInSupabase(target);
  }

  const linkedUser = linkJuryAccount(state.users, target);
  await ensureProfileForApprovedMember(linkedUser, target, 'jury');
  return { ok: true, jury: target };
}

export async function removeJuryAssociationForPartner(
  state: AdminState,
  juryId: string
): Promise<void> {
  state.juryMembers = state.juryMembers || [];
  const local = state.juryMembers.find((j) => j.id === juryId);
  if (local) {
    delete local.partnerId;
  }
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb
      .from('jury_members')
      .update({ partner_id: null })
      .eq('id', juryId);
    if (error && error.code !== '42703') {
      console.error('[partnerMemberStore] Failed to unlink partner jury:', error);
    }
  }
}
