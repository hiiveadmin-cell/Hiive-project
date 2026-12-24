import { useEffect, useState } from 'react';
import {
  EVAL_ST,
  calculateCategoryScore,
  calculateRubricScoreTotal,
  createInitialMetricScores,
  hasRubricMetricKeys,
  resolveHackathonRubric,
  type ApplicationRecord,
  type HackathonScoringRubric,
  type JuryScoreEntry,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';
import {
  JURY_RECOMMENDATION_OPTIONS,
  formatDeadlineInfo,
  submitJuryTeamEvaluation,
} from '../lib/juryTeamEvaluation';

function buildInitialNumericStrings(
  rubric: HackathonScoringRubric,
  existing?: JuryScoreEntry
): Record<string, string> {
  const init: Record<string, string> = {};
  const hasExisting = existing?.c && hasRubricMetricKeys(rubric, existing.c);
  for (const cat of rubric.categories) {
    for (const m of cat.metrics) {
      if (hasExisting && existing?.c[m.key] !== undefined) {
        init[m.key] = String(existing.c[m.key]);
      } else {
        init[m.key] = '';
      }
    }
  }
  return init;
}

export function JuryScorecardSidebar({ app }: { app: ApplicationRecord }) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const rubric = resolveHackathonRubric(app.hack, adm.scoringRubrics);
  const myScore = user ? adm.scores[app.ref]?.[user.id] : undefined;

  const [inputValues, setInputValues] = useState<Record<string, string>>(() =>
    buildInitialNumericStrings(rubric, myScore)
  );
  const [categoryJustifications, setCategoryJustifications] = useState<Record<string, string>>(
    () => ({ ...(myScore?.categoryJustifications || {}) })
  );
  const [feedback, setFeedback] = useState(myScore?.comment || '');
  const [rec, setRec] = useState(myScore?.rec || '');
  const [recReason, setRecReason] = useState(myScore?.recReason || '');
  const [juryNotes, setJuryNotes] = useState(myScore?.juryNotes || '');
  const [noCoiConfirmed, setNoCoiConfirmed] = useState(
    myScore ? myScore.coi !== false : false
  );
  const [recuseOpen, setRecuseOpen] = useState(false);
  const [recuseReason, setRecuseReason] = useState(myScore?.note || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    setInputValues(buildInitialNumericStrings(rubric, myScore));
    setCategoryJustifications({ ...(myScore?.categoryJustifications || {}) });
    setFeedback(myScore?.comment || '');
    setRec(myScore?.rec || '');
    setRecReason(myScore?.recReason || '');
    setJuryNotes(myScore?.juryNotes || '');
    setNoCoiConfirmed(myScore ? myScore.coi !== false : false);
    setRecuseReason(myScore?.note || '');
    setRecuseOpen(false);
    setErr('');
    setOkMsg('');
  }, [app.ref, myScore?.at, myScore?.state, rubric.totalMaxScore]);

  if (!user) return null;

  const canEvaluateStatus = (EVAL_ST as readonly string[]).includes(app.status);
  const isPublished = adm.results[app.hack]?.status === 'published';
  const isLocked =
    !canEvaluateStatus ||
    isPublished ||
    myScore?.state === 'submitted' ||
    myScore?.state === 'recused';

  const numericScoresMap = createInitialMetricScores(
    rubric,
    Object.fromEntries(
      Object.entries(inputValues).map(([k, v]) => [k, v === '' ? 0 : Number(v)])
    )
  );
  const liveEarned = rubric.categories.reduce(
    (sum, cat) => sum + calculateCategoryScore(cat, numericScoresMap),
    0
  );
  const livePercent = calculateRubricScoreTotal(rubric, numericScoresMap);
  const deadline = formatDeadlineInfo(adm.evals[app.hack]?.due);
  const roundName = adm.evals[app.hack]?.round || 'Round 1';

  const handleMetricInputChange = (key: string, maxScore: number, raw: string) => {
    if (raw === '') {
      setInputValues((prev) => ({ ...prev, [key]: '' }));
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(maxScore, Math.max(0, Math.round(parsed * 10) / 10));
    setInputValues((prev) => ({ ...prev, [key]: String(clamped) }));
  };

  const handleAction = async (action: 'draft' | 'submitted' | 'recused') => {
    setErr('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await submitJuryTeamEvaluation({
        app,
        rubric,
        scoresMap: numericScoresMap,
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
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setRecuseOpen(false);
      setOkMsg(
        action === 'submitted'
          ? 'Your score has been submitted.'
          : action === 'recused'
            ? 'Conflict of interest recusal saved.'
            : 'Draft saved.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside
      data-section="jury-team-scorecard"
      className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 flex items-center gap-2 font-heading text-lg font-bold text-ink">
          <Ic name="target" size={18} className="text-honey-dk" />
          <span>Your evaluation</span>
        </h3>
        {myScore?.state === 'submitted' && (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
            Submitted
          </span>
        )}
        {myScore?.state === 'recused' && (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            COI Recused
          </span>
        )}
        {myScore?.state === 'draft' && (
          <span className="rounded-full border border-honey-3 bg-honey-soft px-2.5 py-0.5 text-[11px] font-bold text-honey-dk">
            Draft saved
          </span>
        )}
      </div>

      <div className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
        <p className="m-0">
          {roundName} scorecard · {rubric.source}.
        </p>
        <p className="m-0">
          Score each sub-criterion in points. Bands: Excellent 85–100% · Strong 70–84% ·
          Adequate 50–69% · Weak 25–49% · Poor 0–24%.
        </p>
      </div>

      {deadline && (
        <div
          className={`mt-3 flex items-center gap-1.5 text-xs font-semibold ${
            deadline.passed ? 'text-saffron' : 'text-ink'
          }`}
        >
          <Ic name="clock" size={14} />
          <span>
            Scoring deadline: {deadline.text} · {deadline.passed ? 'passed' : 'open'}
          </span>
        </div>
      )}

      {!canEvaluateStatus && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
          Evaluations are enabled once this team is marked Eligible.
        </div>
      )}

      {isPublished && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
          Results are published — evaluations are locked.
        </div>
      )}

      {myScore?.state === 'submitted' && !isPublished && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
          Submitted and locked. An admin can reopen this evaluation if edits are needed.
        </div>
      )}

      {myScore?.state === 'recused' && !isPublished && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
          You declared a conflict of interest for this team.
        </div>
      )}

      {err && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
        >
          {err}
        </div>
      )}

      {okMsg && (
        <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {okMsg}
        </div>
      )}

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs font-semibold leading-snug text-ink">
        <input
          type="checkbox"
          disabled={isLocked || busy}
          checked={noCoiConfirmed}
          onChange={(e) => setNoCoiConfirmed(e.target.checked)}
          className="!m-0 !mt-0.5 !h-4 !w-4 !min-h-0 shrink-0 cursor-pointer !p-0 accent-[#0A1A33]"
        />
        <span>I have no conflict of interest with this team or its members.</span>
      </label>

      <div className="mt-4 space-y-4">
        {rubric.categories.map((cat) => {
          const catEarned = calculateCategoryScore(cat, numericScoresMap);
          return (
            <div
              key={cat.code}
              data-section={`score-category-${cat.code.toLowerCase()}`}
              className="rounded-xl border border-line bg-card p-3.5"
            >
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <div className="font-heading text-xs font-bold text-ink">
                  {cat.code}. {cat.name}
                  <span className="ml-2 font-sans font-semibold text-muted">
                    {cat.maxScore} pts
                  </span>
                </div>
              </div>

              <div className="divide-y divide-dashed divide-line">
                {cat.metrics.map((m) => (
                  <div key={m.key} className="flex items-center justify-between gap-3 py-2.5">
                    <label
                      htmlFor={`jury-metric-${m.key}`}
                      className="flex-1 text-xs leading-snug text-ink"
                    >
                      {m.label}
                    </label>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        id={`jury-metric-${m.key}`}
                        type="number"
                        min={0}
                        max={m.maxScore}
                        step={0.5}
                        disabled={isLocked || busy}
                        value={inputValues[m.key] ?? ''}
                        onChange={(e) =>
                          handleMetricInputChange(m.key, m.maxScore, e.target.value)
                        }
                        className="!h-9 !w-16 !min-h-0 rounded-lg border border-line bg-card !px-2 !py-1 text-center text-sm font-bold text-ink focus:border-honey focus:outline-none disabled:bg-bg disabled:opacity-60"
                      />
                      <span className="text-xs font-semibold text-muted">/ {m.maxScore} –</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex justify-end border-t border-line pt-2 text-xs">
                <span className="font-semibold text-ink">
                  Subtotal <strong>{catEarned}</strong>{' '}
                  <span className="text-muted">/ {cat.maxScore}</span>
                </span>
              </div>

              <input
                type="text"
                disabled={isLocked || busy}
                placeholder="Justification linked to evidence (one line)"
                value={categoryJustifications[cat.code] || ''}
                onChange={(e) =>
                  setCategoryJustifications((prev) => ({
                    ...prev,
                    [cat.code]: e.target.value,
                  }))
                }
                className="mt-2.5 !min-h-0 w-full rounded-lg border border-line bg-card !px-3 !py-2 text-xs text-ink placeholder:text-muted focus:border-honey focus:outline-none disabled:bg-bg disabled:opacity-60"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-baseline justify-between rounded-xl border border-honey-3 bg-honey-soft px-4 py-3">
        <div>
          <span className="font-heading text-2xl font-extrabold text-ink">
            {liveEarned.toFixed(1)}
          </span>
          <span className="ml-1.5 text-sm font-semibold text-muted">
            / {rubric.totalMaxScore}
          </span>
        </div>
        {rubric.totalMaxScore !== 100 && (
          <span className="text-xs font-bold text-honey-dk">
            {livePercent.toFixed(1)} / 100 normalized
          </span>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="jury-feedback-team"
            className="mb-1.5 block text-xs font-bold text-ink"
          >
            Feedback for the team
          </label>
          <textarea
            id="jury-feedback-team"
            rows={3}
            disabled={isLocked || busy}
            placeholder="Strengths and what to improve"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full rounded-xl border border-line bg-card px-3 py-2.5 text-xs text-ink placeholder:text-muted focus:border-honey focus:outline-none disabled:bg-bg disabled:opacity-60"
          />
          <div className="mt-1 text-[11px] text-muted">
            At least 20 characters. Shown to the team without your name.
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-bold text-ink">Your recommendation</div>
          <div className="flex flex-wrap items-center gap-5">
            {JURY_RECOMMENDATION_OPTIONS.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink"
              >
                <input
                  type="radio"
                  name={`jury-rec-${app.ref}`}
                  disabled={isLocked || busy}
                  checked={rec === option}
                  onChange={() => setRec(option)}
                  className="!m-0 !h-4 !w-4 !min-h-0 shrink-0 cursor-pointer !p-0 accent-[#0A1A33]"
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="jury-rec-reason"
            className="mb-1.5 block text-xs font-bold text-ink"
          >
            Reason for your recommendation
          </label>
          <textarea
            id="jury-rec-reason"
            rows={3}
            disabled={isLocked || busy}
            placeholder="Why this team should or should not move forward"
            value={recReason}
            onChange={(e) => setRecReason(e.target.value)}
            className="w-full rounded-xl border border-line bg-card px-3 py-2.5 text-xs text-ink placeholder:text-muted focus:border-honey focus:outline-none disabled:bg-bg disabled:opacity-60"
          />
          <div className="mt-1 text-[11px] text-muted">
            At least 20 characters. Seen by HiiVE admins, not by the team.
          </div>
        </div>

        <div>
          <label
            htmlFor="jury-record-notes"
            className="mb-1.5 block text-xs font-bold text-ink"
          >
            Notes for the jury record (optional)
          </label>
          <textarea
            id="jury-record-notes"
            rows={2}
            disabled={isLocked || busy}
            placeholder="Not shown to the team"
            value={juryNotes}
            onChange={(e) => setJuryNotes(e.target.value)}
            className="w-full rounded-xl border border-line bg-card px-3 py-2.5 text-xs text-ink placeholder:text-muted focus:border-honey focus:outline-none disabled:bg-bg disabled:opacity-60"
          />
        </div>

        {!isLocked && (
          <>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAction('submitted')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-navy bg-navy px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Ic name="check" size={14} />
                <span>{busy ? 'Submitting...' : 'Submit score'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAction('draft')}
                className="cursor-pointer rounded-xl border border-line bg-card px-4 py-2.5 text-xs font-bold text-ink hover:bg-honey-soft disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save draft
              </button>
            </div>

            <div className="pt-1">
              {!recuseOpen ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRecuseOpen(true)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-ink underline hover:text-saffron disabled:opacity-50"
                >
                  I have a conflict of interest — recuse me
                </button>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
                  <div className="text-xs font-bold text-amber-900">
                    Confirm Conflict of Interest Recusal
                  </div>
                  <input
                    type="text"
                    disabled={busy}
                    placeholder="Reason for conflict of interest (optional)..."
                    value={recuseReason}
                    onChange={(e) => setRecuseReason(e.target.value)}
                    className="!min-h-0 w-full rounded-lg border border-line bg-card !px-2.5 !py-1.5 text-xs text-ink"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction('recused')}
                      className="cursor-pointer rounded-lg border border-saffron bg-saffron px-3 py-1.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                    >
                      Confirm recusal
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setRecuseOpen(false)}
                      className="cursor-pointer rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink hover:bg-bg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
