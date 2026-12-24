import type {
  AdminUser,
  HackathonScoringRubric,
  JuryScoreEntry,
} from './types.js';
import {
  calculateRubricScoreTotal,
  hasRubricMetricKeys,
  resolveHackathonRubric,
} from './scoringMetrics.js';

export interface AppScoreSummary {
  n: number;
  avg: number | null;
  spread: number;
  recs: string[];
  adminOverride: boolean;
  adminScore: number | null;
  adminBy: string | null;
  juryCount: number;
  juryAvg: number | null;
}

export function isAdminScoreRole(role?: string): boolean {
  return role === 'admin' || role === 'superadmin';
}

export function isAdminEvaluatorScore(
  uid: string,
  entry: JuryScoreEntry,
  users?: AdminUser[]
): boolean {
  if (entry.evaluatorRole) {
    return isAdminScoreRole(entry.evaluatorRole);
  }
  const matched = users?.find((u) => u.id === uid);
  return matched ? isAdminScoreRole(matched.role) : false;
}

export function isEvaluationReadyForShortlist(
  summary: Pick<AppScoreSummary, 'n' | 'avg' | 'adminOverride'>,
  minEval = 2
): boolean {
  return summary.avg !== null && (summary.adminOverride || summary.n >= minEval);
}

export function computeScoreSummaryWithAdminOverride(
  hackId: string,
  appScores: Record<string, JuryScoreEntry> = {},
  rubrics?: Record<string, HackathonScoringRubric>,
  users?: AdminUser[],
  legacyFallback?: (hk: string, c: Record<string, number>) => number
): AppScoreSummary {
  const rubric = resolveHackathonRubric(hackId, rubrics);
  const submitted = Object.entries(appScores).filter(
    ([, s]) => s.state === 'submitted' && s.coi !== false
  );

  const scoreValue = (s: JuryScoreEntry): number => {
    if (hasRubricMetricKeys(rubric, s.c)) {
      return calculateRubricScoreTotal(rubric, s.c);
    }
    return legacyFallback ? legacyFallback(hackId, s.c) : calculateRubricScoreTotal(rubric, s.c);
  };

  const adminEntries = submitted.filter(([uid, s]) => isAdminEvaluatorScore(uid, s, users));
  const juryEntries = submitted.filter(([uid, s]) => !isAdminEvaluatorScore(uid, s, users));

  const juryTotals = juryEntries.map(([, s]) => scoreValue(s));
  const juryAvg = juryTotals.length
    ? Math.round((juryTotals.reduce((x, y) => x + y, 0) / juryTotals.length) * 10) / 10
    : null;

  if (adminEntries.length > 0) {
    const sortedAdmins = [...adminEntries].sort(([, a], [, b]) => {
      const tA = Date.parse(a.submittedAt || a.at || '') || 0;
      const tB = Date.parse(b.submittedAt || b.at || '') || 0;
      return tB - tA;
    });
    const [adminUid, adminEntry] = sortedAdmins[0];
    const adminScore = scoreValue(adminEntry);

    return {
      n: submitted.length,
      avg: adminScore,
      spread: 0,
      recs: adminEntry.rec ? [adminEntry.rec] : [],
      adminOverride: true,
      adminScore,
      adminBy: adminUid,
      juryCount: juryTotals.length,
      juryAvg,
    };
  }

  const spread =
    juryTotals.length > 1
      ? Math.round((Math.max(...juryTotals) - Math.min(...juryTotals)) * 10) / 10
      : 0;

  return {
    n: juryTotals.length,
    avg: juryAvg,
    spread,
    recs: juryEntries.map(([, s]) => s.rec),
    adminOverride: false,
    adminScore: null,
    adminBy: null,
    juryCount: juryTotals.length,
    juryAvg,
  };
}
