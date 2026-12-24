import {
  buildDefaultRubricForHackathon,
  critTotal,
  validateMetricScoresInput,
  validateRubricCategories,
  type AdminState,
  type AdminUser,
  type ApplicationRecord,
  type EvaluationCategory,
  type HackathonScoringRubric,
  type JuryScoreEntry,
} from '@hiive/shared';
import { apiFetch, hasApiBackend } from './api';

export async function submitApplicationEvaluation(params: {
  app: ApplicationRecord;
  rubric: HackathonScoringRubric;
  scoresMap: Record<string, number>;
  comment: string;
  rec: string;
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
    comment,
    rec,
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
        return { ok: false, error: 'Confirm you have no conflict of interest before submitting.' };
      }
      if (!rec.trim()) {
        return { ok: false, error: 'Select a recommendation before submitting.' };
      }
      if (comment.trim().length < 20) {
        return { ok: false, error: 'Enter at least 20 characters in the evaluation justification.' };
      }
    }
  }

  const apiAction = action === 'submitted' ? 'submit' : action === 'recused' ? 'recuse' : 'draft';
  let savedEntry: JuryScoreEntry = {
    c: action === 'recused' ? {} : scoresMap,
    comment:
      action === 'recused'
        ? recuseReason.trim() || 'Conflict of interest declared'
        : comment.trim(),
    rec: action === 'recused' ? 'Hold' : rec,
    coi: action !== 'recused',
    state: action,
    at: new Date().toISOString(),
    evaluatorRole: user.role,
    ...(action === 'recused' && recuseReason.trim() ? { note: recuseReason.trim() } : {}),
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
      }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to save evaluation.' };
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
    `${app.ref} · ${app.team} (${action === 'recused' ? 'Recused' : `${total}/100`})`
  );
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}

export async function reopenApplicationEvaluation(params: {
  appRef: string;
  evaluatorUid: string;
  adm: AdminState;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { appRef, evaluatorUid, adm, updateAdm, logAudit, refreshAdminState } = params;

  if (hasApiBackend()) {
    const res = await apiFetch(`/admin/apps/${appRef}/reopen/${evaluatorUid}`, {
      method: 'POST',
    });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to reopen evaluation.' };
    }
  }

  updateAdm((prev) => {
    const appScores = { ...(prev.scores[appRef] || {}) };
    const existing = appScores[evaluatorUid];
    if (!existing) return prev;
    if (existing.coi === false) {
      delete appScores[evaluatorUid];
    } else {
      appScores[evaluatorUid] = { ...existing, state: 'draft' };
    }
    return {
      ...prev,
      scores: {
        ...prev.scores,
        [appRef]: appScores,
      },
    };
  });

  const targetUser = adm.users.find((u) => u.id === evaluatorUid);
  logAudit('Reopened evaluation', `${appRef} · ${targetUser?.name || evaluatorUid}`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true };
}

export async function saveHackathonScoringRubric(params: {
  hackId: string;
  categories: EvaluationCategory[];
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true; rubric: HackathonScoringRubric } | { ok: false; error: string }> {
  const { hackId, categories, updateAdm, logAudit, refreshAdminState } = params;
  const checked = validateRubricCategories(categories);
  if (!checked.ok) {
    return checked;
  }

  let savedRubric: HackathonScoringRubric = {
    hackathonId: hackId,
    source: 'Custom Hackathon Rubric',
    totalMaxScore: checked.totalMaxScore,
    categories: checked.categories,
  };

  if (hasApiBackend()) {
    const res = await apiFetch<{ rubric?: HackathonScoringRubric }>(
      `/admin/scoring-metrics/${hackId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ categories: checked.categories }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to save scoring metrics.' };
    }
    if (res.data.rubric) {
      savedRubric = res.data.rubric;
    }
  }

  updateAdm((prev) => ({
    ...prev,
    scoringRubrics: {
      ...(prev.scoringRubrics || {}),
      [hackId]: savedRubric,
    },
  }));
  logAudit('Updated evaluation scoring metrics', `${hackId} · ${savedRubric.totalMaxScore} pts`);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true, rubric: savedRubric };
}

export async function resetHackathonScoringRubric(params: {
  hackId: string;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string) => void;
  refreshAdminState: () => Promise<void>;
}): Promise<{ ok: true; rubric: HackathonScoringRubric } | { ok: false; error: string }> {
  const { hackId, updateAdm, logAudit, refreshAdminState } = params;
  let savedRubric = buildDefaultRubricForHackathon(hackId);

  if (hasApiBackend()) {
    const res = await apiFetch<{ rubric?: HackathonScoringRubric }>(
      `/admin/scoring-metrics/${hackId}/reset`,
      { method: 'POST' }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || 'Failed to reset scoring metrics.' };
    }
    if (res.data.rubric) {
      savedRubric = res.data.rubric;
    }
  }

  updateAdm((prev) => ({
    ...prev,
    scoringRubrics: {
      ...(prev.scoringRubrics || {}),
      [hackId]: savedRubric,
    },
  }));
  logAudit('Reset scoring metrics to default', hackId);
  if (hasApiBackend()) {
    void refreshAdminState();
  }
  return { ok: true, rubric: savedRubric };
}
