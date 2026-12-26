import {
  can,
  type AdminState,
  type AdminUser,
  type JuryMemberRecord,
  type JuryStatus,
  type MentorCert,
  type MentorEducation,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string | undefined): boolean {
  return Boolean(value && UUID_RE.test(value));
}

function isMissingRelationOrColumn(error: { code?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || error.code === '42703';
}

function toDbRow(record: JuryMemberRecord) {
  return {
    ...(isUuid(record.id) ? { id: record.id } : {}),
    ref_code: record.ref,
    salutation: record.sal || null,
    full_name: record.name,
    gender: record.gender || null,
    nationality: record.nat || null,
    email: record.email.trim().toLowerCase(),
    mobile: record.mobile,
    state: record.state ?? '',
    city: record.city ?? '',
    linkedin_url: record.li || null,
    id_type: record.idt ?? '',
    id_file_path: record.idf || null,
    photo_path: record.photo || null,
    education: record.edu || [],
    certifications: record.certs || [],
    cert_files: record.certFiles || [],
    assoc_org: record.assoc !== 'no',
    org_name: record.org || null,
    org_type: record.orgt || null,
    designation: record.desig || null,
    department: record.dept || null,
    org_city: record.orgCity || null,
    org_since: record.orgSince || null,
    org_email: record.orgEmail || null,
    noc_file_path: record.noc || null,
    freelance_status: record.free || null,
    experience_years: Number(record.exp) || 0,
    prev_judged: record.prevEval || null,
    prev_judged_details: record.prevEvalDet || null,
    domains: record.doms || [],
    expertise_areas: record.areas || [],
    research_summary: record.research || '',
    publications_count: Number.parseInt(record.pubs || '0', 10) || 0,
    patents_count: Number.parseInt(record.pat || '0', 10) || 0,
    scholar_url: record.scholar || null,
    bio: record.bio || '',
    hackathons: record.hacks || [],
    evaluation_mode: record.mode ?? '',
    languages: Array.isArray(record.langs) ? record.langs : [],
    cv_file_path: record.cv || null,
    status: record.status,
    decision_reason: record.decided?.reason || null,
    decision_note: record.decided?.note || null,
    decided_at: record.decided?.at || null,
    is_sample: Boolean(record.sample),
    ...(record.partnerId ? { partner_id: record.partnerId } : {}),
  };
}

export function mapJuryRowToRecord(row: Record<string, unknown>): JuryMemberRecord {
  const statusRaw = String(row.status || 'pending');
  const status: JuryStatus =
    statusRaw === 'approved' || statusRaw === 'rejected' ? statusRaw : 'pending';
  const decidedAt = row.decided_at ? String(row.decided_at) : '';
  const decReason = row.decision_reason ? String(row.decision_reason) : '';
  const decNote = row.decision_note ? String(row.decision_note) : '';

  return {
    id: String(row.id || ''),
    ref: String(row.ref_code || ''),
    sal: String(row.salutation || ''),
    name: String(row.full_name || ''),
    gender: String(row.gender || ''),
    nat: String(row.nationality || ''),
    email: String(row.email || ''),
    mobile: String(row.mobile || ''),
    state: String(row.state || ''),
    city: String(row.city || ''),
    li: String(row.linkedin_url || ''),
    idt: String(row.id_type || ''),
    idf: String(row.id_file_path || ''),
    photo: String(row.photo_path || ''),
    edu: Array.isArray(row.education) ? (row.education as MentorEducation[]) : [],
    certs: Array.isArray(row.certifications) ? (row.certifications as MentorCert[]) : [],
    certFiles: Array.isArray(row.cert_files) ? (row.cert_files as string[]) : [],
    assoc: row.assoc_org === false ? 'no' : 'yes',
    org: String(row.org_name || ''),
    orgt: String(row.org_type || ''),
    desig: String(row.designation || ''),
    dept: String(row.department || ''),
    orgCity: String(row.org_city || ''),
    orgSince: String(row.org_since || ''),
    orgEmail: String(row.org_email || ''),
    noc: String(row.noc_file_path || ''),
    free: String(row.freelance_status || ''),
    exp: Number(row.experience_years || 0),
    prevEval: String(row.prev_judged || ''),
    prevEvalDet: String(row.prev_judged_details || ''),
    doms: Array.isArray(row.domains) ? (row.domains as string[]) : [],
    areas: Array.isArray(row.expertise_areas) ? (row.expertise_areas as string[]) : [],
    research: String(row.research_summary || ''),
    pubs: row.publications_count != null && Number(row.publications_count) > 0 ? String(row.publications_count) : '',
    pat: row.patents_count != null && Number(row.patents_count) > 0 ? String(row.patents_count) : '',
    scholar: String(row.scholar_url || ''),
    bio: String(row.bio || ''),
    hacks: Array.isArray(row.hackathons) ? (row.hackathons as string[]) : [],
    mode: String(row.evaluation_mode || ''),
    langs: Array.isArray(row.languages) ? (row.languages as string[]) : [],
    cv: String(row.cv_file_path || ''),
    status,
    at: row.created_at ? String(row.created_at) : new Date().toISOString(),
    sample: Boolean(row.is_sample),
    ...(row.partner_id ? { partnerId: String(row.partner_id) } : {}),
    ...(decidedAt || decReason || decNote
      ? {
          decided: {
            by: String(row.decided_by || 'Admin'),
            at: decidedAt,
            ...(decReason ? { reason: decReason } : {}),
            ...(decNote ? { note: decNote } : {}),
          },
        }
      : {}),
  };
}

export async function syncJuryFromSupabase(state: AdminState): Promise<void> {
  state.juryMembers = state.juryMembers || [];
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    const { data: rows, error } = await sb
      .from('jury_members')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (!isMissingRelationOrColumn(error)) {
        console.error('[juryStore] Failed to load jury_members from Supabase:', error);
      }
      return;
    }
    if (!rows) return;

    const hydrated = (rows as Array<Record<string, unknown>>).map(mapJuryRowToRecord);
    const seenEmails = new Set(hydrated.map((j) => j.email.trim().toLowerCase()));
    const remaining = state.juryMembers.filter(
      (j) => !j.sample && !seenEmails.has(j.email.trim().toLowerCase())
    );
    state.juryMembers = [...hydrated, ...remaining];

    for (const jury of hydrated) {
      const user = state.users.find(
        (u) =>
          u.role === 'jury' &&
          (u.juryId === jury.id ||
            u.email.trim().toLowerCase() === jury.email.trim().toLowerCase())
      );
      if (user) {
        user.juryId = jury.id;
        if (jury.status === 'approved') {
          user.active = true;
          if (jury.hacks.length) {
            user.hacks = [...jury.hacks];
          }
        }
      }
    }
  } catch (err) {
    console.error('[juryStore] Failed to hydrate jury_members from Supabase:', err);
  }
}

