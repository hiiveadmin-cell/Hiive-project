import { Router } from 'express';
import {
  ADM_REQ_EVAL,
  can,
  computeAppScore,
  critTotal,
  EVAL_ST,
  hackShort,
  inScope,
  ROLES,
  type AdminUser,
  type AppStatus,
  type PartnerSignupCategory,
} from '@hiive/shared';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { dataStore } from '../services/dataStore.js';
import { enqueueNotification } from '../services/queueService.js';
import { sendTeamStatusEmail } from '../services/emailService.js';
import { getSupabaseAdmin } from '../config/supabase.js';

export const adminRouter = Router();
adminRouter.use(requireAuth);

const param = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] || '' : v || '');

// Full hydrated state for the current role (filtered by scope & PII permissions)
adminRouter.get('/state', async (req, res) => {
  await dataStore.syncApplicationsFromSupabase();

  const u = req.user!;
  const state = dataStore.getState();
  const sb = getSupabaseAdmin();

  if (sb) {
    const { data: profs } = await sb
      .from('profiles')
      .select('legacy_id, full_name, email, role, partner_category, hackathon_scope, active')
      .eq('role', 'partner');
    for (const p of profs || []) {
      if (!dataStore.getUserByEmail(p.email)) {
        state.users.push({
          id: p.legacy_id || p.email.split('@')[0],
          name: p.full_name,
          email: p.email,
          role: 'partner',
          ...(p.partner_category ? { partnerCategory: p.partner_category as PartnerSignupCategory } : {}),
          hacks: Array.isArray(p.hackathon_scope) && p.hackathon_scope.length ? p.hackathon_scope : ['biodegradable-packaging'],
          active: p.active !== false,
        });
      }
    }

    const { data: mRows } = await sb.from('mentors').select('*').order('created_at', { ascending: false });
    for (const r of mRows || []) {
      const idx = state.mentors.findIndex(
        (m) => m.id === String(r.id) || m.email.toLowerCase() === String(r.email).toLowerCase()
      );
      const mapped = {
        id: String(r.id),
        ref: String(r.ref_code),
        sal: String(r.salutation || ''),
        name: String(r.full_name || ''),
        gender: String(r.gender || ''),
        nat: String(r.nationality || 'Indian'),
        email: String(r.email || ''),
        mobile: String(r.mobile || ''),
        state: String(r.state || 'Maharashtra'),
        city: String(r.city || ''),
        li: String(r.linkedin_url || ''),
        idt: String(r.id_type || 'aadhaar'),
        idf: String(r.id_file_path || ''),
        photo: String(r.photo_path || ''),
        edu: Array.isArray(r.education) ? r.education : [],
        certs: Array.isArray(r.certifications) ? r.certifications : [],
        certFiles: Array.isArray(r.cert_files) ? r.cert_files : [],
        assoc: (r.assoc_org ? 'yes' : 'no') as 'yes' | 'no',
        org: String(r.org_name || ''),
        orgt: String(r.org_type || ''),
        desig: String(r.designation || ''),
        dept: String(r.department || ''),
        orgCity: String(r.org_city || ''),
        orgSince: String(r.org_since || ''),
        orgEmail: String(r.org_email || ''),
        noc: String(r.noc_file_path || ''),
        free: String(r.freelance_status || ''),
        exp: Number(r.experience_years || 0),
        prevm: String(r.prev_mentored || ''),
        prevmDet: String(r.prev_mentored_details || ''),
        doms: Array.isArray(r.domains) ? r.domains : [],
        areas: Array.isArray(r.expertise_areas) ? r.expertise_areas : [],
        research: String(r.research_summary || ''),
        pubs: String(r.publications_count || ''),
        pat: String(r.patents_count || ''),
        scholar: String(r.scholar_url || ''),
        bio: String(r.bio || ''),
        hacks: Array.isArray(r.hackathons) ? r.hackathons : ['biodegradable-packaging'],
        hours: String(r.hours_per_month || '5-8'),
        mode: String(r.mentoring_mode || 'both'),
        langs: Array.isArray(r.languages) ? r.languages : ['English'],
        cv: String(r.cv_file_path || ''),
        status: (r.status || 'pending') as 'pending' | 'approved' | 'rejected',
        at: String(r.created_at || ''),
        sample: Boolean(r.is_sample),
        ...(r.partner_id ? { partnerId: String(r.partner_id) } : {}),
      };
      if (idx >= 0) state.mentors[idx] = mapped;
      else state.mentors.unshift(mapped);
    }
  }

  const showPii = can('pii', u);

  const scopedApps = state.apps
    .filter((a) => inScope(a, u))
    .map((a) => ({
      ...a,
      members: showPii
        ? a.members
        : a.members.map((m) => ({
            ...m,
            email: u.role === 'mentor' ? m.email : '',
            mobile: u.role === 'mentor' ? m.mobile : '',
            idf: m.idf ? 'on_file' : '',
            addr: '',
          })),
    }));

  const scopedScores: typeof state.scores = {};
  for (const app of scopedApps) {
    const appScores = state.scores[app.ref] || {};
    const mine = appScores[u.id];
    const mineDone = mine && (mine.state === 'submitted' || mine.coi === false);
    if (can('viewAll', u) || mineDone) {
      scopedScores[app.ref] = appScores;
    } else if (mine) {
      scopedScores[app.ref] = { [u.id]: mine };
    }
  }

  res.json({
    v: state.v,
    apps: scopedApps,
    scores: scopedScores,
    mentors: can('mentors', u) || u.role === 'mentor' ? state.mentors : [],
    sessions: state.sessions,
    evals: state.evals,
    results: state.results,
    users: state.users.map((x) => ({
      id: x.id,
      name: x.name,
      email: x.email,
      role: x.role,
      partnerCategory: x.partnerCategory,
      hacks: x.hacks,
      active: x.active,
      mentorId: x.mentorId,
      last: x.last,
    })),
    audit: can('audit', u) ? state.audit : [],
  });
});

