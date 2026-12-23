import React from 'react';
import type { UserRole } from '@hiive/shared';
import { RequireRole } from './RequireRole';

interface RoleRouteGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function RoleRouteGuard({ allowedRoles, children }: RoleRouteGuardProps) {
  return <RequireRole allow={allowedRoles}>{children}</RequireRole>;
}
