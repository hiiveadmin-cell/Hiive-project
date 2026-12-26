import { Router } from 'express';
import { z } from 'zod';
import { ADM_PASS, ROLES, type AdminUser, type PartnerSignupCategory, type UserRole } from '@hiive/shared';
import { authLimiter } from '../middleware/rateLimit.js';
import { clearSession, requireAuth, signAuthToken } from '../middleware/auth.js';
import { dataStore } from '../services/dataStore.js';
import { issueDirectLoginSession } from '../services/directLogin.js';
import { sendOtpEmail } from '../services/emailService.js';
import { createSupabaseAuthClient, getSupabaseAdmin } from '../config/supabase.js';
import { env } from '../config/env.js';

export const authRouter = Router();

const pendingOtps = new Map<
  string,
  {
    purpose: 'signup';
    name?: string;
    role?: UserRole;
    partnerCategory?: PartnerSignupCategory;
    email: string;
    password?: string;
    otp: string;
    tries: number;
    exp: number;
  }
>();

const failedLogins = new Map<string, { count: number; lockUntil: number }>();

const loginSchema = z.object({
  identifier: z.string().min(1).optional(),
  email: z.string().min(1).optional(),
  password: z.string().min(1),
});

async function findOrHydrateUser(identifier: string, password: string): Promise<{ user: AdminUser | undefined; passwordValid: boolean }> {
  const clean = identifier.trim().toLowerCase();
  let user =
    dataStore.getUserByEmail(clean) ||
    dataStore.getState().users.find((u) => u.id.toLowerCase() === clean);

  const sb = getSupabaseAdmin();
  if (!user && sb) {
    const { data: prof } = await sb
      .from('profiles')
      .select('legacy_id, full_name, email, role, partner_category, hackathon_scope, mentor_id, jury_id, active')
      .or(`email.eq.${clean},legacy_id.eq.${clean}`)
      .maybeSingle();

    if (prof) {
      user = {
        id: prof.legacy_id || prof.email.split('@')[0],
        name: prof.full_name,
        email: prof.email,
        role: prof.role as UserRole,
        ...(prof.partner_category ? { partnerCategory: prof.partner_category as PartnerSignupCategory } : {}),
        hacks: Array.isArray(prof.hackathon_scope) && prof.hackathon_scope.length ? prof.hackathon_scope : ['biodegradable-packaging'],
        active: prof.active !== false,
        ...(prof.mentor_id ? { mentorId: String(prof.mentor_id) } : {}),
        ...(prof.jury_id ? { juryId: String(prof.jury_id) } : {}),
      };
      dataStore.getState().users.push(user);
    } else if (clean.includes('@')) {
      const [{ data: mRow }, { data: jRow }] = await Promise.all([
        sb.from('mentors').select('id, full_name, email, hackathons, status').eq('email', clean).maybeSingle(),
        sb.from('jury_members').select('id, full_name, email, hackathons, status').eq('email', clean).maybeSingle(),
      ]);
      if (mRow && mRow.status === 'approved') {
        user = {
          id: `mn_${String(mRow.id).slice(0, 12)}`,
          name: String(mRow.full_name || clean),
          email: clean,
          role: 'mentor',
          hacks: Array.isArray(mRow.hackathons) && mRow.hackathons.length ? (mRow.hackathons as string[]) : ['biodegradable-packaging'],
          active: true,
          mentorId: String(mRow.id),
        };
        dataStore.getState().users.push(user);
      } else if (jRow && jRow.status === 'approved') {
        user = {
          id: `jr_${String(jRow.id).slice(0, 12)}`,
          name: String(jRow.full_name || clean),
          email: clean,
          role: 'jury',
          hacks: Array.isArray(jRow.hackathons) && jRow.hackathons.length ? (jRow.hackathons as string[]) : ['biodegradable-packaging'],
          active: true,
          juryId: String(jRow.id),
        };
        dataStore.getState().users.push(user);
      }
    }
  }

  let passwordValid = Boolean(user && env.DEMO_MODE && password === ADM_PASS);

  if (!passwordValid && sb) {
    const emailToTry = user?.email || (clean.includes('@') ? clean : '');
    const authSb = createSupabaseAuthClient();
    if (emailToTry && authSb) {
      const { data, error } = await authSb.auth.signInWithPassword({
        email: emailToTry,
        password,
      });
      if (!error && data.user) {
        passwordValid = true;
        if (!user) {
          const meta = data.user.user_metadata as
            | { name?: string; role?: UserRole; partnerCategory?: PartnerSignupCategory; user_id?: string }
            | undefined;
          user = {
            id: meta?.user_id || data.user.id,
            name: meta?.name || emailToTry.split('@')[0],
            email: emailToTry,
            role: meta?.role || 'participant',
            ...(meta?.partnerCategory ? { partnerCategory: meta.partnerCategory } : {}),
            hacks: meta?.role === 'superadmin' || meta?.role === 'admin' ? ['*'] : ['biodegradable-packaging'],
            active: true,
          };
          dataStore.getState().users.push(user);
        }
      }
    }
  }

  return { user, passwordValid };
}

