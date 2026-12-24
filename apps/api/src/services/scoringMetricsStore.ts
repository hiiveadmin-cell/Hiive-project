import {
  DEFAULT_EVALUATION_CATEGORIES,
  HACKS,
  buildDefaultRubricForHackathon,
  buildDefaultRubricsMap,
  resolveHackathonRubric,
  validateRubricCategories,
  type AdminState,
  type AdminUser,
  type EvaluationCategory,
  type HackathonScoringRubric,
  type JuryScoreEntry,
  type UserRole,
} from '@hiive/shared';
import { getSupabaseAdmin } from '../config/supabase.js';
import {
  mapSupabaseScoreRowToEntry,
  resolveOrCreateEvaluatorProfileId,
  upsertHierarchicalScoreRow,
} from './hierarchicalScoreStore.js';

function isMissingTableOrFk(error: { code?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || error.code === '23503';
}

export function ensureDefaultRubricsOnState(state: AdminState): Record<string, HackathonScoringRubric> {
  const baseIds = new Set<string>(HACKS.map((h) => h.id));
  for (const app of state.apps || []) {
    if (app.hack) baseIds.add(app.hack);
  }
  const defaults = buildDefaultRubricsMap(Array.from(baseIds));
  state.scoringRubrics = state.scoringRubrics || {};
  for (const [hk, rubric] of Object.entries(defaults)) {
    if (!state.scoringRubrics[hk]?.categories?.length) {
      state.scoringRubrics[hk] = rubric;
    }
  }
  return state.scoringRubrics;
}

function mapRowsToRubric(
  hackathonId: string,
  rows: Array<Record<string, unknown>>
): HackathonScoringRubric {
  const catMap = new Map<string, EvaluationCategory>();
  let allDefault = true;

  const sorted = [...rows].sort((a, b) => {
    const catDiff = Number(a.category_order || 0) - Number(b.category_order || 0);
    if (catDiff !== 0) return catDiff;
    return Number(a.metric_order || 0) - Number(b.metric_order || 0);
  });

  for (const row of sorted) {
    if (row.is_default === false) allDefault = false;
    const code = String(row.category_code || '');
    const name = String(row.category_name || '');
    const key = String(row.metric_key || '');
    const label = String(row.metric_label || '');
    const maxScore = Number(row.max_score || 0);
    if (!code || !key) continue;

    let cat = catMap.get(code);
    if (!cat) {
      cat = {
        code,
        name,
        maxScore: Number(row.category_max_score || 0),
        order: Number(row.category_order || catMap.size + 1),
        metrics: [],
      };
      catMap.set(code, cat);
    }

    cat.metrics.push({
      key,
      label,
      maxScore,
      order: Number(row.metric_order || cat.metrics.length + 1),
    });
  }

  const categories = Array.from(catMap.values()).map((cat) => {
    const sum = cat.metrics.reduce((acc, m) => acc + m.maxScore, 0);
    return {
      ...cat,
      maxScore: Math.round((sum || cat.maxScore) * 10) / 10,
    };
  });

  const totalMaxScore =
    Math.round(categories.reduce((acc, c) => acc + c.maxScore, 0) * 10) / 10;

  return {
    hackathonId,
    source: allDefault ? 'Default Evaluation Rubric' : 'Custom Hackathon Rubric',
    totalMaxScore,
    categories,
  };
}

export async function syncScoringMetricsFromSupabase(state: AdminState): Promise<void> {
  const rubrics = ensureDefaultRubricsOnState(state);
  const sb = getSupabaseAdmin();
  if (!sb) return;

  try {
    const [hacksRes, metricsRes] = await Promise.all([
      sb.from('hackathons').select('id'),
      sb
        .from('hackathon_scoring_metrics')
        .select('*')
        .order('category_order', { ascending: true })
        .order('metric_order', { ascending: true }),
    ]);

    if (metricsRes.error) {
      if (!isMissingTableOrFk(metricsRes.error)) {
        console.error('[scoringMetricsStore] Failed to load scoring metrics:', metricsRes.error);
      }
      return;
    }

    const dbHackIds = new Set<string>(HACKS.map((h) => h.id));
    for (const row of (hacksRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id) dbHackIds.add(String(row.id));
    }

    const grouped = new Map<string, Array<Record<string, unknown>>>();
    for (const row of (metricsRes.data || []) as Array<Record<string, unknown>>) {
      const hk = String(row.hackathon_id || '');
      if (!hk) continue;
      const arr = grouped.get(hk) || [];
      arr.push(row);
      grouped.set(hk, arr);
    }

    const seededHackIds = new Set(
      ((hacksRes.data || []) as Array<Record<string, unknown>>).map((r) => String(r.id || ''))
    );

    for (const hk of dbHackIds) {
      const rows = grouped.get(hk);
      if (rows && rows.length > 0) {
        rubrics[hk] = mapRowsToRubric(hk, rows);
      } else {
        const def = buildDefaultRubricForHackathon(hk);
        rubrics[hk] = def;
        if (seededHackIds.has(hk)) {
          await insertRubricRows(hk, DEFAULT_EVALUATION_CATEGORIES, true);
        }
      }
    }
  } catch (err) {
    console.error('[scoringMetricsStore] Sync failed:', err);
  }
}

async function insertRubricRows(
  hackathonId: string,
  categories: EvaluationCategory[],
  isDefault: boolean
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const rows = categories.flatMap((cat, catIdx) =>
    cat.metrics.map((m, mIdx) => ({
      hackathon_id: hackathonId,
      category_code: cat.code,
      category_name: cat.name,
      category_max_score: cat.maxScore,
      category_order: cat.order || catIdx + 1,
      metric_key: m.key,
      metric_label: m.label,
      max_score: m.maxScore,
      metric_order: m.order || mIdx + 1,
      is_default: isDefault,
    }))
  );

  if (!rows.length) return;
  const { error } = await sb.from('hackathon_scoring_metrics').insert(rows);
  if (error && !isMissingTableOrFk(error)) {
    throw new Error(error.message);
  }
}

export async function saveHackathonRubricInSupabase(
  state: AdminState,
  hackathonId: string,
  categoriesInput: EvaluationCategory[],
  isDefault = false
): Promise<{ ok: true; rubric: HackathonScoringRubric } | { ok: false; error: string }> {
  const checked = validateRubricCategories(categoriesInput);
  if (!checked.ok) {
    return checked;
  }

  const rubric: HackathonScoringRubric = {
    hackathonId,
    source: isDefault ? 'Default Evaluation Rubric' : 'Custom Hackathon Rubric',
    totalMaxScore: checked.totalMaxScore,
    categories: checked.categories,
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error: delErr } = await sb
      .from('hackathon_scoring_metrics')
      .delete()
      .eq('hackathon_id', hackathonId);

    if (delErr && !isMissingTableOrFk(delErr)) {
      return { ok: false, error: delErr.message };
    }

    if (!delErr) {
      try {
        await insertRubricRows(hackathonId, checked.categories, isDefault);
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to save scoring metrics.',
        };
      }
    }

    await sb
      .from('hackathons')
      .update({
        criteria_source: rubric.source,
        criteria: rubric.categories.map((c) => ({
          key: c.code,
          label: c.name,
          weight: c.maxScore,
        })),
      })
      .eq('id', hackathonId);
  }

  state.scoringRubrics = state.scoringRubrics || {};
  state.scoringRubrics[hackathonId] = rubric;
  return { ok: true, rubric };
}

