import { Router } from 'express';
import {
  ADM_REQ_EVAL,
  addTeamMemberToApplication,
  applyInviteResponse,
  buildHierarchicalCategoryScores,
  can,
  computeAppScore,
  critTotal,
  EVAL_ST,
  hackShort,
  inScope,
  isEvaluationReadyForShortlist,
  isRegistrationComplete,
  isTeamLeadUser,
  removeTeamMemberFromApplication,
  resolveHackathonRubric,
  ROLES,
  sanitizeCategoryJustifications,
  validateMetricScoresInput,
  type AdminUser,
  type AppStatus,
  type PartnerSignupCategory,
  type InviteDecision,
} from '@hiive/shared';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { dataStore } from '../services/dataStore.js';
import {
  persistTeamInviteDecision,
  syncApplicationMembersInSupabase,
} from '../services/inviteStore.js';
import {
  buildMentorRecordFromPayload,
  linkMentorAccount,
  persistMentorDecisionInSupabase,
  sanitizeVerifiedMentorPatch,
  syncMentorsFromSupabase,
  updateVerifiedMentorInSupabase,
  upsertMentorInSupabase,
} from '../services/mentorStore.js';
import {
  persistMentorAssignmentInSupabase,
  persistMentoringSessionInSupabase,
  removeMentorAssignmentInSupabase,
  syncSessionsFromSupabase,
  validateMentorAssignment,
} from '../services/mentorAssignmentStore.js';
import {
  filterRecordsForApps,
  resolveVisibleMentorsForUser,
  syncMeetingsAndChatsFromSupabase,
} from '../services/mentorMeetingStore.js';
import { mentorMeetingsRouter } from './mentorMeetings.js';
import { juryRouter } from './jury.js';
import { scoringMetricsRouter } from './scoringMetrics.js';
import { partnerMembersRouter } from './partnerMembers.js';
import { associateMentorWithPartnerAutoApprove } from '../services/partnerMemberStore.js';
import { resolveVisibleJuryForUser, syncJuryFromSupabase } from '../services/juryStore.js';
import {
  persistJuryScoreInSupabase,
  syncScoresFromSupabase,
  syncScoringMetricsFromSupabase,
} from '../services/scoringMetricsStore.js';
import { partnerProfileRouter } from './partnerProfile.js';
import {
  getUploadLogs,
  recordUploadLog,
  resolveBucketAndPath,
} from '../services/uploadService.js';
import { enqueueNotification } from '../services/queueService.js';
import { sendEmail, sendTeamStatusEmail } from '../services/emailService.js';
import { getSupabaseAdmin } from '../config/supabase.js';

export const adminRouter = Router();
adminRouter.use(requireAuth);
adminRouter.use(mentorMeetingsRouter);
adminRouter.use(juryRouter);
adminRouter.use(scoringMetricsRouter);
adminRouter.use(partnerMembersRouter);
adminRouter.use(partnerProfileRouter);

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

  }

  await syncMentorsFromSupabase(state);
  await syncJuryFromSupabase(state);
  await syncScoringMetricsFromSupabase(state);
  await syncScoresFromSupabase(state);
  await syncSessionsFromSupabase(state);
  await syncMeetingsAndChatsFromSupabase(state);
  if (sb) {
    const { data: links } = await sb.from('mentors').select('id, partner_id').not('partner_id', 'is', null);
    for (const l of links || []) {
      const m = state.mentors.find((x) => x.id === String(l.id));
      if (m) m.partnerId = String(l.partner_id);
    }
  }
  const showPii = can('pii', u);

  const scopedApps = state.apps
    .filter((a) =>
      u.role === 'participant'
        ? (a.members || []).some((m) => m.email.trim().toLowerCase() === u.email.trim().toLowerCase())
        : inScope(a, u)
    )
    .map((a) => ({
      ...a,
      members: showPii
        ? a.members
        : a.members.map((m) => ({
            ...m,
            email: u.role === 'mentor' || u.role === 'participant' ? m.email : '',
            mobile: u.role === 'mentor' || u.role === 'participant' ? m.mobile : '',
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
    mentors: resolveVisibleMentorsForUser(u, scopedApps, state.mentors),
    juryMembers: resolveVisibleJuryForUser(u, state.juryMembers || []),
    scoringRubrics: state.scoringRubrics || {},
    sessions: filterRecordsForApps(state.sessions, scopedApps),
    meetings: filterRecordsForApps(state.meetings || {}, scopedApps),
    mentorChats: filterRecordsForApps(state.mentorChats || {}, scopedApps),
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
      juryId: x.juryId,
      last: x.last,
    })),
    audit: can('audit', u) ? state.audit : [],
  });
});

