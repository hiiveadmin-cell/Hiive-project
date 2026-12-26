import { Router } from 'express';
import { dataStore } from '../services/dataStore.js';
import {
  associateJuryWithPartnerAutoApprove,
  createPartnerApprovedJury,
  createPartnerApprovedMentor,
  removeJuryAssociationForPartner,
} from '../services/partnerMemberStore.js';

export const partnerMembersRouter = Router();

const param = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] || '' : v || '');

function isPartnerOrAdmin(role?: string): boolean {
  return role === 'partner' || role === 'admin' || role === 'superadmin';
}

partnerMembersRouter.post('/partner/mentors', async (req, res) => {
  const u = req.user!;
  if (!isPartnerOrAdmin(u.role)) {
    res.status(403).json({ error: 'Only partners or admins can add partner mentors.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const mobile = String(body.mobile || body.phone || '').trim();
  if (!name || !email) {
    res.status(400).json({ error: 'Mentor name and email are required.' });
    return;
  }
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    res.status(400).json({ error: 'Enter a valid 10-digit phone number.' });
    return;
  }

  try {
    const state = dataStore.getState();
    const mentor = await createPartnerApprovedMentor(state, u, body);
    dataStore.logAudit(
      u.id,
      'Partner added approved mentor',
      `${mentor.ref} · ${mentor.name} (${mentor.org})`
    );
    res.status(201).json({ mentor });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create approved mentor.',
    });
  }
});

partnerMembersRouter.post('/partner/jury', async (req, res) => {
  const u = req.user!;
  if (!isPartnerOrAdmin(u.role)) {
    res.status(403).json({ error: 'Only partners or admins can add partner jury members.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const mobile = String(body.mobile || body.phone || '').trim();
  if (!name || !email) {
    res.status(400).json({ error: 'Jury member name and email are required.' });
    return;
  }
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    res.status(400).json({ error: 'Enter a valid 10-digit phone number.' });
    return;
  }

  try {
    const state = dataStore.getState();
    const jury = await createPartnerApprovedJury(state, u, body);
    dataStore.logAudit(
      u.id,
      'Partner added approved jury',
      `${jury.ref} · ${jury.name} (${jury.org})`
    );
    res.status(201).json({ jury });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create approved jury member.',
    });
  }
});

partnerMembersRouter.post('/partner/jury/associate', async (req, res) => {
  const u = req.user!;
  if (!isPartnerOrAdmin(u.role)) {
    res.status(403).json({ error: 'Only partners or admins can associate jury members.' });
    return;
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: 'Jury email is required.' });
    return;
  }

  try {
    const state = dataStore.getState();
    const result = await associateJuryWithPartnerAutoApprove(state, u, email);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    dataStore.logAudit(
      u.id,
      'Partner associated approved jury',
      `${result.jury.ref} · ${result.jury.email}`
    );
    res.json({ jury: result.jury });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to associate jury member.',
    });
  }
});

partnerMembersRouter.delete('/partner/jury/:id/associate', async (req, res) => {
  const u = req.user!;
  if (!isPartnerOrAdmin(u.role)) {
    res.status(403).json({ error: 'Missing permission to remove partner jury association.' });
    return;
  }
  const id = param(req.params.id);
  const state = dataStore.getState();
  await removeJuryAssociationForPartner(state, id);
  dataStore.logAudit(u.id, 'Partner removed jury', id);
  res.json({ ok: true });
});
