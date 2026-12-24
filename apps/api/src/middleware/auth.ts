import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  ADM_IDLE_MS,
  can,
  type AdminUser,
  type PartnerSignupCategory,
  type Permission,
  type UserRole,
} from '@hiive/shared';
import { env } from '../config/env.js';
import { dataStore } from '../services/dataStore.js';
import { getSupabaseAdmin } from '../config/supabase.js';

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

    let user = dataStore.getUserById(decoded.uid);
    if (!user) {
      const sb = getSupabaseAdmin();
      if (sb) {
        if (decoded.role === 'partner') {
          const { data: sp } = await sb
            .from('site_partners')
            .select('id, name')
            .eq('id', decoded.uid)
            .maybeSingle();
          if (sp) {
            user = {
              id: sp.id,
              name: sp.name,
              email: `${sp.id}@partner.hiive`,
              role: 'partner',
              hacks: ['biodegradable-packaging'],
              active: true,
            };
            dataStore.getState().users.push(user);
          }
        }
        if (!user) {
          const { data: prof } = await sb
            .from('profiles')
            .select('legacy_id, full_name, email, role, partner_category, hackathon_scope, active')
            .eq('legacy_id', decoded.uid)
            .maybeSingle();
          if (prof && prof.active !== false) {
            user = {
              id: prof.legacy_id || decoded.uid,
              name: prof.full_name,
              email: prof.email,
              role: prof.role as UserRole,
              ...(prof.partner_category ? { partnerCategory: prof.partner_category as PartnerSignupCategory } : {}),
              hacks: Array.isArray(prof.hackathon_scope) && prof.hackathon_scope.length ? prof.hackathon_scope : ['biodegradable-packaging'],
              active: true,
            };
            dataStore.getState().users.push(user);
          }
        }
      }
    }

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