// Signed download URL for uploaded PDFs and media in Supabase Storage
adminRouter.get('/files/signed-url', async (req, res) => {
  const rawPath = String(req.query.path || '');
  const rawBucket = typeof req.query.bucket === 'string' ? req.query.bucket : undefined;
  const resolved = resolveBucketAndPath(rawPath, rawBucket);
  if (!resolved.ok) {
    res.status(400).json({ error: resolved.error });
    return;
  }

  const { bucket, path } = resolved;
  const state = dataStore.getState();
  const isOwnMentorIdDoc =
    req.user!.role === 'mentor' &&
    bucket === 'mentor' &&
    state.mentors.some(
      (m) =>
        ((req.user!.mentorId && m.id === req.user!.mentorId) ||
          m.email.toLowerCase() === req.user!.email.toLowerCase()) &&
        m.idf === path
    );

  const isOwnJuryIdDoc =
    req.user!.role === 'jury' &&
    bucket === 'jury' &&
    (state.juryMembers || []).some(
      (j) =>
        ((req.user!.juryId && j.id === req.user!.juryId) ||
          j.email.toLowerCase() === req.user!.email.toLowerCase()) &&
        j.idf === path
    );

  if (path.includes('/ids/') && !can('pii', req.user!) && !isOwnMentorIdDoc && !isOwnJuryIdDoc) {
    res.status(403).json({ error: 'Missing permission to access identity documents' });
    return;
  }

  const sb = getSupabaseAdmin();
  if (!sb) {
    res.status(503).json({ error: 'Supabase Storage is not configured' });
    return;
  }
  const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data?.signedUrl) {
    res.status(500).json({ error: error?.message || 'Failed to generate download link' });
    return;
  }

  await recordUploadLog({
    actorId: req.user!.id,
    actorEmail: req.user!.email,
    bucket,
    storagePath: path,
    status: 'viewed',
  });

  res.json({ signedUrl: data.signedUrl, bucket });
});

adminRouter.get('/upload-logs', requirePermission('audit'), async (_req, res) => {
  const logs = await getUploadLogs();
  res.json({ uploadLogs: logs });
});

adminRouter.post('/apps/:ref/invite-response', async (req, res) => {
  const { decision } = req.body as { decision?: InviteDecision };
  if (decision !== 'accepted' && decision !== 'declined') {
    res.status(400).json({ error: 'Decision must be accepted or declined' });
    return;
  }

  const state = dataStore.getState();
  let appIdx = state.apps.findIndex((a) => a.ref === req.params.ref);
  if (appIdx === -1) {
    await dataStore.syncApplicationsFromSupabase();
    appIdx = state.apps.findIndex((a) => a.ref === req.params.ref);
  }
  if (appIdx === -1) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  const respondedAt = new Date().toISOString();
  const result = applyInviteResponse(state.apps[appIdx], req.user!.email, decision, respondedAt);
  if (!result.changed) {
    res.status(403).json({ error: 'No pending or matching team member invitation for your email' });
    return;
  }

  state.apps[appIdx] = result.updatedApp;
  await persistTeamInviteDecision(result.updatedApp, result.memberIndex, decision, respondedAt);
  dataStore.logAudit(
    req.user!.id,
    decision === 'accepted' ? 'Accepted team invite' : 'Declined team invite',
    `${result.updatedApp.ref} · ${result.updatedApp.team} (${req.user!.email})`
  );

  const lead = result.updatedApp.members.find((m) => m.lead) || result.updatedApp.members[0];
  if (lead?.email) {
    await enqueueNotification({
      type: 'team_invite_response',
      recipient: lead.email,
      channels: ['email'],
      payload: {
        ref: result.updatedApp.ref,
        team: result.updatedApp.team,
        memberEmail: req.user!.email,
        decision,
        inviteCompletion: result.updatedApp.inviteCompletion,
      },
    });
  }

  res.json({ app: result.updatedApp, inviteCompletion: result.updatedApp.inviteCompletion });
});

