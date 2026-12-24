import jwt from 'jsonwebtoken';
import type { AdminUser } from '@hiive/shared';

export const JWT_SESSION_EXPIRY = '7d';

export function signSevenDayToken(user: AdminUser, secret: string): string {
  return jwt.sign({ uid: user.id, role: user.role }, secret, { expiresIn: JWT_SESSION_EXPIRY });
}