export async function upsertJuryInSupabase(record: JuryMemberRecord): Promise<JuryMemberRecord> {
  const sb = getSupabaseAdmin();
  if (!sb) return record;

  const dbRow = toDbRow(record);
  let { data, error } = await sb
    .from('jury_members')
    .upsert(dbRow, { onConflict: 'email' })
    .select('*')
    .single();

  if (error?.code === '42703') {
    const { partner_id: _omitted, ...legacyRow } = dbRow as Record<string, unknown>;
    const retry = await sb
      .from('jury_members')
      .upsert(legacyRow, { onConflict: 'email' })
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    if (isMissingRelationOrColumn(error)) {
      return record;
    }
    throw new Error(error.message || 'Failed to persist jury profile');
  }
  if (!data) {
    return record;
  }

  const saved = mapJuryRowToRecord(data as Record<string, unknown>);
  if (!saved.partnerId && record.partnerId) {
    saved.partnerId = record.partnerId;
  }
  if (isUuid(saved.id)) {
    const profilePatch: Record<string, unknown> = { jury_id: saved.id };
    if (saved.status === 'approved') {
      profilePatch.hackathon_scope = saved.hacks;
      profilePatch.active = true;
    }
    const { error: profErr } = await sb
      .from('profiles')
      .update(profilePatch)
      .eq('email', saved.email.trim().toLowerCase());
    if (profErr && !isMissingRelationOrColumn(profErr)) {
      console.error('[juryStore] Failed to update profile jury_id:', profErr);
    }
  }
  return saved;
}