adminRouter.post('/apps/:ref/members', async (req, res) => {
  const state = dataStore.getState();
  let appIdx = state.apps.findIndex((a) => a.ref === req.params.ref);
  if (appIdx === -1) {
    await dataStore.syncApplicationsFromSupabase();
    appIdx = state.apps.findIndex((a) => a.ref === req.params.ref);
  }
  if (appIdx === -1) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  const currentApp = state.apps[appIdx];
  if (!isTeamLeadUser(currentApp, req.user!.email)) {
    res.status(403).json({ error: 'Only the Team Lead can add team members.' });
    return;
  }

  const addRes = addTeamMemberToApplication(currentApp, req.body || {});
  if (!addRes.ok) {
    res.status(400).json({ error: addRes.error });
    return;
  }

  state.apps[appIdx] = addRes.updatedApp;
  await syncApplicationMembersInSupabase(addRes.updatedApp);
  dataStore.logAudit(
    req.user!.id,
    'Added team member',
    `${addRes.updatedApp.ref} · ${addRes.addedMember.email}`
  );

  const lead = addRes.updatedApp.members.find((m) => m.lead) || addRes.updatedApp.members[0];
  if (addRes.addedMember.email) {
    await enqueueNotification({
      type: 'team_invite',
      recipient: addRes.addedMember.email,
      channels: ['email'],
      payload: {
        ref: addRes.updatedApp.ref,
        team: addRes.updatedApp.team,
        hack: addRes.updatedApp.hack,
        invitedBy: lead?.name || addRes.updatedApp.team,
      },
    });
    await sendEmail({
      to: addRes.addedMember.email,
      subject: `[HiiVE] Team Invitation from ${addRes.updatedApp.team} — ${addRes.updatedApp.ref}`,
      text: `Dear ${addRes.addedMember.name || 'Participant'},\n\n${lead?.name || 'Your team lead'} has added you to team "${addRes.updatedApp.team}" for ${hackShort(addRes.updatedApp.hack)} (Ref: ${addRes.updatedApp.ref}).\n\nPlease log in or sign up with this email on the Participant Portal and verify from the Dashboard so the team registration can be marked Final Submission.\n\nRegards,\nHiiVE Team`,
    });
  }

  res.json({ app: addRes.updatedApp, inviteCompletion: addRes.updatedApp.inviteCompletion });
});

