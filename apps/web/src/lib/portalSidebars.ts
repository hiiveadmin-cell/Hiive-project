import { can, type AdminUser, type MentorRecord, type UserRole } from '@hiive/shared';
import { getSidebarConsoleLabel } from './portalLabels';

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

export function isRouteAllowedForPortal(
  pathname: string,
  user: AdminUser,
  isMentorVerified: boolean
): boolean {
  if (user.role === 'mentor' && !isMentorVerified) {
    return pathname === '/admin/personal-details';
  }
  if (user.role === 'participant') {
    return (
      pathname === '/admin/dashboard' ||
      pathname === '/admin/hackathons' ||
      pathname === '/admin/personal-detail'
    );
  }
  return true;
}

export function getDefaultPortalRoute(
  user: AdminUser,
  isMentorVerified: boolean
): string {
  if (user.role === 'mentor' && !isMentorVerified) {
    return '/admin/personal-details';
  }
  return '/admin/dashboard';
}

export function getPortalSidebar(
  user: AdminUser,
  isMentorVerified: boolean
): PortalSidebarConfig {
  const portalLabel = PORTAL_TITLES[user.role] || getSidebarConsoleLabel(user.role);

  if (user.role === 'mentor') {
    return {
      portalLabel,
      items: [
        { to: '/admin/dashboard', label: 'Dashboard', icon: 'chart', disabled: !isMentorVerified },
        { to: '/admin/applications', label: 'My teams', icon: 'file', disabled: !isMentorVerified },
        { to: '/admin/personal-details', label: 'Personal Details', icon: 'users', disabled: false },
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
        { to: '/admin/dashboard', label: 'Dashboard', icon: 'chart' },
        { to: '/admin/mentors', label: 'Mentors', icon: 'bulb' },
      ],
    };
  }

  if (user.role === 'jury') {
    return {
      portalLabel,
      items: [
        { to: '/admin/dashboard', label: 'Dashboard', icon: 'chart' },
        { to: '/admin/applications', label: 'Applications', icon: 'file' },
        { to: '/admin/schedule', label: 'Evaluation schedule', icon: 'calendar' },
        { to: '/admin/results', label: 'Shortlist & results', icon: 'trophy' },
      ],
    };
  }

  if (user.role === 'superadmin' || user.role === 'admin') {
    const items: PortalNavItem[] = [
      { to: '/admin/dashboard', label: 'Dashboard', icon: 'chart' },
      { to: '/admin/applications', label: 'Applications', icon: 'file' },
      { to: '/admin/mentors', label: 'Mentors', icon: 'bulb' },
      { to: '/admin/schedule', label: 'Evaluation schedule', icon: 'calendar' },
      { to: '/admin/results', label: 'Shortlist & results', icon: 'trophy' },
    ];
    if (can('team', user)) {
      items.push({ to: '/admin/team', label: 'Team & access', icon: 'users' });
    }
    if (can('audit', user)) {
      items.push({ to: '/admin/audit', label: 'Audit log', icon: 'shield' });
    }
    return { portalLabel, items };
  }

  return {
    portalLabel,
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: 'chart' },
      { to: '/admin/hackathons', label: 'Hackathons', icon: 'trophy' },
      { to: '/admin/personal-detail', label: 'Personal Detail', icon: 'users' },
    ],
  };
}
