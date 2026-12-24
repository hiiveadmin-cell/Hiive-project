import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import {
  EVENTS,
  HACKS,
  hackShort,
  hasActiveMembershipInHackathon,
  initializeTeamInvites,
  isRegistrationComplete,
  normalizeInviteEmail,
} from '@hiive/shared';
import { env } from '../config/env.js';
import { publicReadLimiter, publicWriteLimiter } from '../middleware/rateLimit.js';
import { resolveActiveUserForToken } from '../services/authHydrator.js';
import { dataStore } from '../services/dataStore.js';
import { buildMentorRecordFromPayload, upsertMentorInSupabase } from '../services/mentorStore.js';
import {
  ensureStorageBucket,
  recordUploadLog,
  resolveBucketAndPath,
  type UploadTracePayload,
} from '../services/uploadService.js';
import { enqueueNotification } from '../services/queueService.js';
import { sendEmail } from '../services/emailService.js';
import { getSupabaseAdmin } from '../config/supabase.js';

export const publicRouter = Router();

publicRouter.get('/hackathons', publicReadLimiter, (_req, res) => {
  res.json({ hackathons: HACKS });
});

publicRouter.get('/events', publicReadLimiter, (_req, res) => {
  res.json({ events: EVENTS });
});

publicRouter.get('/results', publicReadLimiter, (_req, res) => {
  const results = dataStore.getState().results;
  const published = Object.fromEntries(
    Object.entries(results).filter(([, r]) => r.status === 'published')
  );
  res.json({ results: published });
});

publicRouter.get('/mentors/approved', publicReadLimiter, (req, res) => {
  const hk = typeof req.query.hack === 'string' ? req.query.hack : '';
  const list = dataStore
    .getState()
    .mentors.filter((m) => m.status === 'approved' && (!hk || m.hacks.includes(hk)))
    .map(({ id, sal, name, org, desig, free, assoc, exp, areas, langs, mode, bio, hacks }) => ({
      id, sal, name, org, desig, free, assoc, exp, areas, langs, mode, bio, hacks,
    }));
  res.json({ mentors: list });
});

const regSchema = z.object({
  hack: z.string().min(1),
  team: z.string().min(1),
  title: z.string().min(1).max(100),
  cat: z.string().min(1),
  state: z.string().min(1),
  dist: z.string().min(1),
  city: z.string().min(1),
  pin: z.string().regex(/^[1-9][0-9]{5}$/),
  stage: z.string().min(1),
  dom: z.string().min(1),
  prob: z.string().min(1).max(600),
  sol: z.string().min(1).max(800),
  tech: z.string().optional().default(''),
  prod: z.string().max(100).optional().default(''),
  prodDet: z.string().optional().default(''),
  members: z.array(z.any()).min(1).max(4),
  deck: z.any().optional(),
  video: z.any().optional(),
  pw: z.array(z.any()).optional().default([]),
  pwFiles: z.array(z.string()).optional().default([]),
  answers: z.array(z.string()).min(1),
  citizen: z.boolean(),
  mentorMode: z.enum(['assign', 'choose']).optional().default('assign'),
  mentorPref: z.array(z.string()).optional().default([]),
});

