import {
  ADM_REQ_EVAL,
  APP_ST,
  computeAppScore,
  getTeamInviteSummary,
  mentorCapacity,
  mergeSessionsWithAutoMeetings,
  type AdminState,
  type AdminUser,
  type AppStatus,
  type ApplicationRecord,
  type MentoringSession,
} from '@hiive/shared';

export interface TeamMilestone {
  key: string;
  label: string;
  sub: string;
  state: 'done' | 'pending' | 'bad';
}

export interface TeamProgressSummary {
  percent: number;
  milestones: TeamMilestone[];
  statusLabel: string;
  statusTone: string;
}

export interface TestingBooking {
  lab: string;
  date: string;
  updatedAt: string;
  by: string;
}

export const PROGRESS_RATINGS = [
  { value: 'green', label: 'On track (Green)' },
  { value: 'amber', label: 'Needs support (Amber)' },
  { value: 'red', label: 'At risk (Red)' },
] as const;

const TESTING_KEY = 'hiive-testing-bookings-v1';
const RATINGS_KEY = 'hiive-session-ratings-v1';

export function formatPortalDate(raw?: string): string {
  if (!raw) return '—';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTeamStatusDisplay(status: AppStatus): { label: string; tone: string } {
  if (status === 'eligible') {
    return { label: 'Eligible · in scoring', tone: 'open' };
  }
  const found = APP_ST[status];
  return {
    label: found ? found[0] : status,
    tone: found ? found[1] : 'mute',
  };
}

export function getTeamProgressSummary(app: ApplicationRecord, adm: AdminState): TeamProgressSummary {
  const sessions = mergeSessionsWithAutoMeetings(
    adm.sessions[app.ref] || [],
    (adm.meetings || {})[app.ref] || []
  );
  const sc = computeAppScore(app.hack, adm.scores[app.ref], adm.scoringRubrics, adm.users);
  const resPublished = adm.results[app.hack]?.status === 'published';
  const statusDisplay = getTeamStatusDisplay(app.status);

  const screenState: TeamMilestone['state'] =
    app.status === 'submitted' ? 'pending' : app.status === 'ineligible' ? 'bad' : 'done';
  const screenSub =
    app.status === 'submitted' ? 'Pending' : app.status === 'ineligible' ? 'Ineligible' : 'Eligible';

  const juryDone =
    sc.adminOverride ||
    sc.n >= ADM_REQ_EVAL ||
    ['shortlisted', 'waitlisted', 'notselected'].includes(app.status);
  const juryState: TeamMilestone['state'] = juryDone ? 'done' : 'pending';
  const jurySub = juryDone
    ? 'Complete'
    : sc.n > 0
      ? `${sc.n} of ${ADM_REQ_EVAL} scored`
      : 'Pending';

  const resultDone =
    resPublished || ['shortlisted', 'waitlisted', 'notselected'].includes(app.status);
  const resultState: TeamMilestone['state'] = resultDone ? 'done' : 'pending';
  const resultSub = resultDone ? statusDisplay.label : 'Not published yet';

  const mentoringDone = sessions.length > 0;
  const mentoringState: TeamMilestone['state'] = mentoringDone ? 'done' : 'pending';
  const mentoringSub = mentoringDone
    ? `${sessions.length} session${sessions.length > 1 ? 's' : ''} · last ${formatPortalDate(sessions[0].date)}`
    : 'No sessions yet';

  const inviteSummary = getTeamInviteSummary(app);
  const regComplete = inviteSummary.status === 'complete';
  const registeredState: TeamMilestone['state'] =
    inviteSummary.declined > 0 ? 'bad' : regComplete ? 'done' : 'pending';
  const registeredSub =
    inviteSummary.declined > 0
      ? `${inviteSummary.accepted}/${inviteSummary.total} verified · ${inviteSummary.declined} declined`
      : regComplete
        ? `Final Submission · ${formatPortalDate(app.submitted)}`
        : `${inviteSummary.accepted}/${inviteSummary.total} verified · Pending`;

  const resolvedStatusLabel =
    app.status === 'submitted'
      ? inviteSummary.declined > 0
        ? 'Verification declined'
        : regComplete
          ? 'Final Submission'
          : `Pending verification (${inviteSummary.accepted}/${inviteSummary.total})`
      : statusDisplay.label;
  const resolvedStatusTone =
    app.status === 'submitted'
      ? inviteSummary.declined > 0
        ? 'bad'
        : regComplete
          ? 'open'
          : 'soon'
      : statusDisplay.tone;

  const milestones: TeamMilestone[] = [
    {
      key: 'registered',
      label: 'Registered',
      sub: registeredSub,
      state: registeredState,
    },
    {
      key: 'screening',
      label: 'Eligibility screening',
      sub: screenSub,
      state: screenState,
    },
    {
      key: 'jury',
      label: 'Jury evaluation',
      sub: jurySub,
      state: juryState,
    },
    {
      key: 'result',
      label: 'Result',
      sub: resultSub,
      state: resultState,
    },
    {
      key: 'mentoring',
      label: 'Mentoring',
      sub: mentoringSub,
      state: mentoringState,
    },
  ];

  const doneCount = milestones.filter((m) => m.state === 'done').length;
  return {
    percent: Math.round((doneCount / milestones.length) * 100),
    milestones,
    statusLabel: resolvedStatusLabel,
    statusTone: resolvedStatusTone,
  };
}

export function getMentorPortalStats(
  user: AdminUser,
  adm: AdminState,
  scopedApps: ApplicationRecord[]
) {
  const mentorRecord = adm.mentors.find(
    (m) =>
      (user.mentorId && m.id === user.mentorId) ||
      m.email.toLowerCase() === user.email.toLowerCase()
  );
  const capacity = mentorCapacity(mentorRecord?.hours || '5-8');
  const assignedCount = scopedApps.length;

  const sessionsLogged = scopedApps.reduce((total, app) => {
    const teamSessions = mergeSessionsWithAutoMeetings(
      adm.sessions[app.ref] || [],
      (adm.meetings || {})[app.ref] || []
    );
    const mine = teamSessions.filter(
      (s) =>
        s.by === user.id ||
        (user.mentorId && s.mid === user.mentorId) ||
        s.by === user.name
    );
    return total + (mine.length || teamSessions.length);
  }, 0);

  const teamsWithNoSession = scopedApps.filter(
    (app) => (adm.sessions[app.ref] || []).length === 0
  ).length;
  const teamsShortlisted = scopedApps.filter((app) => app.status === 'shortlisted').length;

  return {
    capacity,
    assignedCount,
    sessionsLogged,
    teamsWithNoSession,
    teamsShortlisted,
  };
}

export function resolveSessionAuthor(session: MentoringSession, adm: AdminState): string {
  const byUser = adm.users.find((u) => u.id === session.by);
  if (byUser) return byUser.name;
  const byMentor = adm.mentors.find((m) => m.id === session.mid);
  if (byMentor) return `${byMentor.sal} ${byMentor.name}`.trim();
  return session.by;
}

export function formatSessionMode(mode: MentoringSession['mode']): string {
  if (mode === 'inperson') return 'In person';
  if (mode === 'phone') return 'Phone';
  return 'Online';
}

export function loadTestingBooking(ref: string): TestingBooking | null {
  try {
    const raw = localStorage.getItem(TESTING_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, TestingBooking>;
    return map[ref] || null;
  } catch {
    return null;
  }
}

export function saveTestingBooking(ref: string, booking: TestingBooking): void {
  try {
    const raw = localStorage.getItem(TESTING_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, TestingBooking>) : {};
    map[ref] = booking;
    localStorage.setItem(TESTING_KEY, JSON.stringify(map));
  } catch {
    return;
  }
}

export function getSessionRatingKey(ref: string, date: string, notes: string): string {
  return `${ref}|${date}|${notes.slice(0, 48)}`;
}

export function loadSessionRatings(): Record<string, string> {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveSessionRating(key: string, rating: string): void {
  if (!rating) return;
  try {
    const map = loadSessionRatings();
    map[key] = rating;
    localStorage.setItem(RATINGS_KEY, JSON.stringify(map));
  } catch {
    return;
  }
}
