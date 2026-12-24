import { Router } from 'express';
import { requirePermission } from '../middleware/auth.js';
import { dataStore } from '../services/dataStore.js';
import {
  buildJuryRecordFromPayload,
  linkJuryAccount,
  persistJuryDecisionInSupabase,
  sanitizeVerifiedJuryPatch,
  syncJuryFromSupabase,
  updateVerifiedJuryInSupabase,
  upsertJuryInSupabase,
} from '../services/juryStore.js';

export const juryRouter = Router();

const param = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] || '' : v || '');

juryRouter.post('/jury/:id/decision', requirePermission('approveJury'), async (req, res) => {
  const id = param(req.params.id);
  const state = dataStore.getState();
  state.juryMembers = state.juryMembers || [];
  let j = state.juryMembers.find((x) => x.id === id);
  if (!j) {
    await syncJuryFromSupabase(state);
    j = state.juryMembers.find((x) => x.id === id);
  }
  if (!j) {
    res.status(404).json({ error: 'Jury member not found' });
    return;
  }
  const { action, reason, note } = req.body as {
    action: 'approve' | 'reject' | 'withdraw';
    reason?: string;
    note?: string;
  };
  if (action === 'approve') {
    j.status = 'approved';
    j.decided = { by: req.user!.id, at: new Date().toISOString() };
    linkJuryAccount(state.users, j);
    dataStore.logAudit(req.user!.id, 'Approved jury member', `${j.ref} · ${j.name}`);
  } else if (action === 'reject') {
    j.status = 'rejected';
    j.decided = { by: req.user!.id, at: new Date().toISOString(), reason, note };
    dataStore.logAudit(req.user!.id, 'Rejected jury member', `${j.ref} · ${reason || ''}`);
  } else if (action === 'withdraw') {
    j.status = 'pending';
    delete j.decided;
    dataStore.logAudit(req.user!.id, 'Withdrew jury approval', `${j.ref} · ${j.name}`);
  }
  await persistJuryDecisionInSupabase(j);
  res.json({ jury: j });
});

juryRouter.post('/jury-profile', async (req, res) => {
  const u = req.user!;
  if (u.role !== 'jury') {
    res.status(403).json({ error: 'Only jury members can submit jury profile applications' });
    return;
  }
  const state = dataStore.getState();
  await syncJuryFromSupabase(state);
  const existing = (state.juryMembers || []).find(
    (j) => (u.juryId && j.id === u.juryId) || j.email.toLowerCase() === u.email.toLowerCase()
  );
  if (existing && existing.status === 'approved') {
    res.status(409).json({ error: 'Verified jury members can only update allowed profile fields.' });
    return;
  }
  if (existing && existing.status === 'pending') {
    res.status(409).json({ error: 'Your jury application is already submitted and pending review.' });
    return;
  }

  const candidate = buildJuryRecordFromPayload((req.body || {}) as Record<string, unknown>, {
    id: existing?.id,
    ref: existing?.ref,
    email: u.email,
    name: u.name,
    at: existing?.at,
  });

  try {
    const saved = await upsertJuryInSupabase(candidate);
    state.juryMembers = state.juryMembers || [];
    const idx = state.juryMembers.findIndex(
      (j) => j.id === saved.id || j.email.toLowerCase() === saved.email.toLowerCase()
    );
    if (idx >= 0) state.juryMembers[idx] = saved;
    else state.juryMembers.unshift(saved);
    u.juryId = saved.id;
    const stateUser = state.users.find((x) => x.id === u.id);
    if (stateUser) stateUser.juryId = saved.id;
    dataStore.logAudit(u.id, 'Submitted jury application', `${saved.ref} · ${saved.name}`);
    res.status(201).json({ jury: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save jury application' });
  }
});

juryRouter.patch('/jury-profile', async (req, res) => {
  const u = req.user!;
  if (u.role !== 'jury') {
    res.status(403).json({ error: 'Only jury members can update jury profile fields' });
    return;
  }
  const state = dataStore.getState();
  await syncJuryFromSupabase(state);
  const existing = (state.juryMembers || []).find(
    (j) => (u.juryId && j.id === u.juryId) || j.email.toLowerCase() === u.email.toLowerCase()
  );
  if (!existing) {
    res.status(404).json({ error: 'Jury application not found' });
    return;
  }
  if (existing.status !== 'approved') {
    res.status(403).json({ error: 'Only verified jury members can update allowed profile fields' });
    return;
  }

  const patch = sanitizeVerifiedJuryPatch((req.body || {}) as Record<string, unknown>);
  if (!patch.mobile || !/^\d{10}$/.test(patch.mobile)) {
    res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
    return;
  }
  if (!patch.state || !patch.city) {
    res.status(400).json({ error: 'State and city are required' });
    return;
  }
  if (!patch.areas?.length || !patch.langs?.length) {
    res.status(400).json({ error: 'Expertise areas and languages cannot be empty' });
    return;
  }

  try {
    const updated = await updateVerifiedJuryInSupabase(existing, patch);
    state.juryMembers = state.juryMembers || [];
    const idx = state.juryMembers.findIndex(
      (j) => j.id === updated.id || j.email.toLowerCase() === updated.email.toLowerCase()
    );
    if (idx >= 0) state.juryMembers[idx] = updated;
    dataStore.logAudit(u.id, 'Updated jury personal details', `${updated.ref} · ${updated.name}`);
    res.json({ jury: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update jury details' });
  }
});