adminRouter.delete('/apps/:ref/members/:memberIndex', async (req, res) => {
  const state = dataStore.getState();
  let appIdx = state.apps.findIndex((a) => a.ref === req.params.ref);
  if (appIdx === -1) {
    await dataStore.syncApplicationsFromSupabase();
    appIdx = state.apps.findIndex((a) => a.ref === req.params.ref);
  }
  if (appIdx === -1) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  const currentApp = state.apps[appIdx];
  if (!isTeamLeadUser(currentApp, req.user!.email)) {
    res.status(403).json({ error: 'Only the Team Lead can remove team members.' });
    return;
  }

  const memberIndex = Number(req.params.memberIndex);
  const removeRes = removeTeamMemberFromApplication(currentApp, memberIndex);
  if (!removeRes.ok) {
    res.status(400).json({ error: removeRes.error });
    return;
  }

  state.apps[appIdx] = removeRes.updatedApp;
  await syncApplicationMembersInSupabase(removeRes.updatedApp);
  dataStore.logAudit(
    req.user!.id,
    'Removed team member',
    `${removeRes.updatedApp.ref} · ${removeRes.removedMember.email}`
  );

  res.json({ app: removeRes.updatedApp, inviteCompletion: removeRes.updatedApp.inviteCompletion });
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
  if (status === 'eligible' && !isRegistrationComplete(app)) {
    res.status(400).json({
      error: 'Application cannot be marked eligible until all team members verify themselves (Final Submission).',
    });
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
  const skippedIncomplete: string[] = [];
  for (const ref of refs) {
    const app = state.apps.find((a) => a.ref === ref);
    if (!app) continue;
    if (status === 'eligible' && !isRegistrationComplete(app)) {
      skippedIncomplete.push(ref);
      continue;
    }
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

  if (updated.length === 0 && skippedIncomplete.length > 0) {
    res.status(400).json({
      error: 'Selected applications cannot be marked eligible until all added team members accept their invite.',
      skippedIncomplete,
    });
    return;
  }

  dataStore.logAudit(
    req.user!.id,
    status === 'eligible' ? 'Bulk marked eligible' : 'Bulk marked not eligible',
    `${updated.length} applications (${updated.join(', ')})`
  );
  res.json({ updatedCount: updated.length, refs: updated, skippedIncomplete });
});

adminRouter.post('/apps/:ref/score', requirePermission('score'), async (req, res) => {
  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  await syncScoringMetricsFromSupabase(state);
  const app = state.apps.find((a) => a.ref === req.params.ref);
  if (!app || !inScope(app, req.user)) {
    res.status(404).json({ error: 'Application not found or out of scope' });
    return;
  }
  if (!EVAL_ST.includes(app.status as (typeof EVAL_ST)[number])) {
    res.status(400).json({ error: 'Application is not eligible for scoring' });
    return;
  }

  const {
    action,
    c = {},
    comment = '',
    rec = '',
    coi = true,
    categoryJustifications = {},
    recReason = '',
    juryNotes = '',
  } = req.body as Record<string, unknown>;
  state.scores[app.ref] = state.scores[app.ref] || {};
  const rubric = resolveHackathonRubric(app.hack, state.scoringRubrics);

  if (action === 'recuse') {
    const recusedEntry = {
      c: {},
      comment: String(comment || '').trim() || 'Conflict of interest declared',
      rec: '',
      coi: false,
      state: 'recused' as const,
      at: new Date().toISOString(),
      evaluatorRole: req.user!.role,
      note: String(comment || '').trim() || 'Declared by the jury member.',
    };
    state.scores[app.ref][req.user!.id] = recusedEntry;
    try {
      await persistJuryScoreInSupabase(
        app.ref,
        req.user!,
        recusedEntry,
        0,
        app.hack,
        rubric.totalMaxScore
      );
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save recusal' });
      return;
    }
    dataStore.logAudit(req.user!.id, 'Declared conflict of interest', app.ref);
    res.json({ score: recusedEntry });
    return;
  }

  const validated = validateMetricScoresInput(rubric, c as Record<string, number>);
  if (!validated.ok) {
    res.status(400).json({ error: validated.error });
    return;
  }

  const cleanJustifications = sanitizeCategoryJustifications(
    rubric,
    categoryJustifications as Record<string, unknown>
  );
  const hierarchicalScores = buildHierarchicalCategoryScores(
    rubric,
    validated.sanitized,
    cleanJustifications
  );

  const entryState = action === 'submit' ? 'submitted' : 'draft';
  const nowIso = new Date().toISOString();
  const entry = {
    c: validated.sanitized,
    comment: String(comment).trim(),
    rec: String(rec),
    coi: Boolean(coi),
    state: entryState as 'submitted' | 'draft',
    at: nowIso,
    evaluatorRole: req.user!.role,
    categoryJustifications: cleanJustifications,
    hierarchicalScores,
    recReason: String(recReason || '').trim(),
    juryNotes: String(juryNotes || '').trim(),
    ...(entryState === 'submitted' ? { submittedAt: nowIso } : {}),
  };
  const total = critTotal(app.hack, entry.c, state.scoringRubrics);

  try {
    await persistJuryScoreInSupabase(
      app.ref,
      req.user!,
      entry,
      total,
      app.hack,
      rubric.totalMaxScore
    );
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save score' });
    return;
  }

  state.scores[app.ref][req.user!.id] = entry;
  dataStore.logAudit(
    req.user!.id,
    entryState === 'submitted' ? 'Submitted score' : 'Saved draft score',
    entryState === 'submitted' ? `${app.ref} · ${total.toFixed(1)}/100` : app.ref
  );
  res.json({ score: entry, weightedTotal: total });
});

adminRouter.post('/apps/:ref/reopen/:uid', requirePermission('viewAll'), async (req, res) => {
  const ref = param(req.params.ref);
  const uid = param(req.params.uid);
  const state = dataStore.getState();
  await syncScoresFromSupabase(state);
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
    const targetUser = state.users.find((x) => x.id === uid);
    const targetApp = state.apps.find((a) => a.ref === ref);
    const targetHack = targetApp?.hack || 'biodegradable-packaging';
    const targetRubric = resolveHackathonRubric(targetHack, state.scoringRubrics);
    if (targetUser) {
      await persistJuryScoreInSupabase(
        ref,
        targetUser,
        entry,
        critTotal(targetHack, entry.c, state.scoringRubrics),
        targetHack,
        targetRubric.totalMaxScore
      );
    }
  }
  const targetUser = state.users.find((x) => x.id === uid);
  dataStore.logAudit(req.user!.id, 'Reopened evaluation', `${ref} · ${targetUser?.name || uid}`);
  res.json({ ok: true });
});

adminRouter.post('/apps/:ref/mentors', requirePermission('assignMentor'), async (req, res) => {
  const ref = param(req.params.ref);
  const mentorId = String(req.body?.mentorId || '').trim();
  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  await syncMentorsFromSupabase(state);
  const app = state.apps.find((a) => a.ref === ref);
  const mentor = state.mentors.find((m) => m.id === mentorId);
  if (!app || !mentor) {
    res.status(404).json({ error: 'Application or mentor not found' });
    return;
  }
  const check = validateMentorAssignment(app, mentor, state.apps);
  if (!check.ok) {
    res.status(400).json({ error: check.error });
    return;
  }
  try {
    await persistMentorAssignmentInSupabase(app.ref, mentor.id, req.user!);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to assign mentor' });
    return;
  }
  app.mentors.push({ id: mentor.id, by: req.user!.name || req.user!.id, at: new Date().toISOString() });
  dataStore.logAudit(req.user!.id, 'Assigned mentor', `${app.ref} · ${mentor.name}`);
  res.json({ mentors: app.mentors, app });
});

adminRouter.delete('/apps/:ref/mentors/:mid', requirePermission('assignMentor'), async (req, res) => {
  const ref = param(req.params.ref);
  const mid = param(req.params.mid);
  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === ref);
  if (!app) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  try {
    await removeMentorAssignmentInSupabase(app.ref, mid);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to remove mentor' });
    return;
  }
  const mentor = state.mentors.find((m) => m.id === mid);
  app.mentors = app.mentors.filter((m) => m.id !== mid);
  dataStore.logAudit(req.user!.id, 'Removed mentor', `${app.ref} · ${mentor?.name || mid}`);
  res.json({ mentors: app.mentors, app });
});

