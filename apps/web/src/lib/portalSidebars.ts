import { can, type AdminUser, type MentorRecord, type UserRole } from '@hiive/shared';
import { getSidebarConsoleLabel } from './portalLabels';
import {
  getDashboardPathForRole,
  getDefaultPortalRoute,
  getPortalBasePrefix,
  isRouteAllowedForPortal,
} from './portalRoutes';

export { getDefaultPortalRoute, isRouteAllowedForPortal };

export interface PortalNavItem {
  to: string;
  label: string;
  icon: string;
  disabled?: boolean;
}

export interface PortalSidebarConfig {
  portalLabel: string;
  items: PortalNavItem[];
  lockHint?: string;
}

const PORTAL_TITLES: Record<UserRole, string> = {
  superadmin: 'Super Admin Portal',
  admin: 'Admin Console',
  jury: 'Jury Portal',
  partner: 'Partner Portal',
  mentor: getSidebarConsoleLabel('mentor'),
  participant: 'Participant Portal',
};

export function findMentorRecordForUser(
  user: AdminUser | null | undefined,
  mentors: MentorRecord[]
): MentorRecord | undefined {
  if (!user || user.role !== 'mentor') return undefined;
  const cleanEmail = user.email.trim().toLowerCase();
  return mentors.find(
    (m) => (user.mentorId && m.id === user.mentorId) || m.email.trim().toLowerCase() === cleanEmail
  );
}

export function isMentorAccountVerified(
  user: AdminUser | null | undefined,
  mentors: MentorRecord[]
): boolean {
  if (!user || user.role !== 'mentor') return true;
  return findMentorRecordForUser(user, mentors)?.status === 'approved';
}

export function getPortalSidebar(
  user: AdminUser,
  isMentorVerified: boolean
): PortalSidebarConfig {
  const portalLabel = PORTAL_TITLES[user.role] || getSidebarConsoleLabel(user.role);
  const base = getPortalBasePrefix(user.role);
  const dashboardTo = getDashboardPathForRole(user.role);

  if (user.role === 'mentor') {
    return {
      portalLabel,
      items: [
        { to: dashboardTo, label: 'Dashboard', icon: 'chart', disabled: !isMentorVerified },
        { to: `${base}/applications`, label: 'My teams', icon: 'file', disabled: !isMentorVerified },
        { to: `${base}/personal-details`, label: 'Personal Details', icon: 'users', disabled: false },
      ],
      lockHint: !isMentorVerified
        ? 'Complete and verify Personal Details to unlock Dashboard and My teams.'
        : undefined,
    };
  }

  if (user.role === 'partner') {
    return {
      portalLabel,
      items: [
        { to: dashboardTo, label: 'Dashboard', icon: 'chart' },
        { to: `${base}/mentors`, label: 'Mentors', icon: 'bulb' },
        { to: `${base}/jury`, label: 'Jury', icon: 'users' },
      ],
    };
  }

  if (user.role === 'jury') {
    return {
      portalLabel,
      items: [
        { to: dashboardTo, label: 'Dashboard', icon: 'chart' },
        { to: `${base}/applications`, label: 'Applications', icon: 'file' },
        { to: `${base}/schedule`, label: 'Evaluation schedule', icon: 'calendar' },
        { to: `${base}/results`, label: 'Shortlist & results', icon: 'trophy' },
      ],
    };
  }

  if (user.role === 'superadmin' || user.role === 'admin') {
    const items: PortalNavItem[] = [
      { to: dashboardTo, label: 'Dashboard', icon: 'chart' },
      { to: `${base}/applications`, label: 'Applications', icon: 'file' },
      { to: `${base}/mentors`, label: 'Mentors', icon: 'bulb' },
      { to: `${base}/schedule`, label: 'Evaluation schedule', icon: 'calendar' },
      { to: `${base}/results`, label: 'Shortlist & results', icon: 'trophy' },
    ];    items.push({ to: `${base}/partners`, label: 'Partners', icon: 'globe' });

    if (can('team', user)) {
      items.push({ to: `${base}/team`, label: 'Team & access', icon: 'users' });
    }
    if (can('audit', user)) {
      items.push({ to: `${base}/audit`, label: 'Audit log', icon: 'shield' });
    }
    return { portalLabel, items };
  }

  return {
    portalLabel,
    items: [
      { to: dashboardTo, label: 'Dashboard', icon: 'chart' },
      { to: `${base}/hackathons`, label: 'Hackathons', icon: 'trophy' },
      { to: `${base}/mentor`, label: 'Mentor', icon: 'bulb' },
      { to: `${base}/personal-detail`, label: 'Personal Detail', icon: 'users' },
    ],
  };
}
