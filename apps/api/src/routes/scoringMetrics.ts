import { Router } from 'express';
import {
  DEFAULT_EVALUATION_CATEGORIES,
  hackShort,
  type EvaluationCategory,
} from '@hiive/shared';
import { requirePermission } from '../middleware/auth.js';
import { dataStore } from '../services/dataStore.js';
import {
  saveHackathonRubricInSupabase,
  syncScoringMetricsFromSupabase,
} from '../services/scoringMetricsStore.js';

export const scoringMetricsRouter = Router();

const param = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] || '' : v || '');

scoringMetricsRouter.get('/scoring-metrics', async (_req, res) => {
  const state = dataStore.getState();
  await syncScoringMetricsFromSupabase(state);
  res.json({ scoringRubrics: state.scoringRubrics || {} });
});

scoringMetricsRouter.put('/scoring-metrics/:hk', requirePermission('shortlist'), async (req, res) => {
  const hk = param(req.params.hk);
  if (!hk) {
    res.status(400).json({ error: 'Hackathon ID is required.' });
    return;
  }

  const state = dataStore.getState();
  await syncScoringMetricsFromSupabase(state);

  const categories = (req.body as { categories?: EvaluationCategory[] })?.categories;
  const saved = await saveHackathonRubricInSupabase(state, hk, categories || [], false);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error });
    return;
  }

  dataStore.logAudit(
    req.user!.id,
    'Updated evaluation scoring metrics',
    `${hackShort(hk)} · ${saved.rubric.categories.length} categories (${saved.rubric.totalMaxScore} pts)`
  );
  res.json({ rubric: saved.rubric, scoringRubrics: state.scoringRubrics || {} });
});

scoringMetricsRouter.post('/scoring-metrics/:hk/reset', requirePermission('shortlist'), async (req, res) => {
  const hk = param(req.params.hk);
  const state = dataStore.getState();
  const saved = await saveHackathonRubricInSupabase(
    state,
    hk,
    DEFAULT_EVALUATION_CATEGORIES,
    true
  );
  if (!saved.ok) {
    res.status(400).json({ error: saved.error });
    return;
  }

  dataStore.logAudit(req.user!.id, 'Reset scoring metrics to default', hackShort(hk));
  res.json({ rubric: saved.rubric, scoringRubrics: state.scoringRubrics || {} });
});