adminRouter.post('/apps/:ref/sessions', async (req, res) => {
  const u = req.user!;
  const ref = param(req.params.ref);
  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  const app = state.apps.find((a) => a.ref === ref);
  if (!app || !inScope(app, u)) {
    res.status(404).json({ error: 'Team not found or not assigned to you' });
    return;
  }
  const { date, mins, mode, notes, next = '' } = req.body;
  const session = {
    mid: u.mentorId || app.mentors?.[0]?.id || u.id,
    by: u.name || u.id,
    date: String(date || new Date().toISOString().slice(0, 10)),
    mins: Number(mins) || 30,
    mode: mode === 'inperson' || mode === 'phone' ? mode : ('online' as const),
    notes: String(notes || '').trim(),
    next: String(next || '').trim(),
    at: new Date().toISOString(),
  };
  try {
    await persistMentoringSessionInSupabase(app.ref, session, u);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save mentoring session' });
    return;
  }
  state.sessions[app.ref] = state.sessions[app.ref] || [];
  state.sessions[app.ref].unshift(session);
  state.sessions[app.ref].sort((x, y) => y.date.localeCompare(x.date));
  dataStore.logAudit(u.id, 'Logged mentoring session', `${app.ref} · ${session.mins} min`);
  res.status(201).json({ sessions: state.sessions[app.ref] });
});