export function sanitizeVerifiedJuryPatch(body: Record<string, unknown>): Partial<JuryMemberRecord> {
  const assoc = body.assoc === 'no' || body.assoc_org === false ? 'no' : 'yes';

  return {
    state: String(body.state || '').trim(),
    city: String(body.city || '').trim(),
    mobile: String(body.mobile || '').trim(),
    li: String(body.li ?? body.linkedin_url ?? '').trim(),
    photo: String(body.photo ?? body.photo_path ?? '').trim(),
    assoc,
    org: assoc === 'yes' ? String(body.org ?? body.org_name ?? '').trim() : '',
    orgt: assoc === 'yes' ? String(body.orgt ?? body.org_type ?? '').trim() : '',
    desig: assoc === 'yes' ? String(body.desig ?? body.designation ?? '').trim() : '',
    dept: assoc === 'yes' ? String(body.dept ?? body.department ?? '').trim() : '',
    orgCity: assoc === 'yes' ? String(body.orgCity ?? body.org_city ?? '').trim() : '',
    orgSince: assoc === 'yes' ? String(body.orgSince ?? body.org_since ?? '').trim() : '',
    orgEmail: assoc === 'yes' ? String(body.orgEmail ?? body.org_email ?? '').trim() : '',
    noc: assoc === 'yes' ? String(body.noc ?? body.noc_file_path ?? '').trim() : '',
    free: assoc === 'no' ? String(body.free ?? body.freelance_status ?? '').trim() : '',
    areas: Array.isArray(body.areas ?? body.expertise_areas)
      ? ((body.areas ?? body.expertise_areas) as unknown[]).map((v) => String(v))
      : [],
    langs: Array.isArray(body.langs ?? body.languages)
      ? ((body.langs ?? body.languages) as unknown[]).map((v) => String(v))
      : [],
  };
}

export async function updateVerifiedJuryInSupabase(
  existing: JuryMemberRecord,
  patch: Partial<JuryMemberRecord>
): Promise<JuryMemberRecord> {
  const updated: JuryMemberRecord = {
    ...existing,
    ...patch,
  };

  const sb = getSupabaseAdmin();
  if (!sb) return updated;

  const { data, error } = await sb
    .from('jury_members')
    .update({
      state: updated.state,
      city: updated.city,
      mobile: updated.mobile,
      linkedin_url: updated.li || null,
      photo_path: updated.photo || null,
      assoc_org: updated.assoc !== 'no',
      org_name: updated.org || null,
      org_type: updated.orgt || null,
      designation: updated.desig || null,
      department: updated.dept || null,
      org_city: updated.orgCity || null,
      org_since: updated.orgSince || null,
      org_email: updated.orgEmail || null,
      noc_file_path: updated.noc || null,
      freelance_status: updated.free || null,
      expertise_areas: updated.areas,
      languages: updated.langs,
    })
    .eq('email', existing.email.trim().toLowerCase())
    .select('*')
    .single();

  if (error) {
    if (isMissingRelationOrColumn(error)) return updated;
    throw new Error(error.message || 'Failed to update verified jury details');
  }
  return data ? mapJuryRowToRecord(data as Record<string, unknown>) : updated;
}

export async function persistJuryDecisionInSupabase(
  jury: JuryMemberRecord
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const payload = {
    status: jury.status,
    decided_at: jury.decided?.at || null,
    decision_reason: jury.decided?.reason || null,
    decision_note: jury.decided?.note || null,
  };

  const query = isUuid(jury.id)
    ? sb.from('jury_members').update(payload).eq('id', jury.id)
    : sb.from('jury_members').update(payload).eq('email', jury.email.trim().toLowerCase());

  const { error } = await query;
  if (error && !isMissingRelationOrColumn(error)) {
    console.error('[juryStore] Failed to update jury decision in Supabase:', error);
  }

  if (jury.status === 'approved') {
    const profilePatch: Record<string, unknown> = {
      hackathon_scope: jury.hacks,
      active: true,
      ...(isUuid(jury.id) ? { jury_id: jury.id } : {}),
    };
    const { error: profErr } = await sb
      .from('profiles')
      .update(profilePatch)
      .eq('email', jury.email.trim().toLowerCase());
    if (profErr && profErr.code === '42703') {
      await sb
        .from('profiles')
        .update({ hackathon_scope: jury.hacks, active: true })
        .eq('email', jury.email.trim().toLowerCase());
    }
  }
}

export function linkJuryAccount(
  users: AdminUser[],
  jury: JuryMemberRecord
): AdminUser {
  let acct = users.find(
    (x) =>
      x.juryId === jury.id ||
      x.email.trim().toLowerCase() === jury.email.trim().toLowerCase()
  );
  if (!acct) {
    acct = {
      id: 'u' + Date.now().toString(36),
      name: `${jury.sal ? jury.sal + ' ' : ''}${jury.name}`,
      email: jury.email,
      role: 'jury',
      hacks: [...jury.hacks],
      active: true,
      juryId: jury.id,
    };
    users.push(acct);
  } else {
    acct.active = true;
    acct.role = 'jury';
    acct.juryId = jury.id;
    acct.hacks = [...jury.hacks];
  }
  return acct;
}

