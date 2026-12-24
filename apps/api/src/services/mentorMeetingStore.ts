import { randomUUID } from 'node:crypto';
import {
  buildSessionNoteForMeeting,
  can,
  sortMentorMeetings,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type MentorChatMessage,
  type MentorMeeting,
  type MentorRecord,
  type UserRole,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string | undefined | null): value is string {
  return Boolean(value && UUID_RE.test(value));
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205';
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

export function createMeetingId(): string {
  return randomUUID();
}

export function createChatId(): string {
  return randomUUID();
}

export function filterRecordsForApps<T>(
  recordMap: Record<string, T[]>,
  scopedApps: ApplicationRecord[]
): Record<string, T[]> {
  const allowedRefs = new Set(scopedApps.map((a) => a.ref));
  const out: Record<string, T[]> = {};
  for (const [ref, list] of Object.entries(recordMap || {})) {
    if (allowedRefs.has(ref)) {
      out[ref] = list;
    }
  }
  return out;
}

export function resolveVisibleMentorsForUser(
  user: AdminUser,
  scopedApps: ApplicationRecord[],
  mentors: MentorRecord[]
): MentorRecord[] {
  if (can('mentors', user) || user.role === 'mentor') {
    return mentors;
  }
  if (user.role === 'participant') {
    const assignedIds = new Set<string>();
    for (const app of scopedApps) {
      for (const m of app.mentors || []) {
        assignedIds.add(m.id);
      }
    }
    return mentors
      .filter((m) => assignedIds.has(m.id))
      .map((m) => ({
        ...m,
        email: '',
        mobile: '',
        idf: '',
        noc: '',
        orgEmail: '',
        cv: '',
        certFiles: [],
      }));
  }
  return [];
}

export async function persistMentorMeetingInSupabase(
  meeting: MentorMeeting,
  actor: AdminUser
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { data: appRow, error: appErr } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', meeting.ref)
    .maybeSingle();

  if (appErr || !appRow?.id) return;

  const profileId = await resolveProfileId(actor);
  const { error } = await sb.from('mentor_meetings').insert({
    id: meeting.id,
    application_id: appRow.id,
    mentor_id: isUuid(meeting.mid) ? meeting.mid : null,
    created_by: profileId,
    created_by_label: meeting.byName,
    title: meeting.title,
    meet_link: meeting.meetLink,
    scheduled_at: meeting.scheduledAt,
    duration_mins: meeting.durationMins,
    agenda: meeting.agenda,
    status: meeting.status,
  });

  if (error && !isMissingTableError(error)) {
    throw new Error(error.message);
  }
}

export async function updateMentorMeetingStatusInSupabase(
  meetingId: string,
  status: 'scheduled' | 'completed' | 'cancelled'
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb || !isUuid(meetingId)) return;

  const { error } = await sb
    .from('mentor_meetings')
    .update({ status })
    .eq('id', meetingId);

  if (error && !isMissingTableError(error)) {
    throw new Error(error.message);
  }
}

export async function removeAutoLoggedSessionInSupabase(
  refCode: string,
  meeting: MentorMeeting
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { data: appRow } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', refCode)
    .maybeSingle();

  if (!appRow?.id) return;

  await sb
    .from('mentoring_sessions')
    .delete()
    .eq('application_id', appRow.id)
    .eq('session_date', meeting.scheduledAt.slice(0, 10))
    .eq('notes', buildSessionNoteForMeeting(meeting));
}

export async function persistMentorChatInSupabase(
  chat: MentorChatMessage,
  actor: AdminUser
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const { data: appRow, error: appErr } = await sb
    .from('applications')
    .select('id')
    .eq('ref_code', chat.ref)
    .maybeSingle();

  if (appErr || !appRow?.id) return;

  const profileId = await resolveProfileId(actor);
  const { error } = await sb.from('mentor_chat_messages').insert({
    id: chat.id,
    application_id: appRow.id,
    sender_profile_id: profileId,
    sender_id: chat.senderId,
    sender_name: chat.senderName,
    sender_role: chat.senderRole,
    message: chat.message,
  });

  if (error && !isMissingTableError(error)) {
    throw new Error(error.message);
  }
}

export async function syncMeetingsAndChatsFromSupabase(state: AdminState): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    const [appsRes, meetingsRes, chatsRes] = await Promise.all([
      sb.from('applications').select('id, ref_code'),
      sb.from('mentor_meetings').select('*').order('scheduled_at', { ascending: true }),
      sb.from('mentor_chat_messages').select('*').order('created_at', { ascending: true }),
    ]);

    if (appsRes.error) return;

    const refByAppId = new Map<string, string>();
    for (const row of (appsRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id && row.ref_code) {
        refByAppId.set(String(row.id), String(row.ref_code));
      }
    }

    if (!meetingsRes.error && meetingsRes.data) {
      const nextMeetings: Record<string, MentorMeeting[]> = {};
      for (const row of meetingsRes.data as Array<Record<string, unknown>>) {
        const ref = refByAppId.get(String(row.application_id || ''));
        if (!ref) continue;
        const stRaw = String(row.status || 'scheduled');
        const status: MentorMeeting['status'] =
          stRaw === 'completed' || stRaw === 'cancelled' ? stRaw : 'scheduled';
        const list = nextMeetings[ref] || [];
        list.push({
          id: String(row.id || ''),
          ref,
          mid: String(row.mentor_id || ''),
          by: String(row.created_by || ''),
          byName: String(row.created_by_label || 'Mentor'),
          title: String(row.title || 'Mentoring meeting'),
          meetLink: String(row.meet_link || ''),
          scheduledAt: String(row.scheduled_at || ''),
          durationMins: Number(row.duration_mins || 45),
          agenda: String(row.agenda || ''),
          status,
          createdAt: row.created_at ? String(row.created_at) : '',
        });
        nextMeetings[ref] = list;
      }
      state.meetings = state.meetings || {};
      for (const [ref, list] of Object.entries(nextMeetings)) {
        state.meetings[ref] = sortMentorMeetings(list);
      }
    }

    if (!chatsRes.error && chatsRes.data) {
      const nextChats: Record<string, MentorChatMessage[]> = {};
      for (const row of chatsRes.data as Array<Record<string, unknown>>) {
        const ref = refByAppId.get(String(row.application_id || ''));
        if (!ref) continue;
        const roleRaw = String(row.sender_role || 'mentor') as UserRole;
        const list = nextChats[ref] || [];
        list.push({
          id: String(row.id || ''),
          ref,
          senderId: String(row.sender_id || ''),
          senderName: String(row.sender_name || 'Member'),
          senderRole: roleRaw,
          message: String(row.message || ''),
          createdAt: row.created_at ? String(row.created_at) : '',
        });
        nextChats[ref] = list;
      }
      state.mentorChats = state.mentorChats || {};
      for (const [ref, list] of Object.entries(nextChats)) {
        state.mentorChats[ref] = list;
      }
    }
  } catch {
    return;
  }
}