// Mentor approval / rejection / withdrawal
adminRouter.post('/mentors/:id/decision', requirePermission('approveMentor'), async (req, res) => {
  const state = dataStore.getState();
  let m = state.mentors.find((x) => x.id === req.params.id);
  if (!m) {
    await syncMentorsFromSupabase(state);
    m = state.mentors.find((x) => x.id === req.params.id);
  }
  if (!m) {
    res.status(404).json({ error: 'Mentor not found' });
    return;
  }
  const { action, reason, note } = req.body as { action: 'approve' | 'reject' | 'withdraw'; reason?: string; note?: string };
  if (action === 'approve') {
    m.status = 'approved';
    m.decided = { by: req.user!.id, at: new Date().toISOString() };
    linkMentorAccount(state.users, m);
    dataStore.logAudit(req.user!.id, 'Approved mentor', `${m.ref} · ${m.name}`);
  } else if (action === 'reject') {
    m.status = 'rejected';
    m.decided = { by: req.user!.id, at: new Date().toISOString(), reason, note };
    dataStore.logAudit(req.user!.id, 'Rejected mentor', `${m.ref} · ${reason || ''}`);
  } else if (action === 'withdraw') {
    m.status = 'pending';
    delete m.decided;
    const acct = state.users.find((x) => x.mentorId === m.id || x.email.toLowerCase() === m.email.toLowerCase());
    if (acct) acct.active = false;
    dataStore.logAudit(req.user!.id, 'Withdrew mentor approval', `${m.ref} · ${m.name}`);
  }
  await persistMentorDecisionInSupabase(m);
  res.json({ mentor: m });
});

