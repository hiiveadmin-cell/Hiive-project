import {
  buildAutoSessionFromMeeting,
  isSameAutoSession,
  sortMentorMeetings,
  validateFutureDateTime,
  validateMeetLink,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type MentorChatMessage,
  type MentorMeeting,
  type MentoringSession,
} from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';

export function getTodayLocalDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultFutureDateTime(): { date: string; time: string } {
  const target = new Date(Date.now() + 60 * 60 * 1000);
  target.setSeconds(0, 0);
  const mins = target.getMinutes();
  const rounded = Math.ceil(mins / 15) * 15;
  target.setMinutes(rounded);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  const hh = String(target.getHours()).padStart(2, '0');
  const mm = String(target.getMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

export function formatMeetingDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getMeetingDisplayStatus(
  meeting: MentorMeeting,
  nowMs = Date.now()
): { label: string; tone: 'upcoming' | 'past' | 'completed' | 'cancelled' } {
  if (meeting.status === 'cancelled') return { label: 'Cancelled', tone: 'cancelled' };
  if (meeting.status === 'completed') return { label: 'Completed', tone: 'completed' };
  const ts = new Date(meeting.scheduledAt).getTime();
  if (!Number.isNaN(ts) && ts <= nowMs) return { label: 'Time passed', tone: 'past' };
  return { label: 'Upcoming', tone: 'upcoming' };
}

export async function scheduleMentorMeeting(params: {
  app: ApplicationRecord;
  title: string;
  meetLink: string;
  date: string;
  time: string;
  durationMins: number;
  agenda: string;
  user: AdminUser;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const {
    app,
    title,
    meetLink,
    date,
    time,
    durationMins,
    agenda,
    user,
    updateAdm,
    logAudit,
    refreshAdminState,
  } = params;

  const cleanTitle = title.trim();
  if (cleanTitle.length < 2) {
    return { ok: false, error: 'Enter a meeting title (at least 2 characters).' };
  }

  const linkRes = validateMeetLink(meetLink);
  if (!linkRes.ok) {
    return { ok: false, error: linkRes.error };
  }

  const timeRes = validateFutureDateTime(date, time);
  if (!timeRes.ok) {
    return { ok: false, error: timeRes.error };
  }

  const mins = Math.min(480, Math.max(10, Math.round(Number(durationMins) || 45)));
  const cleanAgenda = agenda.trim().slice(0, 1000);

  let nextMeetings: MentorMeeting[] | null = null;
  let nextSessions: MentoringSession[] | null = null;
  if (hasApiBackend()) {
    const res = await apiFetch<{ meetings?: MentorMeeting[]; sessions?: MentoringSession[] }>(
      `/admin/apps/${app.ref}/meetings`,
      {
        method: 'POST',
        body: JSON.stringify({
          title: cleanTitle,
          meetLink: linkRes.url,
          scheduledAt: timeRes.iso,
          durationMins: mins,
          agenda: cleanAgenda,
        }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to create meeting.' };
    }
    if (Array.isArray(res.data.meetings)) {
      nextMeetings = res.data.meetings;
    }
    if (Array.isArray(res.data.sessions)) {
      nextSessions = res.data.sessions;
    }
  }

  const localMeeting: MentorMeeting = {
    id: `mtg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ref: app.ref,
    mid: user.mentorId || app.mentors?.[0]?.id || user.id,
    by: user.id,
    byName: user.name || user.email,
    title: cleanTitle,
    meetLink: linkRes.url,
    scheduledAt: timeRes.iso,
    durationMins: mins,
    agenda: cleanAgenda,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
  };
  const autoSession = buildAutoSessionFromMeeting(localMeeting);

  updateAdm((prev) => {
    const prevSessions = prev.sessions[app.ref] || [];
    const mergedLocalSessions = prevSessions.some((s) => isSameAutoSession(s, localMeeting))
      ? prevSessions
      : [autoSession, ...prevSessions].sort((a, b) => b.date.localeCompare(a.date));
    return {
      ...prev,
      meetings: {
        ...(prev.meetings || {}),
        [app.ref]:
          nextMeetings ||
          sortMentorMeetings([localMeeting, ...((prev.meetings || {})[app.ref] || [])]),
      },
      sessions: {
        ...prev.sessions,
        [app.ref]: nextSessions || mergedLocalSessions,
      },
    };
  });
  logAudit('Scheduled mentor meeting', `${app.ref} · ${cleanTitle}`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}

export async function updateMentorMeetingStatus(params: {
  app: ApplicationRecord;
  meetingId: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { app, meetingId, status, updateAdm, logAudit, refreshAdminState } = params;

  let nextMeetings: MentorMeeting[] | null = null;
  let nextSessions: MentoringSession[] | null = null;
  if (hasApiBackend()) {
    const res = await apiFetch<{ meetings?: MentorMeeting[]; sessions?: MentoringSession[] }>(
      `/admin/apps/${app.ref}/meetings/${meetingId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to update meeting.' };
    }
    if (Array.isArray(res.data.meetings)) {
      nextMeetings = res.data.meetings;
    }
    if (Array.isArray(res.data.sessions)) {
      nextSessions = res.data.sessions;
    }
  }

  updateAdm((prev) => {
    const current = (prev.meetings || {})[app.ref] || [];
    const targetMeeting = current.find((m) => m.id === meetingId);
    const updated = current.map((m) => (m.id === meetingId ? { ...m, status } : m));
    const currentSessions = prev.sessions[app.ref] || [];
    let updatedSessions = currentSessions;
    if (targetMeeting) {
      if (status === 'cancelled') {
        updatedSessions = currentSessions.filter((s) => !isSameAutoSession(s, targetMeeting));
      } else if (!currentSessions.some((s) => isSameAutoSession(s, targetMeeting))) {
        updatedSessions = [buildAutoSessionFromMeeting(targetMeeting), ...currentSessions].sort(
          (a, b) => b.date.localeCompare(a.date)
        );
      }
    }
    return {
      ...prev,
      meetings: {
        ...(prev.meetings || {}),
        [app.ref]: nextMeetings || sortMentorMeetings(updated),
      },
      sessions: {
        ...prev.sessions,
        [app.ref]: nextSessions || updatedSessions,
      },
    };
  });
  logAudit(`Marked mentor meeting ${status}`, `${app.ref} · ${meetingId}`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}

export async function postMentorChatMessage(params: {
  app: ApplicationRecord;
  message: string;
  user: AdminUser;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { app, message, user, updateAdm, logAudit, refreshAdminState } = params;
  const cleanMessage = message.trim();
  if (!cleanMessage) {
    return { ok: false, error: 'Enter a message before sending.' };
  }
  if (cleanMessage.length > 2000) {
    return { ok: false, error: 'Message cannot exceed 2000 characters.' };
  }

  let nextChats: MentorChatMessage[] | null = null;
  if (hasApiBackend()) {
    const res = await apiFetch<{ mentorChats?: MentorChatMessage[] }>(
      `/admin/apps/${app.ref}/mentor-chats`,
      {
        method: 'POST',
        body: JSON.stringify({ message: cleanMessage }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to send message.' };
    }
    if (Array.isArray(res.data.mentorChats)) {
      nextChats = res.data.mentorChats;
    }
  }

  const localChat: MentorChatMessage = {
    id: `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ref: app.ref,
    senderId: user.id,
    senderName: user.name || user.email,
    senderRole: user.role,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
  };

  updateAdm((prev) => ({
    ...prev,
    mentorChats: {
      ...(prev.mentorChats || {}),
      [app.ref]: nextChats || [...((prev.mentorChats || {})[app.ref] || []), localChat],
    },
  }));
  logAudit('Posted mentor follow-up', `${app.ref} · ${user.role}`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}