// Signed download URL for uploaded PDFs and media in Supabase Storage
adminRouter.get('/files/signed-url', async (req, res) => {
  const path = String(req.query.path || '').trim();
  if (!path || path.length > 300 || path.includes('..') || path.startsWith('/')) {
    res.status(400).json({ error: 'Valid storage path is required' });
    return;
  }
  if (path.includes('/ids/') && !can('pii', req.user!)) {
    res.status(403).json({ error: 'Missing permission to access identity documents' });
    return;
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    res.status(503).json({ error: 'Supabase Storage is not configured' });
    return;
  }
  const { data, error } = await sb.storage.from('submissions').createSignedUrl(path, 300);
  if (error || !data?.signedUrl) {
    res.status(500).json({ error: error?.message || 'Failed to generate download link' });
    return;
  }
  res.json({ signedUrl: data.signedUrl });
});

// Eligibility screening
adminRouter.post('/apps/:ref/screen', requirePermission('screen'), async (req, res) => {
  const state = dataStore.getState();
  let app = state.apps.find((a) => a.ref === req.params.ref);
  if (!app) {
    await dataStore.syncApplicationsFromSupabase();
    app = state.apps.find((a) => a.ref === req.params.ref);
  }
  if (!app) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  const { status, reason, note } = req.body as { status: 'eligible' | 'ineligible'; reason?: string; note?: string };
  if (!['eligible', 'ineligible'].includes(status)) {
    res.status(400).json({ error: 'Invalid screening status' });
    return;
  }
  app.status = status;
  app.screen = {
    by: req.user!.id,
    at: new Date().toISOString(),
    ...(status === 'ineligible' ? { reason: reason || 'Other', note: note || '' } : {}),
  };
  await dataStore.updateApplicationStatusInSupabase(app.ref, status, app.screen.reason, app.screen.note);
  dataStore.logAudit(
    req.user!.id,
    status === 'eligible' ? 'Marked eligible' : 'Marked ineligible',
    status === 'eligible' ? `${app.ref} · ${app.team}` : `${app.ref} · ${app.screen.reason}`
  );

  const lead = app.members.find((m) => m.lead) || app.members[0];
  let emailSent = false;
  if (lead?.email) {
    const mailRes = await sendTeamStatusEmail({
      to: lead.email,
      teamName: app.team,
      leadName: lead.name || app.team,
      ref: app.ref,
      ideaTitle: app.title,
      statusLabel: status === 'eligible' ? 'Eligible · in scoring' : 'Not eligible',
      reason: status === 'ineligible' ? app.screen.reason : undefined,
    });
    emailSent = mailRes.sent;
  }

  res.json({ app, emailSent });
});