publicRouter.post('/registrations', publicWriteLimiter, async (req, res) => {
  const idemKey = req.header('Idempotency-Key');
  if (idemKey) {
    const existingRef = dataStore.checkIdempotency(idemKey);
    if (existingRef) {
      res.status(200).json({ ref: existingRef, deduplicated: true });
      return;
    }
  }

  const parsed = regSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration payload', details: parsed.error.flatten() });
    return;
  }

  const d = parsed.data;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(authHeader.slice(7), env.JWT_SECRET) as { uid?: string };
      if (decoded?.uid) {
        const authUser = await resolveActiveUserForToken(decoded.uid);
        if (authUser && d.members.length > 0) {
          const submittedLeadEmail = normalizeInviteEmail(String(d.members[0]?.email || ''));
          const accountEmail = normalizeInviteEmail(authUser.email);
          if (submittedLeadEmail !== accountEmail) {
            res.status(403).json({
              error: 'Team Lead email must match your registered account email and cannot be changed.',
            });
            return;
          }
          if (authUser.role === 'participant') {
            await dataStore.syncApplicationsFromSupabase();
            if (hasActiveMembershipInHackathon(dataStore.getState().apps, d.hack, authUser.email)) {
              res.status(400).json({
                error: 'You already belong to an active team for this hackathon. Decline an invite first before registering a new team.',
              });
              return;
            }
          }
          d.members[0] = { ...d.members[0], lead: true, email: authUser.email };
        }
      }
    } catch {
      res.status(401).json({ error: 'Invalid or expired authentication token' });
      return;
    }
  }

  const minMembers = d.cat === 'Open category' ? 1 : 2;
  if (d.members.length < minMembers || d.members.length > 4) {
    res.status(400).json({
      error: `Team size for ${d.cat} must be between ${minMembers} and 4 members.`,
    });
    return;
  }
  const prefix = d.hack === 'biodegradable-packaging' ? 'LG' : 'RH';
  const ref = `HIV-HK-${prefix}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const submitted = new Date().toISOString();
  const initializedMembers = initializeTeamInvites(d.members, submitted);
  const inviteCompletion: 'pending' | 'complete' = isRegistrationComplete({
    hack: d.hack,
    cat: d.cat,
    members: initializedMembers,
  })
    ? 'complete'
    : 'pending';

  const newApp = {
    ...d,
    members: initializedMembers,
    deck: d.deck || {},
    video: d.video || {},
    ref,
    submitted,
    sample: false,
    mentors: [],
    status: 'submitted' as const,
    inviteCompletion,
    screen: null,
  };

  try {
    await dataStore.saveApplicationToSupabase(newApp, idemKey);
  } catch (err) {
    console.error('[public/registrations] Failed to save registration:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to persist registration to database',
    });
    return;
  }

  dataStore.getState().apps.unshift(newApp);

  if (idemKey) dataStore.saveIdempotency(idemKey, ref);
  dataStore.logAudit('public', 'Registration received', `${ref} · ${d.team} · ${hackShort(d.hack)}`);

  const lead = initializedMembers.find((m) => m.lead) || initializedMembers[0];
  const leadEmail = lead?.email || '';
  await enqueueNotification({
    type: 'registration_ack',
    recipient: leadEmail,
    channels: ['email'],
    payload: { ref, team: d.team, hack: d.hack, inviteCompletion },
  });
  if (leadEmail) {
    await sendEmail({
      to: leadEmail,
      subject: `[HiiVE Legrand Challenge] Application Received — ${ref}`,
      text: `Dear ${lead?.name || d.team},\n\nThank you for registering "${d.team}" (${d.title}) for ${hackShort(d.hack)}.\nYour reference number is ${ref}.\n\n${
        inviteCompletion === 'pending'
          ? 'Your added team members must accept their team invite from their Participant Dashboard before registration is marked complete.\n\n'
          : ''
      }Regards,\nHiiVE Team`,
    });
  }

  for (const member of initializedMembers) {
    if (!member.lead && member.inviteStatus === 'pending' && member.email) {
      await enqueueNotification({
        type: 'team_invite',
        recipient: member.email,
        channels: ['email'],
        payload: { ref, team: d.team, hack: d.hack, invitedBy: lead?.name || d.team },
      });
      await sendEmail({
        to: member.email,
        subject: `[HiiVE] Team Invitation from ${d.team} — ${ref}`,
        text: `Dear ${member.name || 'Participant'},\n\n${lead?.name || 'Your team lead'} has added you to team "${d.team}" for ${hackShort(d.hack)} (Ref: ${ref}).\n\nPlease log in or sign up with this email on the Participant Portal and accept your invite from the Dashboard to complete team registration.\n\nRegards,\nHiiVE Team`,
      });
    }
  }

  res.status(202).json({
    ref,
    status: 'submitted',
    submitted,
    inviteCompletion,
    members: initializedMembers,
  });
});

publicRouter.post('/mentors', publicWriteLimiter, async (req, res) => {
  const ref = `HIV-MN-${String(Math.floor(100000 + Math.random() * 900000))}`;
  const body = (req.body || {}) as Record<string, unknown>;
  const cleanEmail = String(body.email || '').trim().toLowerCase();
  const id = 'mn' + Date.now().toString(36);
  let record = buildMentorRecordFromPayload(body, { id, ref });
  try {
    record = await upsertMentorInSupabase(record);
  } catch (err) {
    console.error('[public/mentors] Failed to persist mentor to Supabase:', err);
  }
  const partnerId = String(body.partnerId || '');
  if (partnerId) {
    record.partnerId = partnerId;
    await getSupabaseAdmin()?.from('mentors').update({ partner_id: partnerId }).eq('email', cleanEmail);
  }
  dataStore.getState().mentors.unshift(record);
  dataStore.logAudit('public', 'Mentor application received', `${record.ref} · ${body.name || 'Mentor'}`);

  await enqueueNotification({
    type: 'mentor_ack',
    recipient: cleanEmail,
    channels: ['email'],
    payload: { ref: record.ref, name: body.name },
  });

  res.status(202).json({ ref: record.ref, id: record.id, status: 'pending' });
});

publicRouter.post('/visits', publicWriteLimiter, async (req, res) => {
  const ref = `HIV-VS-${String(Math.floor(100000 + Math.random() * 900000))}`;
  dataStore.addVisit({ ref, ...req.body, createdAt: new Date().toISOString() });
  await enqueueNotification({
    type: 'visit_pass',
    recipient: req.body?.email || '',
    channels: ['email', 'sms'],
    payload: { ref, ...req.body },
  });
  res.status(202).json({ ref });
});

publicRouter.post('/grievances', publicWriteLimiter, async (req, res) => {
  const ticket = `HIV-GR-${String(Math.floor(100000 + Math.random() * 900000))}`;
  dataStore.addGrievance({ ticket, status: 'under_review', ...req.body, createdAt: new Date().toISOString() });
  await enqueueNotification({
    type: 'grievance_ticket',
    recipient: req.body?.email || '',
    channels: ['email', 'sms'],
    payload: { ticket },
  });
  res.status(202).json({ ticket, status: 'under_review' });
});

publicRouter.get('/grievances/track', publicReadLimiter, (req, res) => {
  const ticket = String(req.query.ticket || '').trim();
  const mobile = String(req.query.mobile || '').trim();
  const found = dataStore.findGrievance(ticket, mobile);
  res.json({
    ticket: ticket.toUpperCase(),
    status: found ? found.status : 'under_review',
    found: !!found,
  });
});

publicRouter.post('/uploads/signed-url', publicWriteLimiter, async (req, res) => {
  const { bucket: rawBucket = 'submissions', path: rawPath, trace } = (req.body || {}) as {
    bucket?: string;
    path?: string;
    trace?: UploadTracePayload;
  };
  const resolved = resolveBucketAndPath(String(rawPath || ''), rawBucket);
  if (!resolved.ok) {
    res.status(400).json({ error: resolved.error });
    return;
  }

  const { bucket, path } = resolved;
  const actorId = String(trace?.ownerId || trace?.ownerEmail || 'public');
  const sb = getSupabaseAdmin();

  if (!sb) {
    await recordUploadLog({
      actorId,
      actorEmail: trace?.ownerEmail,
      bucket,
      storagePath: path,
      status: 'signed_url_issued',
      trace,
    });
    res.json({ demo: true, bucket, signedUrl: null, path });
    return;
  }

  await ensureStorageBucket(bucket);
  const { data, error } = await sb.storage.from(bucket).createSignedUploadUrl(path);
  if (error) {
    await recordUploadLog({
      actorId,
      actorEmail: trace?.ownerEmail,
      bucket,
      storagePath: path,
      status: 'failed',
      trace,
      errorMessage: error.message,
    });
    res.status(500).json({ error: error.message });
    return;
  }

  await recordUploadLog({
    actorId,
    actorEmail: trace?.ownerEmail,
    bucket,
    storagePath: data?.path || path,
    status: 'signed_url_issued',
    trace,
  });

  res.json({ demo: false, bucket, ...data });
});

publicRouter.post('/uploads/complete', publicWriteLimiter, async (req, res) => {
  const { bucket: rawBucket, path: rawPath, status, error, trace } = (req.body || {}) as {
    bucket?: string;
    path?: string;
    status?: 'uploaded' | 'failed';
    error?: string;
    trace?: UploadTracePayload;
  };
  const resolved = resolveBucketAndPath(String(rawPath || ''), rawBucket);
  if (!resolved.ok) {
    res.status(400).json({ error: resolved.error });
    return;
  }
  const logStatus = status === 'failed' ? 'failed' : 'uploaded';
  const entry = await recordUploadLog({
    actorId: String(trace?.ownerId || trace?.ownerEmail || 'public'),
    actorEmail: trace?.ownerEmail,
    bucket: resolved.bucket,
    storagePath: resolved.path,
    status: logStatus,
    trace,
    errorMessage: error,
  });
  res.json({ logged: true, id: entry.id });
});
