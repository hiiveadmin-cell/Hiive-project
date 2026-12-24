import { calculateCategoryScore } from './scoringMetrics.js';
import type {
  HackathonScoringRubric,
  JuryHierarchicalCategoryScore,
  JuryHierarchicalMetricScore,
} from './types.js';

export function sanitizeCategoryJustifications(
  rubric: HackathonScoringRubric,
  raw?: Record<string, unknown>
): Record<string, string> {
  const cleaned: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') {
    return cleaned;
  }
  for (const cat of rubric.categories) {
    const val = raw[cat.code];
    if (typeof val === 'string' && val.trim()) {
      cleaned[cat.code] = val.trim();
    }
  }
  return cleaned;
}

export function buildHierarchicalCategoryScores(
  rubric: HackathonScoringRubric,
  scoresMap: Record<string, number> = {},
  categoryJustifications: Record<string, string> = {}
): Record<string, JuryHierarchicalCategoryScore> {
  const out: Record<string, JuryHierarchicalCategoryScore> = {};
  for (const cat of rubric.categories) {
    const metrics: Record<string, JuryHierarchicalMetricScore> = {};
    for (const m of cat.metrics) {
      const raw = Number(scoresMap[m.key]);
      const score = Number.isFinite(raw)
        ? Math.min(m.maxScore, Math.max(0, Math.round(raw * 10) / 10))
        : 0;
      metrics[m.key] = {
        label: m.label,
        score,
        maxScore: m.maxScore,
      };
    }
    out[cat.code] = {
      code: cat.code,
      name: cat.name,
      subtotal: calculateCategoryScore(cat, scoresMap),
      maxScore: cat.maxScore,
      justification: String(categoryJustifications[cat.code] || '').trim(),
      metrics,
    };
  }
  return out;
}
