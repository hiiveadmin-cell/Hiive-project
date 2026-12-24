import type { AdminUser, JuryMemberRecord, MentorRecord } from '@hiive/shared';
import { apiFetch, getApiToken, hasApiBackend } from './api';
import { LOGIN_PATH } from './authPaths';
import { getDefaultPortalRoute } from './portalRoutes';
import { isJuryAccountVerified, isMentorAccountVerified } from './portalSidebars';

export interface HeaderUserAuthInfo {
  isLoggedIn: boolean;
  dashboardPath: string;
  loginPath: string;
}

export function resolveHeaderUserAuth(
  user: AdminUser | null,
  mentors: MentorRecord[],
  juryMembers: JuryMemberRecord[] = []
): HeaderUserAuthInfo {
  if (!user) {
    return {
      isLoggedIn: false,
      dashboardPath: '/dashboard',
      loginPath: LOGIN_PATH,
    };
  }
  const isMentorVerified = isMentorAccountVerified(user, mentors);
  const isJuryVerified = isJuryAccountVerified(user, juryMembers);
  return {
    isLoggedIn: true,
    dashboardPath: getDefaultPortalRoute(user, isMentorVerified, isJuryVerified),
    loginPath: LOGIN_PATH,
  };
}

export function performHeaderLogout(signOut: () => void, afterLogout?: () => void): void {
  if (hasApiBackend() && getApiToken()) {
    void apiFetch('/auth/logout', { method: 'POST' });
  }
  signOut();
  afterLogout?.();
}