adminRouter.post('/mentor-profile', async (req, res) => {
  const u = req.user!;
  if (u.role !== 'mentor') {
    res.status(403).json({ error: 'Only mentors can submit mentor profile applications' });
    return;
  }
  const state = dataStore.getState();
  await syncMentorsFromSupabase(state);
  const existing = state.mentors.find(
    (m) => (u.mentorId && m.id === u.mentorId) || m.email.toLowerCase() === u.email.toLowerCase()
  );
  if (existing && existing.status === 'approved') {
    res.status(409).json({ error: 'Verified mentors can only update allowed profile fields.' });
    return;
  }
  if (existing && existing.status === 'pending') {
    res.status(409).json({ error: 'Your mentor application is already submitted and pending review.' });
    return;
  }

  const candidate = buildMentorRecordFromPayload((req.body || {}) as Record<string, unknown>, {
    id: existing?.id,
    ref: existing?.ref,
    email: u.email,
    name: u.name,
    at: existing?.at,
  });

  try {
    const saved = await upsertMentorInSupabase(candidate);
    const idx = state.mentors.findIndex(
      (m) => m.id === saved.id || m.email.toLowerCase() === saved.email.toLowerCase()
    );
    if (idx >= 0) state.mentors[idx] = saved;
    else state.mentors.unshift(saved);
    u.mentorId = saved.id;
    const stateUser = state.users.find((x) => x.id === u.id);
    if (stateUser) stateUser.mentorId = saved.id;
    dataStore.logAudit(u.id, 'Submitted mentor application', `${saved.ref} · ${saved.name}`);
    res.status(201).json({ mentor: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save mentor application' });
  }
});

adminRouter.patch('/mentor-profile', async (req, res) => {
  const u = req.user!;
  if (u.role !== 'mentor') {
    res.status(403).json({ error: 'Only mentors can update mentor profile fields' });
    return;
  }
  const state = dataStore.getState();
  await syncMentorsFromSupabase(state);
  const existing = state.mentors.find(
    (m) => (u.mentorId && m.id === u.mentorId) || m.email.toLowerCase() === u.email.toLowerCase()
  );
  if (!existing) {
    res.status(404).json({ error: 'Mentor application not found' });
    return;
  }
  if (existing.status !== 'approved') {
    res.status(403).json({ error: 'Only verified mentors can update allowed profile fields' });
    return;
  }

  const patch = sanitizeVerifiedMentorPatch((req.body || {}) as Record<string, unknown>);
  if (!patch.mobile || !/^\d{10}$/.test(patch.mobile)) {
    res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
    return;
  }

  try {
    const updated = await updateVerifiedMentorInSupabase(existing, patch);
    const idx = state.mentors.findIndex(
      (m) => m.id === updated.id || m.email.toLowerCase() === updated.email.toLowerCase()
    );
    if (idx >= 0) state.mentors[idx] = updated;
    dataStore.logAudit(u.id, 'Updated mentor personal details', `${updated.ref} · ${updated.name}`);
    res.json({ mentor: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update mentor details' });
  }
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
    .map((a) => ({
      a,
      s: computeAppScore(a.hack, state.scores[a.ref], state.scoringRubrics, state.users),
    }))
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
    .filter((x) => !selSet.has(x.a.ref) && isEvaluationReadyForShortlist(x.s, minEval))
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
  if (req.user!.role !== 'partner') {
    res.status(403).json({ error: 'Only partners can add associated mentors' });
    return;
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: 'Mentor email is required' });
    return;
  }

  const state = dataStore.getState();
  const result = await associateMentorWithPartnerAutoApprove(state, req.user!, email);
  if (!result.ok) {
    res.status(404).json({ error: result.error });
    return;
  }
  dataStore.logAudit(req.user!.id, 'Partner associated approved mentor', email);
  res.json({ ok: true, mentor: result.mentor });
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('mentors')
      .update({ partner_id: req.user!.id })
      .eq('email', email)
      .or(`partner_id.is.null,partner_id.eq."${req.user!.id}"`)
      .select('id');
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (!data?.length) {
      res.status(404).json({ error: 'No available mentor found with this email.' });
      return;
    }
  }

  const local = dataStore.getState().mentors.find((m) => m.email.toLowerCase() === email);
  if (local) local.partnerId = req.user!.id;
  dataStore.logAudit(req.user!.id, 'Partner associated mentor', email);
  res.json({ ok: true });
});

adminRouter.delete('/mentors/:id/associate', async (req, res) => {
  if (req.user!.role !== 'partner') {
    res.status(403).json({ error: 'Only partners can remove associated mentors' });
    return;
  }
  const id = param(req.params.id);

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('mentors')
      .update({ partner_id: null })
      .eq('id', id)
      .eq('partner_id', req.user!.id)
      .select('id');
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (!data?.length) {
      res.status(404).json({ error: 'This mentor is not linked to your account.' });
      return;
    }
  }

  const local = dataStore.getState().mentors.find((m) => m.id === id);
  if (local) delete local.partnerId;
  dataStore.logAudit(req.user!.id, 'Partner removed mentor', id);
  res.json({ ok: true });
});

// Admin: permanently delete a mentor
adminRouter.delete('/mentors/:id', requirePermission('approveMentor'), async (req, res) => {
  const id = param(req.params.id);
  await dataStore.syncApplicationsFromSupabase();
  const state = dataStore.getState();
  if (state.apps.some((a) => a.mentors.some((m) => m.id === id))) {
    res.status(409).json({ error: 'This mentor is assigned to a team. Remove the assignment first.' });
    return;
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('mentors').delete().eq('id', id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
  }

  const mentor = state.mentors.find((m) => m.id === id);
  state.mentors = state.mentors.filter((m) => m.id !== id);
  const account = state.users.find((u) => u.role === 'mentor' && u.mentorId === id);
  if (account) account.active = false;
  dataStore.logAudit(req.user!.id, 'Deleted mentor', mentor ? `${mentor.ref} · ${mentor.name}` : id);
  res.json({ ok: true });
});