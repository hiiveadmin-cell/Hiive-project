import { ROLES, type AdminUser } from '@hiive/shared';
import { signAuthToken } from '../middleware/auth.js';
import { dataStore } from './dataStore.js';

export function issueDirectLoginSession(user: AdminUser): { token: string; user: AdminUser } {
  user.last = new Date().toISOString();
  dataStore.logAudit(user.id, 'Signed in', ROLES[user.role]);
  const token = signAuthToken(user);
  return { token, user };
}
