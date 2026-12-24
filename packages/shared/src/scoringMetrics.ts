import { HACKS } from './constants.js';
import type {
  EvaluationCategory,
  HackathonScoringRubric,
  JuryScoreEntry,
} from './types.js';

export const DEFAULT_EVALUATION_CATEGORIES: EvaluationCategory[] = [
  {
    code: 'PR',
    name: 'Problem Relevance',
    maxScore: 20,
    order: 1,
    metrics: [
      {
        key: 'PR_1',
        label: "Alignment with Legrand's packaging problem",
        maxScore: 8,
        order: 1,
      },
      {
        key: 'PR_2',
        label:
          'Understanding of requirements (3-year shelf life, existing packing lines, product scope)',
        maxScore: 6,
        order: 2,
      },
      {
        key: 'PR_3',
        label: 'Market and industry relevance',
        maxScore: 6,
        order: 3,
      },
    ],
  },
  {
    code: 'FE',
    name: 'Feasibility',
    maxScore: 10,
    order: 2,
    metrics: [
      {
        key: 'FE_1',
        label: 'Technical approach and roadmap',
        maxScore: 4,
        order: 1,
      },
      {
        key: 'FE_2',
        label: 'Team capability and lab / resource access',
        maxScore: 3,
        order: 2,
      },
      {
        key: 'FE_3',
        label: 'Testing plan achievable by Month 10',
        maxScore: 3,
        order: 3,
      },
    ],
  },
  {
    code: 'IN',
    name: 'Innovation',
    maxScore: 30,
    order: 3,
    metrics: [
      {
        key: 'IN_1',
        label: 'Novelty of material or process',
        maxScore: 15,
        order: 1,
      },
      {
        key: 'IN_2',
        label: 'Differentiation from existing bio-based alternatives',
        maxScore: 10,
        order: 2,
      },
      {
        key: 'IN_3',
        label: 'Depth of technical insight',
        maxScore: 5,
        order: 3,
      },
    ],
  },
  {
    code: 'EB',
    name: 'Environmental Benefit',
    maxScore: 20,
    order: 4,
    metrics: [
      {
        key: 'EB_1',
        label: 'Bio-based content and biodegradation pathway (target 90% or more)',
        maxScore: 8,
        order: 1,
      },
      {
        key: 'EB_2',
        label: 'No microplastics or toxic residue; clear end-of-life route',
        maxScore: 6,
        order: 2,
      },
      {
        key: 'EB_3',
        label: 'Carbon footprint and LCA advantage over plastic',
        maxScore: 6,
        order: 3,
      },
    ],
  },
  {
    code: 'IP',
    name: 'IP & Originality',
    maxScore: 20,
    order: 5,
    metrics: [
      {
        key: 'IP_1',
        label: 'Originality and freedom to operate',
        maxScore: 8,
        order: 1,
      },
      {
        key: 'IP_2',
        label: 'Patentability and IP potential',
        maxScore: 7,
        order: 2,
      },
      {
        key: 'IP_3',
        label: 'Clear ownership and plagiarism check result',
        maxScore: 5,
        order: 3,
      },
    ],
  },
];

export function cloneEvaluationCategories(
  categories: EvaluationCategory[]
): EvaluationCategory[] {
  return categories.map((cat, idx) => {
    const metrics = cat.metrics.map((m, mIdx) => ({
      ...m,
      order: m.order || mIdx + 1,
    }));
    const sumMax = metrics.reduce((acc, m) => acc + Number(m.maxScore || 0), 0);
    return {
      ...cat,
      order: cat.order || idx + 1,
      maxScore: Math.round((sumMax || Number(cat.maxScore || 0)) * 10) / 10,
      metrics,
    };
  });
}

export function buildDefaultRubricForHackathon(
  hackathonId: string
): HackathonScoringRubric {
  const categories = cloneEvaluationCategories(DEFAULT_EVALUATION_CATEGORIES);
  const totalMaxScore = Math.round(
    categories.reduce((sum, cat) => sum + cat.maxScore, 0) * 10
  ) / 10;
  return {
    hackathonId,
    source: 'Default Evaluation Rubric',
    totalMaxScore,
    categories,
  };
}

export function buildDefaultRubricsMap(
  hackathonIds: string[] = HACKS.map((h) => h.id)
): Record<string, HackathonScoringRubric> {
  const map: Record<string, HackathonScoringRubric> = {};
  for (const id of hackathonIds) {
    map[id] = buildDefaultRubricForHackathon(id);
  }
  return map;
}

export function resolveHackathonRubric(
  hackathonId: string,
  rubrics?: Record<string, HackathonScoringRubric>
): HackathonScoringRubric {
  const found = rubrics?.[hackathonId];
  if (found && found.categories?.length > 0) {
    const hasMetrics = found.categories.some((c) => c.metrics?.length > 0);
    if (hasMetrics) return found;
  }
  return buildDefaultRubricForHackathon(hackathonId);
}

export function calculateCategoryScore(
  category: EvaluationCategory,
  scoresMap: Record<string, number> = {}
): number {
  const raw = category.metrics.reduce((sum, m) => {
    const val = Number(scoresMap[m.key]);
    if (!Number.isFinite(val)) return sum;
    return sum + Math.min(m.maxScore, Math.max(0, val));
  }, 0);
  return Math.round(raw * 10) / 10;
}

export function hasRubricMetricKeys(
  rubric: HackathonScoringRubric,
  scoresMap: Record<string, number> = {}
): boolean {
  const metricKeys = new Set<string>();
  for (const cat of rubric.categories) {
    for (const m of cat.metrics) {
      metricKeys.add(m.key);
    }
  }
  return Object.keys(scoresMap).some((k) => metricKeys.has(k));
}

