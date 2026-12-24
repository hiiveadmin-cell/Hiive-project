import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminUser,
  JuryHierarchicalCategoryScore,
  JuryScoreEntry,
  UserRole,
} from '@hiive/shared';

function isUndefinedColumn(error: { code?: string } | null | undefined): boolean {
  return error?.code === '42703' || error?.code === 'PGRST204';
}

function isMissingTableOrFk(error: { code?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || error.code === '23503';
}

export async function resolveOrCreateEvaluatorProfileId(
  sb: SupabaseClient,
  evaluator: AdminUser
): Promise<string | null> {
  const cleanEmail = evaluator.email.trim().toLowerCase();
  const { data: found } = await sb
    .from('profiles')
    .select('id')
    .or(`legacy_id.eq.${evaluator.id},email.eq.${cleanEmail}`)
    .maybeSingle();

  if (found?.id) {
    return String(found.id);
  }

  const { data: upserted, error } = await sb
    .from('profiles')
    .upsert(
      {
        legacy_id: evaluator.id,
        full_name: evaluator.name || cleanEmail.split('@')[0] || evaluator.id,
        email: cleanEmail,
        role: evaluator.role,
        hackathon_scope: evaluator.hacks?.length ? evaluator.hacks : ['biodegradable-packaging'],
        active: evaluator.active !== false,
      },
      { onConflict: 'email' }
    )
    .select('id')
    .maybeSingle();

  if (error || !upserted?.id) {
    return null;
  }
  return String(upserted.id);
}

export async function upsertHierarchicalScoreRow(
  sb: SupabaseClient,
  params: {
    appId: string;
    hackathonId: string;
    evaluatorProfileId: string;
    entry: JuryScoreEntry;
    total: number;
    maxPossibleTotal: number;
  }
): Promise<void> {
  const { appId, hackathonId, evaluatorProfileId, entry, total, maxPossibleTotal } = params;
  const nowIso = new Date().toISOString();

  const basePayload = {
    application_id: appId,
    evaluator_id: evaluatorProfileId,
    criteria_scores: entry.c || {},
    weighted_total: total,
    recommendation: entry.rec || '',
    comment: entry.comment || '',
    no_coi_confirmed: entry.coi !== false,
    state: entry.state,
    recusal_note: entry.note || null,
    updated_at: nowIso,
  };

  const extendedPayload = {
    ...basePayload,
    hackathon_id: hackathonId || null,
    evaluator_role: entry.evaluatorRole || null,
    category_scores: entry.hierarchicalScores || {},
    category_justifications: entry.categoryJustifications || {},
    max_possible_total: maxPossibleTotal || 100,
    recommendation_reason: entry.recReason || '',
    jury_notes: entry.juryNotes || '',
    submitted_at: entry.state === 'submitted' ? entry.submittedAt || nowIso : null,
  };

  let { error } = await sb
    .from('scores')
    .upsert(extendedPayload, { onConflict: 'application_id,evaluator_id' });

  if (isUndefinedColumn(error)) {
    const retry = await sb
      .from('scores')
      .upsert(basePayload, { onConflict: 'application_id,evaluator_id' });
    error = retry.error;
  }

  if (error && !isMissingTableOrFk(error)) {
    throw new Error(error.message);
  }
}

export function mapSupabaseScoreRowToEntry(
  row: Record<string, unknown>,
  roleHint?: UserRole
): JuryScoreEntry {
  const stRaw = String(row.state || 'draft');
  const st: JuryScoreEntry['state'] =
    stRaw === 'submitted' || stRaw === 'recused' ? stRaw : 'draft';

  const rawRole = row.evaluator_role ? String(row.evaluator_role) : roleHint;
  const evaluatorRole: UserRole | undefined =
    rawRole === 'superadmin' ||
    rawRole === 'admin' ||
    rawRole === 'jury' ||
    rawRole === 'partner' ||
    rawRole === 'mentor' ||
    rawRole === 'participant'
      ? rawRole
      : undefined;

  const rawJust = row.category_justifications;
  const categoryJustifications =
    rawJust && typeof rawJust === 'object' && !Array.isArray(rawJust)
      ? (rawJust as Record<string, string>)
      : undefined;

  const rawHier = row.category_scores;
  const hierarchicalScores =
    rawHier && typeof rawHier === 'object' && !Array.isArray(rawHier)
      ? (rawHier as Record<string, JuryHierarchicalCategoryScore>)
      : undefined;

  const recReason = row.recommendation_reason ? String(row.recommendation_reason) : undefined;
  const juryNotes = row.jury_notes ? String(row.jury_notes) : undefined;
  const submittedAt = row.submitted_at ? String(row.submitted_at) : undefined;

  return {
    c: (row.criteria_scores as Record<string, number>) || {},
    comment: String(row.comment || ''),
    rec: String(row.recommendation || ''),
    coi: row.no_coi_confirmed !== false,
    state: st,
    at: row.updated_at ? String(row.updated_at) : new Date().toISOString(),
    ...(evaluatorRole ? { evaluatorRole } : {}),
    ...(row.recusal_note ? { note: String(row.recusal_note) } : {}),
    ...(categoryJustifications && Object.keys(categoryJustifications).length
      ? { categoryJustifications }
      : {}),
    ...(hierarchicalScores && Object.keys(hierarchicalScores).length
      ? { hierarchicalScores }
      : {}),
    ...(recReason ? { recReason } : {}),
    ...(juryNotes ? { juryNotes } : {}),
    ...(submittedAt ? { submittedAt } : {}),
  };
}
