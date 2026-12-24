import type { UserRole } from '@hiive/shared';

export function getSidebarConsoleLabel(role: UserRole): string {
  if (role === 'mentor') {
    return 'Mentor Portal';
  }
  if (role === 'jury') {
    return 'Jury Portal';
  }
  return 'Admin console';
}
