import {
  can,
  isJuryAccountVerified,
  type AdminUser,
  type JuryMemberRecord,
  type MentorRecord,
  type UserRole,
} from '@hiive/shared';

export function getPortalBasePrefix(role: UserRole): string {
  if (role === 'participant') return '/participant';
  if (role === 'mentor') return '/mentor';
  if (role === 'jury') return '/jury';
  if (role === 'partner') return '/partner';
  return '/admin';
}

export function getDashboardPathForRole(role: UserRole): string {
  return `${getPortalBasePrefix(role)}/dashboard`;
}

export function getDefaultPortalRoute(
  user: AdminUser,
  isMentorVerified: boolean,
  isJuryVerified = true
): string {
  if (user.role === 'mentor' && !isMentorVerified) {
    return '/mentor/personal-details';
  }
  if (user.role === 'jury' && !isJuryVerified) {
    return '/jury/personal-details';
  }
  return getDashboardPathForRole(user.role);
}

export function isRouteAllowedForPortal(
  pathname: string,
  user: AdminUser,
  isMentorVerified: boolean,
  isJuryVerified = true
): boolean {
  if (user.role === 'participant') {
    return (
      pathname === '/participant/dashboard' ||
      pathname === '/participant/hackathons' ||
      pathname === '/participant/mentor' ||
      pathname === '/participant/personal-detail'
    );
  }

  if (user.role === 'mentor') {
    if (!isMentorVerified) {
      return pathname === '/mentor/personal-details';
    }
    return (
      pathname === '/mentor/dashboard' ||
      pathname === '/mentor/applications' ||
      pathname.startsWith('/mentor/applications/') ||
      pathname === '/mentor/personal-details'
    );
  }

  if (user.role === 'jury') {
    if (!isJuryVerified) {
      return pathname === '/jury/personal-details';
    }
    return (
      pathname === '/jury/dashboard' ||
      pathname === '/jury/teams' ||
      pathname.startsWith('/jury/teams/') ||
      pathname === '/jury/applications' ||
      pathname.startsWith('/jury/applications/') ||
      pathname === '/jury/schedule' ||
      pathname === '/jury/results' ||
      pathname === '/jury/personal-details'
    );
  }

  if (user.role === 'partner') {
    return (
      pathname === '/partner/dashboard' ||
      pathname === '/partner/mentors' ||
      pathname.startsWith('/partner/mentors/') ||
      pathname === '/partner/jury' ||
      pathname.startsWith('/partner/jury/')
    );
  }

  if (user.role === 'admin' || user.role === 'superadmin') {
    if (pathname === '/admin/team') {
      return can('team', user);
    }
    return (
      pathname === '/admin/dashboard' ||
      pathname === '/admin/applications' ||
      pathname.startsWith('/admin/applications/') ||
      pathname === '/admin/mentors' ||
      pathname.startsWith('/admin/mentors/') ||
      pathname === '/admin/jury' ||
      pathname.startsWith('/admin/jury/') ||
      pathname === '/admin/scoring-metrics' ||
      pathname === '/admin/schedule' ||
      pathname === '/admin/results' ||
      pathname === '/admin/partners' ||
      pathname === '/admin/audit'
    );
  }

  return false;
}

export function resolvePostAuthPath(
  user: AdminUser,
  safeNext: string | null,
  mentors: MentorRecord[],
  juryMembers: JuryMemberRecord[] = []
): string {
  const cleanEmail = user.email.trim().toLowerCase();
  const isMentorVerified =
    user.role !== 'mentor' ||
    mentors.find(
      (m) =>
        (user.mentorId && m.id === user.mentorId) ||
        m.email.trim().toLowerCase() === cleanEmail
    )?.status === 'approved';
  const isJuryVerified = isJuryAccountVerified(user, juryMembers);

  if (safeNext) {
    const [nextPathname] = safeNext.split('?');
    const isPortalNamespace =
      nextPathname.startsWith('/admin') ||
      nextPathname.startsWith('/participant') ||
      nextPathname.startsWith('/mentor') ||
      nextPathname.startsWith('/jury') ||
      nextPathname.startsWith('/partner');

    if (
      !isPortalNamespace ||
      isRouteAllowedForPortal(nextPathname, user, isMentorVerified, isJuryVerified)
    ) {
      return safeNext;
    }
  }

  return getDefaultPortalRoute(user, isMentorVerified, isJuryVerified);
}