export function calculateRubricScoreTotal(
  rubric: HackathonScoringRubric,
  scoresMap: Record<string, number> = {}
): number {
  const earned = rubric.categories.reduce(
    (sum, cat) => sum + calculateCategoryScore(cat, scoresMap),
    0
  );
  if (!rubric.totalMaxScore || rubric.totalMaxScore === 100) {
    return Math.round(earned * 10) / 10;
  }
  return Math.round(((earned / rubric.totalMaxScore) * 100) * 10) / 10;
}

export function createInitialMetricScores(
  rubric: HackathonScoringRubric,
  existing?: Record<string, number>
): Record<string, number> {
  const init: Record<string, number> = {};
  const useExisting = existing && hasRubricMetricKeys(rubric, existing);
  for (const cat of rubric.categories) {
    for (const m of cat.metrics) {
      const raw = useExisting ? Number(existing[m.key]) : 0;
      init[m.key] = Number.isFinite(raw) ? Math.min(m.maxScore, Math.max(0, raw)) : 0;
    }
  }
  return init;
}

export function validateMetricScoresInput(
  rubric: HackathonScoringRubric,
  scoresMap: Record<string, number>
): { ok: true; sanitized: Record<string, number> } | { ok: false; error: string } {
  const sanitized: Record<string, number> = {};
  for (const cat of rubric.categories) {
    for (const m of cat.metrics) {
      const raw = scoresMap[m.key];
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0 || num > m.maxScore) {
        return {
          ok: false,
          error: `Score for "${m.label}" must be between 0 and ${m.maxScore}.`,
        };
      }
      sanitized[m.key] = Math.round(num * 10) / 10;
    }
  }
  return { ok: true, sanitized };
}

export function validateRubricCategories(
  categories: EvaluationCategory[]
): { ok: true; categories: EvaluationCategory[]; totalMaxScore: number } | { ok: false; error: string } {
  if (!Array.isArray(categories) || categories.length === 0) {
    return { ok: false, error: 'Add at least one evaluation category.' };
  }
  const seenCodes = new Set<string>();
  const seenKeys = new Set<string>();
  const normalized: EvaluationCategory[] = [];

  for (let i = 0; i < categories.length; i += 1) {
    const cat = categories[i];
    const code = String(cat.code || '').trim().toUpperCase();
    const name = String(cat.name || '').trim();
    if (!code || !name) {
      return { ok: false, error: 'Each evaluation category requires a code and name.' };
    }
    if (seenCodes.has(code)) {
      return { ok: false, error: `Duplicate category code: ${code}.` };
    }
    seenCodes.add(code);

    if (!Array.isArray(cat.metrics) || cat.metrics.length === 0) {
      return { ok: false, error: `Category "${code}. ${name}" must have at least one metric.` };
    }

    const normMetrics = [];
    let catSum = 0;
    for (let j = 0; j < cat.metrics.length; j += 1) {
      const m = cat.metrics[j];
      const key = String(m.key || `${code}_${j + 1}`).trim();
      const label = String(m.label || '').trim();
      const maxScore = Number(m.maxScore);
      if (!key || !label) {
        return { ok: false, error: `Every metric under "${name}" requires a key and description.` };
      }
      if (seenKeys.has(key)) {
        return { ok: false, error: `Duplicate metric key: ${key}.` };
      }
      if (!Number.isFinite(maxScore) || maxScore <= 0) {
        return { ok: false, error: `Metric "${label}" must have a positive allotted score.` };
      }
      seenKeys.add(key);
      const roundedMax = Math.round(maxScore * 10) / 10;
      catSum += roundedMax;
      normMetrics.push({
        key,
        label,
        maxScore: roundedMax,
        order: j + 1,
      });
    }

    normalized.push({
      code,
      name,
      maxScore: Math.round(catSum * 10) / 10,
      order: i + 1,
      metrics: normMetrics,
    });
  }

  const totalMaxScore = Math.round(
    normalized.reduce((acc, c) => acc + c.maxScore, 0) * 10
  ) / 10;

  if (totalMaxScore <= 0) {
    return { ok: false, error: 'Total allotted score across categories must be greater than 0.' };
  }

  return { ok: true, categories: normalized, totalMaxScore };
}

export function computeRubricAverageSummary(
  hackId: string,
  appScores: Record<string, JuryScoreEntry> = {},
  rubrics?: Record<string, HackathonScoringRubric>,
  legacyFallback?: (hk: string, c: Record<string, number>) => number
): { n: number; avg: number | null; spread: number; recs: string[] } {
  const rubric = resolveHackathonRubric(hackId, rubrics);
  const submitted = Object.entries(appScores).filter(
    ([, s]) => s.state === 'submitted' && s.coi !== false
  );
  const totals = submitted.map(([, s]) => {
    if (hasRubricMetricKeys(rubric, s.c)) {
      return calculateRubricScoreTotal(rubric, s.c);
    }
    return legacyFallback ? legacyFallback(hackId, s.c) : calculateRubricScoreTotal(rubric, s.c);
  });
  const avg = totals.length
    ? Math.round((totals.reduce((x, y) => x + y, 0) / totals.length) * 10) / 10
    : null;
  const spread =
    totals.length > 1 ? Math.round((Math.max(...totals) - Math.min(...totals)) * 10) / 10 : 0;
  return { n: totals.length, avg, spread, recs: submitted.map(([, s]) => s.rec) };
}