authRouter.post('/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  const rawIdentifier = (parsed.data?.identifier || parsed.data?.email || '').trim().toLowerCase();
  if (!parsed.success || !rawIdentifier) {
    res.status(400).json({ error: 'Enter your email or User ID and password.' });
    return;
  }

  const lock = failedLogins.get(rawIdentifier);
  if (lock && Date.now() < lock.lockUntil) {
    const secs = Math.ceil((lock.lockUntil - Date.now()) / 1000);
    res.status(429).json({ error: `Too many wrong attempts. Try again in ${secs} seconds.` });
    return;
  }

  const { user, passwordValid } = await findOrHydrateUser(rawIdentifier, parsed.data.password);

  if (!user || !passwordValid) {
    const prev = failedLogins.get(rawIdentifier) || { count: 0, lockUntil: 0 };
    const nextCount = prev.count + 1;
    failedLogins.set(rawIdentifier, {
      count: nextCount >= 5 ? 0 : nextCount,
      lockUntil: nextCount >= 5 ? Date.now() + 60 * 1000 : 0,
    });
    if (nextCount >= 5) {
      res.status(429).json({ error: '5 wrong passwords. Sign-in is locked for 60 seconds.' });
      return;
    }
    res.status(401).json({ error: 'The email/User ID or password is not correct.' });
    return;
  }

  failedLogins.delete(rawIdentifier);

  if (!user.active) {
    res.status(403).json({ error: 'This account has been deactivated. Contact the HiiVE super admin.' });
    return;
  }

  res.json(issueDirectLoginSession(user));
});

const signupSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['partner', 'mentor', 'participant']).default('participant'),
  partnerCategory: z.enum(['Universities', 'Industry', 'Community', 'Government']).optional(),
});

authRouter.post('/signup', authLimiter, async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid full name, email, role, and password (min 8 chars).' });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const sb = getSupabaseAdmin();
  let existingProfileHasAuth = false;
  if (sb) {
    const { data: existing } = await sb
      .from('profiles')
      .select('email, auth_user_id')
      .eq('email', email)
      .maybeSingle();
    if (existing) {
      existingProfileHasAuth = Boolean(existing.auth_user_id);
      if (existingProfileHasAuth) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
    }
  } else if (dataStore.getUserByEmail(email)) {
    const existingMemUser = dataStore.getUserByEmail(email);
    const isPartnerPreadded =
      (existingMemUser?.role === 'mentor' &&
        dataStore.getState().mentors.some((m) => m.email.toLowerCase() === email && m.partnerId)) ||
      (existingMemUser?.role === 'jury' &&
        (dataStore.getState().juryMembers || []).some((j) => j.email.toLowerCase() === email && j.partnerId));
    if (!isPartnerPreadded) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
  }

  const otp = String(100000 + Math.floor(Math.random() * 900000));
  const challengeId = 'sup_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

  pendingOtps.set(challengeId, {
    purpose: 'signup',
    name: parsed.data.name.trim(),
    role: parsed.data.role,
    partnerCategory: parsed.data.partnerCategory,
    email,
    password: parsed.data.password,
    otp,
    tries: 0,
    exp: Date.now() + 5 * 60 * 1000,
  });

  const emailResult = await sendOtpEmail(email, otp, 'signup');
  res.json({
    challengeId,
    email,
    emailSent: emailResult.sent,
    ...(env.DEMO_MODE ? { demoOtp: otp } : {}),
  });
});

