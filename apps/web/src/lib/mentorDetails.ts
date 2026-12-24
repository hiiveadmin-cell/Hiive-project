import {
  DOM,
  ID_TYPES,
  MN_EXP,
  MN_FREE,
  MN_HOURS,
  MN_LANGS,
  MN_MODE,
  MN_ORGT,
  MN_QUAL,
  type AdminUser,
  type ApplicationRecord,
  type MentorRecord,
  type MentoringSession,
} from '@hiive/shared';
import { formatPortalDate } from './mentorPortal';

export function getMentorInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => w && !w.endsWith('.'))
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function formatMentorDecisionDateTime(raw?: string): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const datePart = parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = parsed
    .toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .toLowerCase();
  return `${datePart}, ${timePart}`;
}

export function getMentorDeciderName(
  decidedBy: string | undefined,
  users: AdminUser[]
): string {
  if (!decidedBy) return 'HiiVE Admin';
  const match = users.find((u) => u.id === decidedBy || u.name === decidedBy);
  return match ? match.name : decidedBy;
}

export function lookupTupleLabel(
  list: ReadonlyArray<[string, string, ...unknown[]]>,
  key: string
): string {
  const hit = list.find((entry) => entry[0] === key);
  return hit ? hit[1] : key;
}

export function getShortIdLabel(idType: string): string {
  const shortMap: Record<string, string> = {
    aadhaar: 'Aadhaar card',
    voter: 'Voter ID',
    passport: 'Indian passport',
    dl: 'Driving licence',
    domicile: 'Maharashtra domicile certificate',
    pan: 'PAN card',
  };
  if (shortMap[idType]) return shortMap[idType];
  return lookupTupleLabel(ID_TYPES, idType) || '—';
}

export function formatGenderLabel(gender: string): string {
  if (!gender) return '—';
  return gender.charAt(0).toUpperCase() + gender.slice(1);
}

export function formatNationalityLabel(nat: string): string {
  if (!nat) return '—';
  if (nat.toLowerCase() === 'indian') return 'Indian';
  if (nat.toLowerCase() === 'oci') return 'OCI / NRI';
  return nat.charAt(0).toUpperCase() + nat.slice(1);
}

export function formatPrevMentoredLabel(val: string): string {
  if (val === '5plus') return 'Yes — more than 5 teams';
  if (val === '1-5') return 'Yes — 1 to 5 teams';
  if (val === 'no') return 'No';
  return val || '—';
}

export function getHoursLabel(hours: string): string {
  const hit = MN_HOURS.find((h) => h[0] === hours);
  return hit ? hit[1] : hours;
}

export function getDomainLabels(doms: string[]): string {
  if (!doms?.length) return '—';
  return doms.map((k) => DOM[k]?.en.n || k).join(', ');
}

export function getExpertiseLabels(areas: string[]): string {
  if (!areas?.length) return '—';
  return areas.map((k) => lookupTupleLabel(MN_EXP, k)).join(', ');
}

export function getLanguageLabels(langs: string[]): string {
  if (!langs?.length) return '—';
  return langs.map((k) => lookupTupleLabel(MN_LANGS, k)).join(', ');
}

export function getQualificationLabel(deg: string): string {
  return lookupTupleLabel(MN_QUAL, deg) || deg || '—';
}

export function getOrgTypeLabel(mentor: MentorRecord): string {
  if (mentor.assoc === 'no') {
    return mentor.free ? lookupTupleLabel(MN_FREE, mentor.free) : 'Independent';
  }
  return mentor.orgt ? lookupTupleLabel(MN_ORGT, mentor.orgt) : '—';
}

export function getModeLabel(mode: string): string {
  return mode ? lookupTupleLabel(MN_MODE, mode) : '—';
}

export function getMentorStatusPill(status: MentorRecord['status']): {
  label: string;
  tone: 'open' | 'soon' | 'bad';
} {
  if (status === 'approved') return { label: 'Approved', tone: 'open' };
  if (status === 'rejected') return { label: 'Rejected', tone: 'bad' };
  return { label: 'Pending review', tone: 'soon' };
}

export function getMentorAssignedTeams(
  mentorId: string,
  apps: ApplicationRecord[],
  sessions: Record<string, MentoringSession[]>
): Array<{ app: ApplicationRecord; sessionCount: number }> {
  return apps
    .filter((app) => (app.mentors || []).some((m) => m.id === mentorId))
    .map((app) => ({
      app,
      sessionCount: (sessions[app.ref] || []).length,
    }));
}

export function formatAppliedBadge(at: string): string {
  return `Applied ${formatPortalDate(at)}`;
}