// Bulk eligibility screening
adminRouter.post('/apps/bulk-screen', requirePermission('screen'), async (req, res) => {
  const state = dataStore.getState();
  const { refs, status, reason, note } = req.body as {
    refs: string[];
    status: 'eligible' | 'ineligible';
    reason?: string;
    note?: string;
  };
  if (!Array.isArray(refs) || !refs.length || !['eligible', 'ineligible'].includes(status)) {
    res.status(400).json({ error: 'Provide refs array and valid screening status' });
    return;
  }

  const updated: string[] = [];
  for (const ref of refs) {
    const app = state.apps.find((a) => a.ref === ref);
    if (!app) continue;
    app.status = status;
    app.screen = {
      by: req.user!.id,
      at: new Date().toISOString(),
      ...(status === 'ineligible' ? { reason: reason || 'Other', note: note || '' } : {}),
    };
    updated.push(ref);
    await dataStore.updateApplicationStatusInSupabase(app.ref, status, app.screen.reason, app.screen.note);

    const lead = app.members.find((m) => m.lead) || app.members[0];
    if (lead?.email) {
      await sendTeamStatusEmail({
        to: lead.email,
        teamName: app.team,
        leadName: lead.name || app.team,
        ref: app.ref,
        ideaTitle: app.title,
        statusLabel: status === 'eligible' ? 'Eligible · in scoring' : 'Not eligible',
        reason: status === 'ineligible' ? app.screen.reason : undefined,
      });
    }
  }

  dataStore.logAudit(
    req.user!.id,
    status === 'eligible' ? 'Bulk marked eligible' : 'Bulk marked not eligible',
    `${updated.length} applications (${updated.join(', ')})`
  );
  res.json({ updatedCount: updated.length, refs: updated });
});

// Jury scoring (draft, submit, recuse)
adminRouter.post('/apps/:ref/score', requirePermission('score'), (req, res) => {
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === req.params.ref);
  if (!app || !inScope(app, req.user)) {
    res.status(404).json({ error: 'Application not found or out of scope' });
    return;
  }
  if (!EVAL_ST.includes(app.status as (typeof EVAL_ST)[number])) {
    res.status(400).json({ error: 'Application is not eligible for scoring' });
    return;
  }

  const { action, c = {}, comment = '', rec = '', coi = true } = req.body;
  state.scores[app.ref] = state.scores[app.ref] || {};

  if (action === 'recuse') {
    state.scores[app.ref][req.user!.id] = {
      c: {},
      comment: '',
      rec: '',
      coi: false,
      state: 'recused',
      at: new Date().toISOString(),
      note: 'Declared by the jury member.',
    };
    dataStore.logAudit(req.user!.id, 'Declared conflict of interest', app.ref);
    res.json({ score: state.scores[app.ref][req.user!.id] });
    return;
  }

  const entryState = action === 'submit' ? 'submitted' : 'draft';
  state.scores[app.ref][req.user!.id] = {
    c,
    comment: String(comment).trim(),
    rec: String(rec),
    coi: Boolean(coi),
    state: entryState,
    at: new Date().toISOString(),
  };

  const total = critTotal(app.hack, c);
  dataStore.logAudit(
    req.user!.id,
    entryState === 'submitted' ? 'Submitted score' : 'Saved draft score',
    entryState === 'submitted' ? `${app.ref} · ${total.toFixed(1)}/100` : app.ref
  );
  res.json({ score: state.scores[app.ref][req.user!.id], weightedTotal: total });
});

// Reopen a jury evaluation (Admin/Superadmin)
adminRouter.post('/apps/:ref/reopen/:uid', requirePermission('viewAll'), (req, res) => {
  const ref = param(req.params.ref);
  const uid = param(req.params.uid);
  const state = dataStore.getState();
  const scores = state.scores[ref];
  const entry = scores?.[uid];
  if (!entry) {
    res.status(404).json({ error: 'Score entry not found' });
    return;
  }
  if (entry.coi === false) {
    delete scores[uid];
  } else {
    entry.state = 'draft';
  }
  const targetUser = state.users.find((x) => x.id === uid);
  dataStore.logAudit(req.user!.id, 'Reopened evaluation', `${ref} · ${targetUser?.name || uid}`);
  res.json({ ok: true });
});

