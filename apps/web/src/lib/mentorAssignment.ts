import {
  mentorCapacity,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type AssignedMentorRef,
  type MentorRecord,
  type MentoringSession,
} from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';

export interface MentorOptionItem {
  mentor: MentorRecord;
  assignedCount: number;
  capacity: number;
  alreadyAssigned: boolean;
  atCapacity: boolean;
}

export function getMentorAssignmentOptions(
  app: ApplicationRecord,
  adm: AdminState
): MentorOptionItem[] {
  const assignedIds = new Set((app.mentors || []).map((m) => m.id));
  return (adm.mentors || [])
    .filter((m) => m.status === 'approved' && (m.hacks.includes('*') || m.hacks.includes(app.hack)))
    .map((mentor) => {
      const assignedCount = (adm.apps || []).filter((a) =>
        (a.mentors || []).some((am) => am.id === mentor.id)
      ).length;
      const capacity = mentorCapacity(mentor.hours);
      const alreadyAssigned = assignedIds.has(mentor.id);
      return {
        mentor,
        assignedCount,
        capacity,
        alreadyAssigned,
        atCapacity: assignedCount >= capacity,
      };
    })
    .sort((a, b) => a.mentor.name.localeCompare(b.mentor.name));
}

export async function assignMentorToApplication(params: {
  app: ApplicationRecord;
  mentorId: string;
  user: AdminUser;
  adm: AdminState;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { app, mentorId, user, adm, updateAdm, logAudit, refreshAdminState } = params;
  if (!mentorId) {
    return { ok: false, error: 'Please select an approved mentor.' };
  }
  if ((app.mentors || []).some((m) => m.id === mentorId)) {
    return { ok: false, error: 'This mentor is already assigned to this team.' };
  }
  if ((app.mentors || []).length >= 3) {
    return { ok: false, error: 'A team can have at most 3 assigned mentors.' };
  }

  const mentor = adm.mentors.find((m) => m.id === mentorId);
  if (!mentor || mentor.status !== 'approved') {
    return { ok: false, error: 'Selected mentor is not approved.' };
  }

  const assignedCount = adm.apps.filter((a) =>
    (a.mentors || []).some((am) => am.id === mentor.id)
  ).length;
  const capacity = mentorCapacity(mentor.hours);
  if (assignedCount >= capacity) {
    return {
      ok: false,
      error: `${mentor.name} has reached capacity (${assignedCount}/${capacity} teams).`,
    };
  }

  let nextMentors: AssignedMentorRef[] = [
    ...(app.mentors || []),
    { id: mentorId, by: user.name, at: new Date().toISOString() },
  ];

  if (hasApiBackend()) {
    const res = await apiFetch<{ mentors?: AssignedMentorRef[] }>(
      `/admin/apps/${app.ref}/mentors`,
      {
        method: 'POST',
        body: JSON.stringify({ mentorId }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to assign mentor.' };
    }
    if (Array.isArray(res.data.mentors)) {
      nextMentors = res.data.mentors;
    }
  }

  updateAdm((prev) => ({
    ...prev,
    apps: prev.apps.map((a) => (a.ref === app.ref ? { ...a, mentors: nextMentors } : a)),
  }));
  logAudit('Assigned mentor', `${app.ref} · ${mentor.name}`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}

export async function removeMentorFromApplication(params: {
  app: ApplicationRecord;
  mentorId: string;
  adm: AdminState;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { app, mentorId, adm, updateAdm, logAudit, refreshAdminState } = params;
  let nextMentors = (app.mentors || []).filter((m) => m.id !== mentorId);

  if (hasApiBackend()) {
    const res = await apiFetch<{ mentors?: AssignedMentorRef[] }>(
      `/admin/apps/${app.ref}/mentors/${mentorId}`,
      { method: 'DELETE' }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to remove mentor.' };
    }
    if (Array.isArray(res.data.mentors)) {
      nextMentors = res.data.mentors;
    }
  }

  const mentorName = adm.mentors.find((m) => m.id === mentorId)?.name || mentorId;
  updateAdm((prev) => ({
    ...prev,
    apps: prev.apps.map((a) => (a.ref === app.ref ? { ...a, mentors: nextMentors } : a)),
  }));
  logAudit('Removed mentor', `${app.ref} · ${mentorName}`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}

export async function logSessionForApplication(params: {
  app: ApplicationRecord;
  user: AdminUser;
  date: string;
  mins: number;
  mode: 'online' | 'inperson' | 'phone';
  notes: string;
  next: string;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { app, user, date, mins, mode, notes, next, updateAdm, logAudit, refreshAdminState } = params;
  const cleanNotes = notes.trim();
  if (!cleanNotes) {
    return { ok: false, error: 'Please enter progress or readiness notes.' };
  }

  const mid = user.mentorId || app.mentors?.[0]?.id || 'mn1';
  let nextSessions: MentoringSession[] | null = null;

  if (hasApiBackend()) {
    const res = await apiFetch<{ sessions?: MentoringSession[] }>(
      `/admin/apps/${app.ref}/sessions`,
      {
        method: 'POST',
        body: JSON.stringify({
          date,
          mins,
          mode,
          notes: cleanNotes,
          next: next.trim(),
        }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to log mentoring session.' };
    }
    if (Array.isArray(res.data.sessions)) {
      nextSessions = res.data.sessions;
    }
  }

  updateAdm((prev) => ({
    ...prev,
    sessions: {
      ...prev.sessions,
      [app.ref]: nextSessions || [
        {
          mid,
          by: user.name,
          date,
          mins,
          mode,
          notes: cleanNotes,
          next: next.trim(),
          at: new Date().toISOString(),
        },
        ...(prev.sessions[app.ref] || []),
      ],
    },
  }));
  logAudit('Logged mentoring session', `${app.ref} · ${mins} min (${mode})`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}
