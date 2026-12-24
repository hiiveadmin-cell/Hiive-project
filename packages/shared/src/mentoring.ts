import type {
  ApplicationRecord,
  MentorMeeting,
  MentoringSession,
  UserRole,
} from './types.js';

export function validateMeetLink(
  rawUrl: string
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a meeting link.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'Meeting link must start with https:// or http://.' };
    }
    const host = parsed.hostname.trim().toLowerCase();
    if (!host || (host !== 'localhost' && !host.includes('.'))) {
      return { ok: false, error: 'Enter a valid meeting URL.' };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: 'Enter a valid meeting link starting with https:// or http://.' };
  }
}

export function validateFutureIsoTimestamp(
  rawIso: string,
  nowMs = Date.now()
): { ok: true; iso: string; ms: number } | { ok: false; error: string } {
  const trimmed = rawIso.trim();
  if (!trimmed) {
    return { ok: false, error: 'Select both meeting date and time.' };
  }
  const parsed = new Date(trimmed);
  const ms = parsed.getTime();
  if (Number.isNaN(ms)) {
    return { ok: false, error: 'Invalid meeting date or time.' };
  }
  if (ms <= nowMs) {
    return { ok: false, error: 'Meeting date and time must be strictly in the future.' };
  }
  return { ok: true, iso: parsed.toISOString(), ms };
}

export function validateFutureDateTime(
  dateStr: string,
  timeStr: string,
  nowMs = Date.now()
): { ok: true; iso: string; ms: number } | { ok: false; error: string } {
  const d = dateStr.trim();
  const t = timeStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}(:\d{2})?$/.test(t)) {
    return { ok: false, error: 'Select a valid future date and time.' };
  }
  const localParsed = new Date(`${d}T${t}`);
  if (Number.isNaN(localParsed.getTime())) {
    return { ok: false, error: 'Invalid meeting date or time.' };
  }
  return validateFutureIsoTimestamp(localParsed.toISOString(), nowMs);
}

export function sortMentorMeetings(meetings: MentorMeeting[]): MentorMeeting[] {
  return [...meetings].sort((a, b) => {
    if (a.status === 'cancelled' && b.status !== 'cancelled') return 1;
    if (a.status !== 'cancelled' && b.status === 'cancelled') return -1;
    return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
  });
}

export function isParticipantMemberOfApp(
  app: ApplicationRecord,
  email: string
): boolean {
  const clean = email.trim().toLowerCase();
  return (app.members || []).some((m) => m.email.trim().toLowerCase() === clean);
}

export function canPostMentorChat(
  role: UserRole,
  app: ApplicationRecord,
  userEmail: string,
  mentorId?: string
): boolean {
  if (role === 'admin' || role === 'superadmin') return true;
  if (role === 'mentor') {
    return (app.mentors || []).some((m) => m.id === mentorId);
  }
  if (role === 'participant') {
    return isParticipantMemberOfApp(app, userEmail);
  }
  return false;
}

export function buildSessionNoteForMeeting(
  meeting: Pick<MentorMeeting, 'title' | 'agenda'>
): string {
  const cleanAgenda = (meeting.agenda || '').trim();
  return cleanAgenda ? `${meeting.title} — ${cleanAgenda}` : meeting.title;
}

export function buildAutoSessionFromMeeting(meeting: MentorMeeting): MentoringSession {
  return {
    mid: meeting.mid,
    by: meeting.byName || meeting.by,
    date: meeting.scheduledAt.slice(0, 10),
    mins: meeting.durationMins,
    mode: 'online',
    notes: buildSessionNoteForMeeting(meeting),
    next: '',
    at: meeting.createdAt || new Date().toISOString(),
  };
}

export function isSameAutoSession(
  session: MentoringSession,
  meeting: MentorMeeting
): boolean {
  return (
    session.date === meeting.scheduledAt.slice(0, 10) &&
    session.notes.trim() === buildSessionNoteForMeeting(meeting).trim()
  );
}

export function mergeSessionsWithAutoMeetings(
  sessions: MentoringSession[],
  meetings: MentorMeeting[]
): MentoringSession[] {
  const combined = [...(sessions || [])];
  for (const m of meetings || []) {
    if (m.status === 'cancelled') continue;
    if (!combined.some((s) => isSameAutoSession(s, m))) {
      combined.push(buildAutoSessionFromMeeting(m));
    }
  }
  return combined.sort((a, b) => b.date.localeCompare(a.date));
}