// Mentor assignment to application
adminRouter.post('/apps/:ref/mentors', requirePermission('assignMentor'), (req, res) => {
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === req.params.ref);
  const mentor = state.mentors.find((m) => m.id === req.body.mentorId);
  if (!app || !mentor) {
    res.status(404).json({ error: 'Application or mentor not found' });
    return;
  }
  if (!app.mentors.some((m) => m.id === mentor.id)) {
    app.mentors.push({ id: mentor.id, by: req.user!.id, at: new Date().toISOString() });
    dataStore.logAudit(req.user!.id, 'Assigned mentor', `${app.ref} · ${mentor.name}`);
  }
  res.json({ mentors: app.mentors });
});

adminRouter.delete('/apps/:ref/mentors/:mid', requirePermission('assignMentor'), (req, res) => {
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === req.params.ref);
  if (!app) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  const mentor = state.mentors.find((m) => m.id === req.params.mid);
  app.mentors = app.mentors.filter((m) => m.id !== req.params.mid);
  dataStore.logAudit(req.user!.id, 'Removed mentor', `${app.ref} · ${mentor?.name || req.params.mid}`);
  res.json({ mentors: app.mentors });
});

// Log mentoring session (Mentor)
adminRouter.post('/apps/:ref/sessions', (req, res) => {
  const u = req.user!;
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === req.params.ref);
  if (!app || !inScope(app, u)) {
    res.status(404).json({ error: 'Team not found or not assigned to you' });
    return;
  }
  const { date, mins, mode, notes, next = '' } = req.body;
  const session = {
    mid: u.mentorId || u.id,
    by: u.id,
    date,
    mins: Number(mins),
    mode,
    notes: String(notes).trim(),
    next: String(next).trim(),
    at: new Date().toISOString(),
  };
  state.sessions[app.ref] = state.sessions[app.ref] || [];
  state.sessions[app.ref].unshift(session);
  state.sessions[app.ref].sort((x, y) => y.date.localeCompare(x.date));
  dataStore.logAudit(u.id, 'Logged mentoring session', `${app.ref} · ${mins} min`);
  res.status(201).json({ sessions: state.sessions[app.ref] });
});

// Mentor approval / rejection / withdrawal
adminRouter.post('/mentors/:id/decision', requirePermission('approveMentor'), async (req, res) => {
  const state = dataStore.getState();
  const m = state.mentors.find((x) => x.id === req.params.id);
  if (!m) {
    res.status(404).json({ error: 'Mentor not found' });
    return;
  }
  const { action, reason, note } = req.body as { action: 'approve' | 'reject' | 'withdraw'; reason?: string; note?: string };
  if (action === 'approve') {
    m.status = 'approved';
    m.decided = { by: req.user!.id, at: new Date().toISOString() };
    let acct = state.users.find((x) => x.mentorId === m.id);
    if (!acct) {
      acct = {
        id: 'u' + Date.now().toString(36),
        name: `${m.sal ? m.sal + ' ' : ''}${m.name}`,
        email: m.email,
        role: 'mentor',
        hacks: [...m.hacks],
        active: true,
        mentorId: m.id,
      };
      state.users.push(acct);
    } else {
      acct.active = true;
      acct.hacks = [...m.hacks];
    }
    dataStore.logAudit(req.user!.id, 'Approved mentor', `${m.ref} · ${m.name}`);
  } else if (action === 'reject') {
    m.status = 'rejected';
    m.decided = { by: req.user!.id, at: new Date().toISOString(), reason, note };
    dataStore.logAudit(req.user!.id, 'Rejected mentor', `${m.ref} · ${reason || ''}`);
  } else if (action === 'withdraw') {
    m.status = 'pending';
    delete m.decided;
    const acct = state.users.find((x) => x.mentorId === m.id);
    if (acct) acct.active = false;
    dataStore.logAudit(req.user!.id, 'Withdrew mentor approval', `${m.ref} · ${m.name}`);
  }
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from('mentors').update({ status: m.status }).eq('id', m.id);
  }
  res.json({ mentor: m });
});

