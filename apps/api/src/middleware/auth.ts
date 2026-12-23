import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { can, type AdminUser, type Permission } from '@hiive/shared';
import { env } from '../config/env.js';
import { resolveActiveUserForToken } from '../services/authHydrator.js';
import { signSevenDayToken } from '../services/sessionPolicy.js';

export interface AuthTokenPayload {
  uid: string;
  role: string;
  iat: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AdminUser;
    }
  }
}

export function clearSession(_uid: string): void {}

export function signAuthToken(user: AdminUser): string {
  return signSevenDayToken(user, env.JWT_SECRET);
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;

    const user = await resolveActiveUserForToken(decoded.uid);
    if (!user) {
      res.status(401).json({ error: 'Account inactive or not found' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !can(permission, req.user)) {
      res.status(403).json({ error: `Missing permission: ${permission}` });
      return;
    }
    next();
  };
}
