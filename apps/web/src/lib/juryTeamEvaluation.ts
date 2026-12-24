import {
  EVAL_ST,
  buildHierarchicalCategoryScores,
  critTotal,
  inScope,
  sanitizeCategoryJustifications,
  validateMetricScoresInput,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type HackathonScoringRubric,
  type JuryScoreEntry,
} from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';

export const JURY_RECOMMENDATION_OPTIONS = [
  'Select for Round 2',
  'Reject',
] as const;

export function getJuryNavigationTeams(user: AdminUser, adm: AdminState): ApplicationRecord[] {
  const scoped = (adm.apps || []).filter((a) => inScope(a, user));
  const evalSet = new Set<string>(EVAL_ST);
  const eligible = scoped.filter((a) => evalSet.has(a.status));
  return eligible.length > 0 ? eligible : scoped;
}

export function resolveScreenActorName(actorIdOrName: string, adm: AdminState): string {
  const found = (adm.users || []).find((u) => u.id === actorIdOrName);
  return found?.name || actorIdOrName || 'HiiVE Admin';
}

export function hasDuplicateRegistration(app: ApplicationRecord, allApps: ApplicationRecord[]): boolean {
  const lead = app.members.find((m) => m.lead) || app.members[0];
  const email = lead?.email?.trim().toLowerCase() || '';
  const mobile = lead?.mobile?.trim() || '';
  if (!email && !mobile) return false;
  let matches = 0;
  for (const candidate of allApps) {
    if (candidate.ref === app.ref) continue;
    const cLead = candidate.members.find((m) => m.lead) || candidate.members[0];
    if (
      (email && cLead?.email?.trim().toLowerCase() === email) ||
      (mobile && cLead?.mobile?.trim() === mobile)
    ) {
      matches += 1;
    }
  }
  return matches > 0;
}

export function formatDeadlineInfo(due?: string): { text: string; passed: boolean } | null {
  if (!due) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(due) ? `${due}T23:59:59` : due;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;
  const label = parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return {
    text: label,
    passed: parsed.getTime() < Date.now(),
  };
}

export async function submitJuryTeamEvaluation(params: {
  app: ApplicationRecord;
  rubric: HackathonScoringRubric;
  scoresMap: Record<string, number>;
  categoryJustifications: Record<string, string>;
  feedback: string;
  rec: string;
  recReason: string;
  juryNotes: string;
  noCoiConfirmed: boolean;
  recuseReason: string;
  action: 'draft' | 'submitted' | 'recused';
  user: AdminUser;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const {
    app,
    rubric,
    scoresMap,
    categoryJustifications,
    feedback,
    rec,
    recReason,
    juryNotes,
    noCoiConfirmed,
    recuseReason,
    action,
    user,
    updateAdm,
    logAudit,
    refreshAdminState,
  } = params;

  if (action !== 'recused') {
    const checked = validateMetricScoresInput(rubric, scoresMap);
    if (!checked.ok) {
      return checked;
    }
    if (action === 'submitted') {
      if (!noCoiConfirmed) {
        return {
          ok: false,
          error: 'Confirm that you have no conflict of interest with this team before submitting.',
        };
      }
      if (feedback.trim().length < 20) {
        return {
          ok: false,
          error: 'Feedback for the team must be at least 20 characters.',
        };
      }
      if (!rec.trim()) {
        return {
          ok: false,
          error: 'Select a recommendation (Select for Round 2 or Reject).',
        };
      }
      if (recReason.trim().length < 20) {
        return {
          ok: false,
          error: 'Reason for your recommendation must be at least 20 characters.',
        };
      }
    }
  }

  const cleanJustifications = sanitizeCategoryJustifications(rubric, categoryJustifications);
  const hierarchicalScores = buildHierarchicalCategoryScores(
    rubric,
    scoresMap,
    cleanJustifications
  );

  const apiAction = action === 'submitted' ? 'submit' : action === 'recused' ? 'recuse' : 'draft';
  const nowIso = new Date().toISOString();
  let savedEntry: JuryScoreEntry = {
    c: action === 'recused' ? {} : scoresMap,
    comment:
      action === 'recused'
        ? recuseReason.trim() || 'Conflict of interest declared'
        : feedback.trim(),
    rec: action === 'recused' ? '' : rec,
    coi: action !== 'recused',
    state: action,
    at: nowIso,
    evaluatorRole: user.role,
    ...(action === 'recused'
      ? { note: recuseReason.trim() || 'Declared by the jury member.' }
      : {
          categoryJustifications: cleanJustifications,
          hierarchicalScores,
          recReason: recReason.trim(),
          juryNotes: juryNotes.trim(),
          ...(action === 'submitted' ? { submittedAt: nowIso } : {}),
        }),
  };

  if (hasApiBackend()) {
    const res = await apiFetch<{ score?: JuryScoreEntry }>(`/admin/apps/${app.ref}/score`, {
      method: 'POST',
      body: JSON.stringify({
        action: apiAction,
        c: savedEntry.c,
        comment: savedEntry.comment,
        rec: savedEntry.rec,
        coi: savedEntry.coi,
        categoryJustifications: cleanJustifications,
        recReason: recReason.trim(),
        juryNotes: juryNotes.trim(),
      }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to save jury evaluation.' };
    }
    if (res.data.score) {
      savedEntry = res.data.score;
    }
  }

  const total = critTotal(app.hack, savedEntry.c, { [app.hack]: rubric });
  updateAdm((prev) => ({
    ...prev,
    scores: {
      ...prev.scores,
      [app.ref]: {
        ...(prev.scores[app.ref] || {}),
        [user.id]: savedEntry,
      },
    },
  }));
  logAudit(
    action === 'submitted'
      ? 'Submitted jury score'
      : action === 'recused'
        ? 'Declared COI recusal'
        : 'Saved score draft',
    `${app.ref} · ${app.team} (${action === 'recused' ? 'Recused' : `${total}/${rubric.totalMaxScore}`})`
  );
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}
