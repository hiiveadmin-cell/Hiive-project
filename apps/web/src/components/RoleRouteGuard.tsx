import React from 'react';
import { useLocation } from 'react-router-dom';
import type { UserRole } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { isRouteAllowedForPortal } from '../lib/portalRoutes';
import { isMentorAccountVerified } from '../lib/portalSidebars';
import { UnauthorizedPathPage } from '../pages/public/UnauthorizedPathPage';

interface RoleRouteGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactElement;
}

export function RoleRouteGuard({ allowedRoles, children }: RoleRouteGuardProps) {
  const { user, adm } = useApp();
  const loc = useLocation();

  if (!user) {
    return <UnauthorizedPathPage requestedPath={loc.pathname} />;
  }

  const isMentorVerified = isMentorAccountVerified(user, adm.mentors);

  if (
    !allowedRoles.includes(user.role) ||
    !isRouteAllowedForPortal(loc.pathname, user, isMentorVerified)
  ) {
    return <UnauthorizedPathPage requestedPath={loc.pathname} />;
  }

  return children;
}