export function buildJuryRecordFromPayload(
  body: Record<string, unknown>,
  defaults: { id?: string; ref?: string; email?: string; name?: string; at?: string }
): JuryMemberRecord {
  const email = String(defaults.email || body.email || '').trim().toLowerCase();
  const ref =
    defaults.ref ||
    String(body.ref || `HIV-JR-${String(Math.floor(100000 + Math.random() * 900000))}`);
  const id = defaults.id || String(body.id || `jr_${Date.now().toString(36)}`);
  const assoc = body.assoc === 'no' || body.assoc_org === false ? 'no' : 'yes';

  return {
    id,
    ref,
    sal: String(body.sal ?? body.salutation ?? ''),
    name: String(body.name ?? body.full_name ?? defaults.name ?? '').trim(),
    gender: String(body.gender ?? ''),
    nat: String(body.nat ?? body.nationality ?? ''),
    email,
    mobile: String(body.mobile ?? body.phone ?? '').trim(),
    state: String(body.state ?? '').trim(),
    city: String(body.city ?? '').trim(),
    li: String(body.li ?? body.linkedin_url ?? '').trim(),
    idt: String(body.idt ?? body.id_type ?? ''),
    idf: String(body.idf ?? body.id_file_path ?? ''),
    photo: String(body.photo ?? body.photo_path ?? ''),
    edu: Array.isArray(body.edu) ? (body.edu as MentorEducation[]) : [],
    certs: Array.isArray(body.certs) ? (body.certs as MentorCert[]) : [],
    certFiles: Array.isArray(body.certFiles) ? (body.certFiles as string[]) : [],
    assoc,
    org: String(body.org ?? body.org_name ?? ''),
    orgt: String(body.orgt ?? body.org_type ?? ''),
    desig: String(body.desig ?? body.designation ?? ''),
    dept: String(body.dept ?? body.department ?? ''),
    orgCity: String(body.orgCity ?? body.org_city ?? ''),
    orgSince: String(body.orgSince ?? body.org_since ?? ''),
    orgEmail: String(body.orgEmail ?? body.org_email ?? ''),
    noc: String(body.noc ?? body.noc_file_path ?? ''),
    free: String(body.free ?? body.freelance_status ?? ''),
    exp: Number(body.exp ?? body.experience_years ?? 0),
    prevEval: String(body.prevEval ?? body.prev_judged ?? ''),
    prevEvalDet: String(body.prevEvalDet ?? body.prev_judged_details ?? ''),
    doms: Array.isArray(body.doms) ? (body.doms as string[]) : [],
    areas: Array.isArray(body.areas) ? (body.areas as string[]) : [],
    research: String(body.research ?? body.research_summary ?? ''),
    pubs: String(body.pubs ?? body.publications_count ?? ''),
    pat: String(body.pat ?? body.patents_count ?? ''),
    scholar: String(body.scholar ?? body.scholar_url ?? ''),
    bio: String(body.bio ?? ''),
    hacks: Array.isArray(body.hacks) ? (body.hacks as string[]) : [],
    mode: String(body.mode ?? body.evaluation_mode ?? ''),
    langs: Array.isArray(body.langs) ? (body.langs as string[]) : [],
    cv: String(body.cv ?? body.cv_file_path ?? ''),
    status: 'pending',
    at: defaults.at || new Date().toISOString(),
    sample: false,
  };
}

export function resolveVisibleJuryForUser(
  user: AdminUser,
  juryMembers: JuryMemberRecord[]
): JuryMemberRecord[] {
  if (can('juryMembers', user)) {
    return juryMembers;
  }
  if (user.role === 'partner') {
    return juryMembers
      .filter((j) => j.partnerId === user.id || j.status === 'approved')
      .map((j) =>
        j.partnerId === user.id
          ? j
          : {
              ...j,
              idf: '',
              noc: '',
            }
      );
  }
  if (user.role === 'jury') {
    const cleanEmail = user.email.trim().toLowerCase();
    return juryMembers.filter(
      (j) =>
        (user.juryId && j.id === user.juryId) ||
        j.email.trim().toLowerCase() === cleanEmail
    );
  }
  return [];
}
