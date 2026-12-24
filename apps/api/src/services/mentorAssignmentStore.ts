import {
  mentorCapacity,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type AssignedMentorRef,
  type MentorRecord,
  type MentoringSession,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_MENTORS_PER_TEAM = 3;

export function isValidUuid(value: string | undefined | null): value is string {
  return Boolean(value && UUID_RE.test(value));
}

export function countMentorAssignedTeams(apps: ApplicationRecord[], mentorId: string): number {
  return apps.filter((a) => (a.mentors || []).some((m) => m.id === mentorId)).length;
}

export function validateMentorAssignment(
  app: ApplicationRecord,
  mentor: MentorRecord,
  apps: ApplicationRecord[]
): { ok: true } | { ok: false; error: string } {
  if (mentor.status !== 'approved') {
    return { ok: false, error: 'Only approved mentors can be assigned to a team.' };
  }
  if (!mentor.hacks.includes('*') && !mentor.hacks.includes(app.hack)) {
    return { ok: false, error: 'This mentor is not registered for this hackathon.' };
  }
  if ((app.mentors || []).some((m) => m.id === mentor.id)) {
    return { ok: false, error: 'This mentor is already assigned to this team.' };
  }
  if ((app.mentors || []).length >= MAX_MENTORS_PER_TEAM) {
    return { ok: false, error: 'A team can have at most 3 assigned mentors.' };
  }
  const capacity = mentorCapacity(mentor.hours);
  const currentLoad = countMentorAssignedTeams(apps, mentor.id);
  if (currentLoad >= capacity) {
    return {
      ok: false,
      error: `${mentor.name} has reached capacity (${currentLoad}/${capacity} teams).`,
    };
  }
  return { ok: true };
}

async function resolveProfileId(actor: AdminUser): Promise<string | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  const cleanEmail = actor.email.trim().toLowerCase();
  const { data } = await sb
    .from('profiles')
    .select('id')
    .or(`legacy_id.eq.${actor.id},email.eq.${cleanEmail}`)
    .maybeSingle();
  return data?.id ? String(data.id) : null;
}

export async function loadMentorAssignmentsByRef(): Promise<Map<string, AssignedMentorRef[]> | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  try {
    const [appsRes, assignRes, profilesRes] = await Promise.all([
      sb.from('applications').select('id, ref_code'),
      sb.from('mentor_assignments').select('application_id, mentor_id, assigned_by, assigned_at'),
      sb.from('profiles').select('id, full_name, email'),
    ]);

    if (appsRes.error || assignRes.error) {
      return null;
    }

    const refByAppId = new Map<string, string>();
    for (const row of (appsRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id && row.ref_code) {
        refByAppId.set(String(row.id), String(row.ref_code));
      }
    }

    const nameByProfileId = new Map<string, string>();
    for (const row of (profilesRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id) {
        nameByProfileId.set(String(row.id), String(row.full_name || row.email || 'Admin'));
      }
    }

    const byRef = new Map<string, AssignedMentorRef[]>();
    for (const row of (assignRes.data || []) as Array<Record<string, unknown>>) {
      const ref = refByAppId.get(String(row.application_id || ''));
      const mentorId = String(row.mentor_id || '');
      if (!ref || !mentorId) continue;
      const list = byRef.get(ref) || [];
      const assignedById = row.assigned_by ? String(row.assigned_by) : '';
      list.push({
        id: mentorId,
        by: (assignedById && nameByProfileId.get(assignedById)) || 'HiiVE Admin',
        at: row.assigned_at ? String(row.assigned_at) : new Date().toISOString(),
      });
      byRef.set(ref, list);
    }
    return byRef;
  } catch {
    return null;
  }
}

export async function persistMentorAssignmentInSupabase(
  refCode: string,
  mentorId: string,
  actor: AdminUser
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb || !isValidUuid(mentorId)) return;

  const { data: appRow, error: appErr } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', refCode)
    .maybeSingle();

  if (appErr) {
    throw new Error(appErr.message);
  }
  if (!appRow?.id) return;

  const profileId = await resolveProfileId(actor);
  const { error } = await sb.from('mentor_assignments').upsert(
    {
      application_id: appRow.id,
      mentor_id: mentorId,
      assigned_by: profileId,
      assigned_at: new Date().toISOString(),
    },
    { onConflict: 'application_id,mentor_id' }
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function removeMentorAssignmentInSupabase(
  refCode: string,
  mentorId: string
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb || !isValidUuid(mentorId)) return;

  const { data: appRow, error: appErr } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', refCode)
    .maybeSingle();

  if (appErr) {
    throw new Error(appErr.message);
  }
  if (!appRow?.id) return;

  const { error } = await sb
    .from('mentor_assignments')
    .delete()
    .eq('application_id', appRow.id)
    .eq('mentor_id', mentorId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function persistMentoringSessionInSupabase(
  refCode: string,
  session: MentoringSession,
  actor: AdminUser
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb || !isValidUuid(session.mid)) return;

  const { data: appRow } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', refCode)
    .maybeSingle();

  if (!appRow?.id) return;

  const profileId = await resolveProfileId(actor);
  const clampedMins = Math.min(480, Math.max(10, Math.round(Number(session.mins) || 30)));
  const { error } = await sb.from('mentoring_sessions').insert({
    application_id: appRow.id,
    mentor_id: session.mid,
    logged_by: profileId,
    session_date: session.date,
    duration_mins: clampedMins,
    mode: session.mode,
    notes: session.notes,
    next_steps: session.next || null,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function syncSessionsFromSupabase(state: AdminState): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    const [appsRes, sessionsRes, profilesRes] = await Promise.all([
      sb.from('applications').select('id, ref_code'),
      sb.from('mentoring_sessions').select('*').order('session_date', { ascending: false }),
      sb.from('profiles').select('id, full_name, email'),
    ]);

    if (appsRes.error || sessionsRes.error) return;

    const refByAppId = new Map<string, string>();
    for (const row of (appsRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id && row.ref_code) {
        refByAppId.set(String(row.id), String(row.ref_code));
      }
    }

    const nameByProfileId = new Map<string, string>();
    for (const row of (profilesRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id) {
        nameByProfileId.set(String(row.id), String(row.full_name || row.email || 'Mentor'));
      }
    }

    const nextByRef: Record<string, MentoringSession[]> = {};
    for (const row of (sessionsRes.data || []) as Array<Record<string, unknown>>) {
      const ref = refByAppId.get(String(row.application_id || ''));
      if (!ref) continue;
      const loggedById = row.logged_by ? String(row.logged_by) : '';
      const modeRaw = String(row.mode || 'online');
      const mode: MentoringSession['mode'] =
        modeRaw === 'inperson' || modeRaw === 'phone' ? modeRaw : 'online';
      const list = nextByRef[ref] || [];
      list.push({
        mid: String(row.mentor_id || ''),
        by: (loggedById && nameByProfileId.get(loggedById)) || 'Mentor',
        date: String(row.session_date || ''),
        mins: Number(row.duration_mins || 30),
        mode,
        notes: String(row.notes || ''),
        next: String(row.next_steps || ''),
        at: row.created_at ? String(row.created_at) : '',
      });
      nextByRef[ref] = list;
    }

    for (const [ref, list] of Object.entries(nextByRef)) {
      state.sessions[ref] = list;
    }
  } catch {
    return;
  }
}