const verifySchema = z.object({
  challengeId: z.string().min(1),
  otp: z.string().regex(/^[0-9]{6}$/),
});

authRouter.post('/verify-otp', authLimiter, async (req, res) => {
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid 6-digit one-time code.' });
    return;
  }

  const entry = pendingOtps.get(parsed.data.challengeId);
  if (!entry || Date.now() > entry.exp) {
    pendingOtps.delete(parsed.data.challengeId);
    res.status(401).json({ error: 'One-time code expired. Please try again.' });
    return;
  }

  if (entry.otp !== parsed.data.otp) {
    entry.tries += 1;
    if (entry.tries >= 3) {
      pendingOtps.delete(parsed.data.challengeId);
      res.status(429).json({ error: 'Too many wrong codes. Try again in 60 seconds.' });
      return;
    }
    res.status(401).json({ error: `That code is not correct. ${3 - entry.tries} attempt(s) left.` });
    return;
  }

  pendingOtps.delete(parsed.data.challengeId);

  if (entry.purpose === 'signup') {
    const baseId = entry.email.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 24) || 'user';
    let uid = baseId.toLowerCase();
    let suffix = 1;
    while (dataStore.getState().users.some((u) => u.id.toLowerCase() === uid)) {
      uid = `${baseId.toLowerCase()}_${suffix++}`;
    }
    if (entry.role === 'partner') {
      const check = getSupabaseAdmin();
      while (check && (await check.from('site_partners').select('id').eq('id', uid).maybeSingle()).data) {
        uid = `${baseId.toLowerCase()}_${suffix++}`;
      }
    }


    const role: UserRole = entry.role || 'participant';
    const sb = getSupabaseAdmin();
    const existingStateUser = dataStore.getUserByEmail(entry.email);
    let linkedMentorId = existingStateUser?.mentorId;
    let linkedJuryId = existingStateUser?.juryId;
    let hacks =
      existingStateUser?.hacks?.length
        ? [...existingStateUser.hacks]
        : role === 'superadmin' || role === 'admin'
          ? ['*']
          : ['biodegradable-packaging'];

    if (sb) {
      if (role === 'mentor' && !linkedMentorId) {
        const { data: mRow } = await sb
          .from('mentors')
          .select('id, hackathons')
          .eq('email', entry.email)
          .maybeSingle();
        if (mRow?.id) {
          linkedMentorId = String(mRow.id);
          if (Array.isArray(mRow.hackathons) && mRow.hackathons.length) {
            hacks = mRow.hackathons as string[];
          }
        }
      } else if (role === 'jury' && !linkedJuryId) {
        const { data: jRow } = await sb
          .from('jury_members')
          .select('id, hackathons')
          .eq('email', entry.email)
          .maybeSingle();
        if (jRow?.id) {
          linkedJuryId = String(jRow.id);
          if (Array.isArray(jRow.hackathons) && jRow.hackathons.length) {
            hacks = jRow.hackathons as string[];
          }
        }
      }
    }

    const newUser: AdminUser = {
      id: existingStateUser?.id || uid,
      name: entry.name || existingStateUser?.name || uid,
      email: entry.email,
      role,
      ...(role === 'partner' && entry.partnerCategory ? { partnerCategory: entry.partnerCategory } : {}),
      ...(linkedMentorId ? { mentorId: linkedMentorId } : {}),
      ...(linkedJuryId ? { juryId: linkedJuryId } : {}),
      hacks,
      active: true,
      last: new Date().toISOString(),
    };

    if (sb && entry.password) {
      let authUserId: string | null = null;
      const { data: created, error: adminErr } = await sb.auth.admin.createUser({
        email: entry.email,
        password: entry.password,
        email_confirm: true,
        user_metadata: {
          name: newUser.name,
          role: newUser.role,
          ...(newUser.partnerCategory ? { partnerCategory: newUser.partnerCategory } : {}),
          user_id: uid,
        },
      });
      if (!adminErr && created?.user?.id) {
        authUserId = created.user.id;
      } else {
        const authSb = createSupabaseAuthClient();
        const { data: signedUp, error: signUpErr } = authSb
          ? await authSb.auth.signUp({
              email: entry.email,
              password: entry.password,
              options: {
                data: {
                  name: newUser.name,
                  role: newUser.role,
                  ...(newUser.partnerCategory ? { partnerCategory: newUser.partnerCategory } : {}),
                  user_id: uid,
                },
              },
            })
          : { data: { user: null }, error: new Error('Supabase Auth client unavailable') };
        if (signUpErr) {
          console.error('[auth/signup] Supabase Auth error:', signUpErr.message);
        } else {
          authUserId = signedUp.user?.id || null;
        }
      }

      if (newUser.role === 'partner') {
        const catMap: Record<string, string> = {
          Universities: 'education',
          Industry: 'corporates',
          Community: 'ngo',
          Government: 'ngo',
        };
        const { error: spErr } = await sb.from('site_partners').insert(
          {
            id: uid,
            category: catMap[newUser.partnerCategory || ''] || 'corporates',
            name: newUser.name,
            url: 'https://hiive.in',
            logo: '',
            description_en: newUser.partnerCategory ? `${newUser.partnerCategory} partner` : 'Partner',
            sort: Math.floor(Date.now() / 1000),
          }
        );
        if (spErr) {
          console.error('[auth/signup] Supabase site_partners upsert error:', spErr.message);
        }
        if (!spErr && authUserId) {
          const { error: linkErr } = await sb.from('partner_accounts')
            .insert({ partner_id: uid, email: entry.email, auth_user_id: authUserId });
          if (linkErr) {
            await sb.from('site_partners').delete().eq('id', uid);
            res.status(409).json({ error: 'Could not create this partner account. The email may already be registered.' });
            return;
          }
        }
      } else {
        const { error: profErr } = await sb.from('profiles').upsert(
          {
            auth_user_id: authUserId,
            legacy_id: newUser.id,
            full_name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            partner_category: null,
            ...(newUser.mentorId ? { mentor_id: newUser.mentorId } : {}),
            ...(newUser.juryId ? { jury_id: newUser.juryId } : {}),
            hackathon_scope: hacks,
            active: true,
            last_sign_in_at: new Date().toISOString(),
          },
          { onConflict: 'email' }
        );
        if (profErr) {
          console.error('[auth/signup] Supabase profiles upsert error:', profErr.message);
        }
      }
    }

    const existingMemIdx = dataStore
      .getState()
      .users.findIndex((u) => u.email.toLowerCase() === newUser.email.toLowerCase());
    if (existingMemIdx >= 0) {
      dataStore.getState().users[existingMemIdx] = newUser;
    } else {
      dataStore.getState().users.push(newUser);
    }
    dataStore.logAudit(newUser.id, `Signed up as ${ROLES[role]}`, newUser.email);
    const token = signAuthToken(newUser);
    res.json({ token, user: newUser });
    return;
  }

  res.status(401).json({ error: 'One-time code is only valid for signup verification.' });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  if (req.user) {
    clearSession(req.user.id);
    dataStore.logAudit(req.user.id, 'Signed out', '');
  }
  res.json({ ok: true });
});