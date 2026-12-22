import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ADM_IDLE_MS, can, type AdminUser, type Permission } from '@hiive/shared';
import { env } from '../config/env.js';
import { dataStore } from '../services/dataStore.js';
import { resolveActiveUserForToken } from '../services/authHydrator.js';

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

// Tracks last activity timestamp per user ID for 30-minute idle logout enforcement.
// In multi-container production, store in Redis with EX=1800 instead of process memory.
const activityMap = new Map<string, number>();

export function touchSession(uid: string): void {
  activityMap.set(uid, Date.now());
}

export function clearSession(uid: string): void {
  activityMap.delete(uid);
}

export function signAuthToken(user: AdminUser): string {
  touchSession(user.id);
  return jwt.sign({ uid: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: '8h' });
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
    const lastActive = activityMap.get(decoded.uid);
    if (lastActive && Date.now() - lastActive > ADM_IDLE_MS) {
      activityMap.delete(decoded.uid);
      res.status(401).json({ error: 'Session expired after 30 minutes of inactivity', code: 'IDLE_TIMEOUT' });
      return;
    }

    const user = await resolveActiveUserForToken(decoded.uid);
    if (!user) {
      res.status(401).json({ error: 'Account inactive or not found' });
      return;
    }

    touchSession(user.id);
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