// Evaluation scheduling & notifications
adminRouter.put('/schedule/:hk', requirePermission('schedule'), (req, res) => {
  const hk = param(req.params.hk);
  const state = dataStore.getState();
  state.evals[hk] = req.body;
  dataStore.logAudit(req.user!.id, 'Updated evaluation schedule', hackShort(hk));
  res.json({ eval: state.evals[hk] });
});

adminRouter.post('/schedule/:hk/notify', requirePermission('schedule'), async (req, res) => {
  const hk = param(req.params.hk);
  const { channels, teamCount, kind } = req.body;
  await enqueueNotification({
    type: 'eval_slots',
    recipient: hk,
    channels: channels || ['email'],
    payload: req.body,
  });
  dataStore.logAudit(
    req.user!.id,
    kind === 'changed' ? 'Sent evaluation schedule update' : 'Sent evaluation schedule',
    `${hackShort(hk)} · ${teamCount || 0} teams`
  );
  res.json({ queued: true });
});

adminRouter.put('/schedule/:hk/availability', requirePermission('availability'), (req, res) => {
  const hk = param(req.params.hk);
  const state = dataStore.getState();
  const E = state.evals[hk];
  if (!E) {
    res.status(404).json({ error: 'Evaluation round not open' });
    return;
  }
  const was = !!E.avail[req.user!.id];
  E.avail[req.user!.id] = {
    s: req.body.s || {},
    note: String(req.body.note || '').trim(),
    at: new Date().toISOString(),
  };
  dataStore.logAudit(req.user!.id, was ? 'Updated availability' : 'Shared availability', hackShort(hk));
  res.json({ avail: E.avail[req.user!.id] });
});

// Shortlist & Results generation, publishing, and Superadmin withdrawal
adminRouter.post('/results/:hk/generate', requirePermission('shortlist'), (req, res) => {
  const state = dataStore.getState();
  const hk = param(req.params.hk);
  const { cfg, selectedRefs, recog } = req.body;
  const rank = state.apps
    .filter((a) => a.hack === hk && EVAL_ST.includes(a.status as (typeof EVAL_ST)[number]))
    .map((a) => ({ a, s: computeAppScore(a.hack, state.scores[a.ref]) }))
    .sort((x, y) => (y.s.avg ?? -1) - (x.s.avg ?? -1) || y.s.n - x.s.n || x.a.submitted.localeCompare(y.a.submitted));

  const selSet = new Set<string>(selectedRefs || []);
  const minEval = Number(cfg?.minEval ?? ADM_REQ_EVAL);
  const sel = rank.filter((x) => selSet.has(x.a.ref));
  const row = (x: (typeof rank)[number], i: number) => ({
    rank: i + 1,
    ref: x.a.ref,
    team: x.a.team,
    org: x.a.members[0]?.org || '',
    title: x.a.title,
    score: x.s.avg || 0,
    recog: cfg.type === 'final' ? recog?.[x.a.ref] || '' : 'Shortlisted for the next round',
  });
  const wait = rank
    .filter((x) => !selSet.has(x.a.ref) && x.s.n >= minEval)
    .slice(0, Number(cfg?.wait ?? 0))
    .map(row);

  state.results[hk] = {
    status: 'draft',
    cfg,
    rows: sel.map(row),
    wait,
    at: new Date().toISOString(),
    by: req.user!.id,
  };
  dataStore.logAudit(req.user!.id, 'Generated draft result', `${hackShort(hk)} · ${sel.length} selected, ${wait.length} waitlisted`);
  res.json({ result: state.results[hk] });
});

