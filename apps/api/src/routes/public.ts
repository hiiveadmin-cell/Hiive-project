import { Router } from 'express';
import { z } from 'zod';
import { EVENTS, HACKS, hackShort } from '@hiive/shared';
import { publicReadLimiter, publicWriteLimiter } from '../middleware/rateLimit.js';
import { dataStore } from '../services/dataStore.js';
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

  const newApp = {
    ...d,
    deck: d.deck || {},
    video: d.video || {},
    ref,
    submitted,
    sample: false,
    mentors: [],
    status: 'submitted' as const,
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

  const leadEmail = d.members[0]?.email || '';
  await enqueueNotification({
    type: 'registration_ack',
    recipient: leadEmail,
    channels: ['email'],
    payload: { ref, team: d.team, hack: d.hack },
  });
  if (leadEmail) {
    await sendEmail({
      to: leadEmail,
      subject: `[HiiVE Legrand Challenge] Application Received — ${ref}`,
      text: `Dear ${d.members[0]?.name || d.team},\n\nThank you for registering "${d.team}" (${d.title}) for ${hackShort(d.hack)}.\nYour reference number is ${ref}.\n\nOur screening team will review your submission and notify you by email.\n\nRegards,\nHiiVE Team`,
    });
  }

  res.status(202).json({ ref, status: 'submitted', submitted });
});

publicRouter.post('/mentors', publicWriteLimiter, async (req, res) => {
  const ref = `HIV-MN-${String(Math.floor(100000 + Math.random() * 900000))}`;
  const body = req.body || {};
  let id = 'mn' + Date.now().toString(36);
  const cleanEmail = String(body.email || '').trim().toLowerCase();

  const sb = getSupabaseAdmin();
  if (sb && cleanEmail) {
    const { data, error } = await sb
      .from('mentors')
      .upsert(
        {
          ref_code: ref,
          salutation: body.sal || '',
          full_name: body.name || '',
          gender: body.gender || 'Prefer not to say',
          nationality: body.nat || 'Indian',
          email: cleanEmail,
          mobile: body.mobile || '',
          state: body.state || 'Maharashtra',
          city: body.city || 'Pune',
          id_type: body.idt || 'aadhaar',
          id_file_path: body.idf || '',
          education: body.edu || [],
          certifications: body.certs || [],
          cert_files: body.certFiles || [],
          assoc_org: body.assoc !== 'no',
          org_name: body.org || '',
          org_type: body.orgt || '',
          designation: body.desig || '',
          experience_years: Number(body.exp || 0),
          domains: body.doms || [],
          expertise_areas: body.areas || [],
          research_summary: body.research || body.bio || '',
          bio: body.bio || '',
          hackathons: body.hacks || ['biodegradable-packaging'],
          hours_per_month: body.hours || '5-8',
          mentoring_mode: body.mode || 'both',
          languages: body.langs || ['English'],
          status: 'pending',
          is_sample: false,
          partner_id: body.partnerId || null,
        },
        { onConflict: 'email' }
      )
      .select('id, ref_code')
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (data?.id) id = String(data.id);
  }

  const record = {
    ...body,
    id,
    ref,
    email: cleanEmail,
    status: 'pending' as const,
    at: new Date().toISOString(),
    sample: false,
  };
  dataStore.getState().mentors = [
    record,
    ...dataStore.getState().mentors.filter((m) => m.email.toLowerCase() !== cleanEmail),
  ];
  dataStore.logAudit('public', 'Mentor application received', `${ref} · ${body.name || 'Mentor'}`);

  await enqueueNotification({
    type: 'mentor_ack',
    recipient: cleanEmail,
    channels: ['email'],
    payload: { ref, name: body.name },
  });

  res.status(202).json({ ref, id, status: 'pending' });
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

// Direct browser-to-Supabase Storage signed upload URL (never proxies large files through Express)
publicRouter.post('/uploads/signed-url', publicWriteLimiter, async (req, res) => {
  const { bucket = 'submissions', path } = req.body || {};
  if (bucket !== 'submissions') {
    res.status(400).json({ error: 'Invalid storage bucket' });
    return;
  }
  if (!path || typeof path !== 'string' || path.length > 300 || path.includes('..') || path.startsWith('/')) {
    res.status(400).json({ error: 'Valid storage path is required' });
    return;
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    res.json({ demo: true, signedUrl: null, path });
    return;
  }
  const { data, error } = await sb.storage.from(bucket).createSignedUploadUrl(path);
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ demo: false, ...data });
});