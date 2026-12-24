import type { AdminUser, MentorRecord } from '@hiive/shared';
import { apiFetch, getApiToken, hasApiBackend } from './api';
import { LOGIN_PATH } from './authPaths';
import { getDefaultPortalRoute } from './portalRoutes';
import { isMentorAccountVerified } from './portalSidebars';

export interface HeaderUserAuthInfo {
  isLoggedIn: boolean;
  dashboardPath: string;
  loginPath: string;
}

export function resolveHeaderUserAuth(
  user: AdminUser | null,
  mentors: MentorRecord[]
): HeaderUserAuthInfo {
  if (!user) {
    return {
      isLoggedIn: false,
      dashboardPath: '/dashboard',
      loginPath: LOGIN_PATH,
    };
  }
  const isMentorVerified = isMentorAccountVerified(user, mentors);
  return {
    isLoggedIn: true,
    dashboardPath: getDefaultPortalRoute(user, isMentorVerified),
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
