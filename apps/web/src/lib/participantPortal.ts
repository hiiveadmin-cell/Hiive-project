import { HACKS, type AdminUser, type ApplicationRecord } from '@hiive/shared';

export interface ParticipantProfile {
  name: string;
  email: string;
  mobile: string;
  state: string;
  district: string;
  city: string;
  pin: string;
  org: string;
  role: string;
  linkedin: string;
}

const PROFILE_STORAGE_KEY = 'hiive-participant-profiles-v1';

export function getParticipantApplications(
  user: AdminUser,
  apps: ApplicationRecord[]
): ApplicationRecord[] {
  const email = user.email.trim().toLowerCase();
  return apps.filter((app) =>
    (app.members || []).some((m) => m.email.trim().toLowerCase() === email)
  );
}

export function getParticipantDashboardStats(
  myApps: ApplicationRecord[]
): {
  totalApps: number;
  eligibleApps: number;
  shortlistedApps: number;
  openHackathons: number;
} {
  const eligibleStatuses = new Set(['eligible', 'shortlisted', 'waitlisted', 'notselected']);
  return {
    totalApps: myApps.length,
    eligibleApps: myApps.filter((a) => eligibleStatuses.has(a.status)).length,
    shortlistedApps: myApps.filter((a) => a.status === 'shortlisted').length,
    openHackathons: HACKS.filter((h) => h.st === 'open').length,
  };
}

export function loadParticipantProfile(
  user: AdminUser,
  myApps: ApplicationRecord[]
): ParticipantProfile {
  const cleanEmail = user.email.trim().toLowerCase();
  const matchedApp = myApps[0];
  const matchedMember = matchedApp?.members.find(
    (m) => m.email.trim().toLowerCase() === cleanEmail
  );

  const fallback: ParticipantProfile = {
    name: matchedMember?.name || user.name || '',
    email: user.email || '',
    mobile: matchedMember?.mobile || '',
    state: matchedApp?.state || 'Maharashtra',
    district: matchedApp?.dist || '',
    city: matchedApp?.city || '',
    pin: matchedApp?.pin || '',
    org: matchedMember?.org || '',
    role: matchedMember?.role || '',
    linkedin: matchedMember?.li || '',
  };

  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return fallback;
    const map = JSON.parse(raw) as Record<string, ParticipantProfile>;
    const saved = map[cleanEmail] || map[user.id];
    return saved ? { ...fallback, ...saved, email: user.email } : fallback;
  } catch {
    return fallback;
  }
}

export function saveParticipantProfile(
  user: AdminUser,
  profile: ParticipantProfile
): void {
  const cleanEmail = user.email.trim().toLowerCase();
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ParticipantProfile>) : {};
    map[cleanEmail] = { ...profile, email: user.email };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    return;
  }
}
