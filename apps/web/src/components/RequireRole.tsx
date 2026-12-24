import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { LOGIN_PATH } from '../lib/authPaths';
import {
  getDashboardPathForRole,
  getDefaultPortalRoute,
  isRouteAllowedForPortal,
} from '../lib/portalRoutes';
import { isJuryAccountVerified, isMentorAccountVerified } from '../lib/portalSidebars';
import { UnauthorizedPathPage } from '../pages/public/UnauthorizedPathPage';

export const homeFor = (role: UserRole): string => getDashboardPathForRole(role);

export function RequireRole({
  allow,
  children,
}: {
  allow: UserRole[];
  children: React.ReactNode;
}) {
  const { user, adm } = useApp();
  const loc = useLocation();

  if (!user) {
    return <UnauthorizedPathPage requestedPath={loc.pathname} />;
  }

  const isMentorVerified = isMentorAccountVerified(user, adm.mentors);
  const isJuryVerified = isJuryAccountVerified(user, adm.juryMembers || []);

  if (
    !allow.includes(user.role) ||
    !isRouteAllowedForPortal(loc.pathname, user, isMentorVerified, isJuryVerified)
  ) {
    return <UnauthorizedPathPage requestedPath={loc.pathname} />;
  }

  return <>{children}</>;
}

export function RoleHome() {
  const { user, adm } = useApp();
  if (!user) {
    return <Navigate to={LOGIN_PATH} replace />;
  }
  const isMentorVerified = isMentorAccountVerified(user, adm.mentors);
  const isJuryVerified = isJuryAccountVerified(user, adm.juryMembers || []);
  return <Navigate to={getDefaultPortalRoute(user, isMentorVerified, isJuryVerified)} replace />;
}