export async function persistJuryScoreInSupabase(
  appRef: string,
  evaluator: AdminUser,
  entry: JuryScoreEntry,
  total: number,
  hackathonId = 'biodegradable-packaging',
  maxPossibleTotal = 100
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  const [appRes, evaluatorProfileId] = await Promise.all([
    sb.from('applications').select('id, hackathon_id').eq('ref_code', appRef).maybeSingle(),
    resolveOrCreateEvaluatorProfileId(sb, evaluator),
  ]);

  const appId = appRes.data?.id;
  if (!appId || !evaluatorProfileId) return;

  await upsertHierarchicalScoreRow(sb, {
    appId: String(appId),
    hackathonId: String(appRes.data?.hackathon_id || hackathonId),
    evaluatorProfileId,
    entry,
    total,
    maxPossibleTotal,
  });
}

export async function syncScoresFromSupabase(state: AdminState): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  try {
    const [appsRes, scoresRes, profRes] = await Promise.all([
      sb.from('applications').select('id, ref_code'),
      sb.from('scores').select('*'),
      sb.from('profiles').select('id, legacy_id, email, role'),
    ]);

    if (appsRes.error || scoresRes.error) return;

    const refByAppId = new Map<string, string>();
    for (const row of (appsRes.data || []) as Array<Record<string, unknown>>) {
      if (row.id && row.ref_code) {
        refByAppId.set(String(row.id), String(row.ref_code));
      }
    }

    const uidByProfileId = new Map<string, string>();
    const roleByProfileId = new Map<string, UserRole | undefined>();
    for (const row of (profRes.data || []) as Array<Record<string, unknown>>) {
      if (!row.id) continue;
      const pid = String(row.id);
      const email = String(row.email || '').trim().toLowerCase();
      const matchedUser = state.users.find(
        (u) =>
          (row.legacy_id && u.id === String(row.legacy_id)) ||
          (email && u.email.trim().toLowerCase() === email)
      );
      uidByProfileId.set(
        pid,
        matchedUser?.id || (row.legacy_id ? String(row.legacy_id) : pid)
      );
      const rawRole = matchedUser?.role || (row.role ? String(row.role) : undefined);
      roleByProfileId.set(pid, rawRole as UserRole | undefined);
    }

    for (const row of (scoresRes.data || []) as Array<Record<string, unknown>>) {
      const pid = String(row.evaluator_id || '');
      const ref = refByAppId.get(String(row.application_id || ''));
      const uid = uidByProfileId.get(pid);
      if (!ref || !uid) continue;

      state.scores[ref] = state.scores[ref] || {};
      state.scores[ref][uid] = mapSupabaseScoreRowToEntry(row, roleByProfileId.get(pid));
    }
  } catch {
    return;
  }
}

export function getEffectiveRubric(state: AdminState, hackId: string): HackathonScoringRubric {
  return resolveHackathonRubric(hackId, state.scoringRubrics);
}