adminRouter.post('/results/:hk/publish', requirePermission('publish'), async (req, res) => {
  const state = dataStore.getState();
  const hk = param(req.params.hk);
  const R = state.results[hk];
  if (!R) {
    res.status(404).json({ error: 'Generate a draft result first' });
    return;
  }
  R.status = 'published';
  R.pubAt = new Date().toISOString();
  R.pubBy = req.user!.id;

  const sel = new Set<string>(R.rows.map((r) => r.ref));
  const wait = new Set<string>(R.wait.map((r) => r.ref));
  const affected = state.apps.filter((a) => a.hack === hk && EVAL_ST.includes(a.status as (typeof EVAL_ST)[number]));

  for (const a of affected) {
    const nextStatus = (sel.has(a.ref) ? 'shortlisted' : wait.has(a.ref) ? 'waitlisted' : 'notselected') as AppStatus;
    a.status = nextStatus;
    await dataStore.updateApplicationStatusInSupabase(a.ref, nextStatus);
    const lead = a.members.find((m) => m.lead) || a.members[0];
    if (lead?.email) {
      const statusLabel =
        nextStatus === 'shortlisted'
          ? 'Shortlisted for Round 2'
          : nextStatus === 'waitlisted'
            ? 'Reserve list'
            : 'Not shortlisted';
      await sendTeamStatusEmail({
        to: lead.email,
        teamName: a.team,
        leadName: lead.name || a.team,
        ref: a.ref,
        ideaTitle: a.title,
        statusLabel,
      });
    }
  }

  dataStore.logAudit(req.user!.id, 'Published result on website', `${hackShort(hk)} · ${R.rows.length} teams`);
  res.json({ result: R });
});

adminRouter.post('/results/:hk/withdraw', requirePermission('unpublish'), (req, res) => {
  const state = dataStore.getState();
  const hk = param(req.params.hk);
  const R = state.results[hk];
  if (!R) {
    res.status(404).json({ error: 'Result not found' });
    return;
  }
  R.status = 'draft';
  delete R.pubAt;
  delete R.pubBy;
  state.apps
    .filter((a) => a.hack === hk && ['shortlisted', 'waitlisted', 'notselected'].includes(a.status))
    .forEach((a) => {
      a.status = 'eligible';
    });

  dataStore.logAudit(req.user!.id, 'Withdrew published result', hackShort(hk));
  res.json({ result: R });
});

// Superadmin Team & Access management + Reset
adminRouter.post('/team', requirePermission('team'), (req, res) => {
  const state = dataStore.getState();
  const { name, email, role, hacks } = req.body as Partial<AdminUser>;
  if (!name || !email || !role) {
    res.status(400).json({ error: 'Name, email and role are required' });
    return;
  }
  if (state.users.some((x) => x.email.toLowerCase() === email.toLowerCase())) {
    res.status(409).json({ error: 'Someone with this email is already on the team.' });
    return;
  }
  const user: AdminUser = {
    id: 'u' + Date.now().toString(36),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    role,
    hacks: role === 'admin' ? ['*'] : hacks || [],
    active: true,
  };
  state.users.push(user);
  dataStore.logAudit(req.user!.id, 'Added team member', `${user.email} · ${ROLES[user.role]}`);
  res.status(201).json({ user });
});

adminRouter.patch('/team/:id/toggle', requirePermission('team'), (req, res) => {
  const state = dataStore.getState();
  const target = state.users.find((x) => x.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  target.active = !target.active;
  dataStore.logAudit(req.user!.id, target.active ? 'Activated user' : 'Deactivated user', target.email);
  res.json({ user: target });
});

adminRouter.post('/reset', requirePermission('reset'), (req, res) => {
  dataStore.resetDemo();
  dataStore.logAudit(req.user!.id, 'Reset demo data', 'All scores, decisions and results cleared');
  res.json({ ok: true });
});

// Partner: Associate existing mentor by email & remove association
adminRouter.post('/mentors/associate', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: 'Mentor email is required' });
    return;
  }

  const state = dataStore.getState();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('mentors')
      .update({ partner_id: req.user!.id })
      .eq('email', email)
      .select('id, email')
      .maybeSingle();
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (!data && !state.mentors.some((m) => m.email.toLowerCase() === email)) {
      res.status(404).json({ error: 'No mentor found with this email.' });
      return;
    }
  }

  const local = state.mentors.find((m) => m.email.toLowerCase() === email);
  if (local) local.partnerId = req.user!.id;
  dataStore.logAudit(req.user!.id, 'Partner associated mentor', email);
  res.json({ ok: true });
});

adminRouter.delete('/mentors/:id/associate', async (req, res) => {
  const id = param(req.params.id);
  const state = dataStore.getState();
  const local = state.mentors.find((m) => m.id === id);
  if (local) delete local.partnerId;

  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from('mentors').update({ partner_id: null }).eq('id', id);
  }
  dataStore.logAudit(req.user!.id, 'Partner removed mentor', id);
  res.json({ ok: true });
});