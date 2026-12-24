import { useEffect, useState } from 'react';
import {
  EVAL_ST,
  RECS,
  calculateCategoryScore,
  calculateRubricScoreTotal,
  can,
  computeAppScore,
  createInitialMetricScores,
  critTotal,
  hasRubricMetricKeys,
  isAdminEvaluatorScore,
  resolveHackathonRubric,
  type ApplicationRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { formatPortalDate } from '../lib/mentorPortal';
import {
  reopenApplicationEvaluation,
  submitApplicationEvaluation,
} from '../lib/scoringMetrics';

export function ApplicationScoreSection({ app }: { app: ApplicationRecord }) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const rubric = resolveHackathonRubric(app.hack, adm.scoringRubrics);
  const myScore = user ? adm.scores[app.ref]?.[user.id] : undefined;

  const [scoresMap, setScoresMap] = useState<Record<string, number>>(() =>
    createInitialMetricScores(rubric, myScore?.c)
  );
  const [comment, setComment] = useState(myScore?.comment || '');
  const [rec, setRec] = useState(myScore?.rec || RECS[1]);
  const [noCoiConfirmed, setNoCoiConfirmed] = useState(myScore?.coi !== false);
  const [recuseReason, setRecuseReason] = useState(myScore?.note || '');
  const [busy, setBusy] = useState(false);
  const [reopeningUid, setReopeningUid] = useState('');
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    setScoresMap(createInitialMetricScores(rubric, myScore?.c));
    setComment(myScore?.comment || '');
    setRec(myScore?.rec || RECS[1]);
    setNoCoiConfirmed(myScore?.coi !== false);
    setRecuseReason(myScore?.note || '');
  }, [app.ref, myScore?.at, myScore?.state, rubric.totalMaxScore]);

  if (!user) return null;

  const canScoreApp =
    can('score', user) && (EVAL_ST as readonly string[]).includes(app.status);
  const isLocked =
    myScore?.state === 'submitted' ||
    myScore?.state === 'recused' ||
    adm.results[app.hack]?.status === 'published';

  const scSummary = computeAppScore(
    app.hack,
    adm.scores[app.ref],
    adm.scoringRubrics,
    adm.users
  );
  const allAppScores = Object.entries(adm.scores[app.ref] || {});
  const hiddenForJury = user.role === 'jury' && myScore?.state !== 'submitted';
  const adminOverrideActor = scSummary.adminBy
    ? adm.users.find((x) => x.id === scSummary.adminBy)?.name || scSummary.adminBy
    : '';
  const isAdminScorer = user.role === 'admin' || user.role === 'superadmin';

  const liveEarned = rubric.categories.reduce(
    (sum, cat) => sum + calculateCategoryScore(cat, scoresMap),
    0
  );
  const livePercent = calculateRubricScoreTotal(rubric, scoresMap);

  const handleSave = async (action: 'draft' | 'submitted' | 'recused') => {
    setErr('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await submitApplicationEvaluation({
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
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setOkMsg(
        action === 'submitted'
          ? 'Final jury evaluation submitted.'
          : action === 'recused'
            ? 'Conflict of interest recusal recorded.'
            : 'Evaluation draft saved.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async (uid: string) => {
    setErr('');
    setReopeningUid(uid);
    try {
      const res = await reopenApplicationEvaluation({
        appRef: app.ref,
        evaluatorUid: uid,
        adm,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
      }
    } finally {
      setReopeningUid('');
    }
  };

  const updateMetricValue = (key: string, maxScore: number, raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setScoresMap((prev) => ({ ...prev, [key]: 0 }));
      return;
    }
    const clamped = Math.min(maxScore, Math.max(0, Math.round(parsed * 10) / 10));
    setScoresMap((prev) => ({ ...prev, [key]: clamped }));
  };

  return (
    <div
      data-section="application-score-section"
      className="grid gap-5 lg:grid-cols-2"
    >
      {canScoreApp && (
        <section
          data-section="jury-evaluation-form"
          className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 font-heading text-lg font-bold text-ink">
                Your Evaluation
              </h3>
              <div className="mt-0.5 text-xs text-muted">{rubric.source}</div>
            </div>
            <span className="rounded-full border border-honey-3 bg-honey-soft px-3 py-1 font-heading text-sm font-extrabold text-honey-dk">
              {liveEarned} / {rubric.totalMaxScore} pts
            </span>
          </div>

          <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-bg border border-line">
            <div
              className="h-full rounded-full bg-gradient-to-r from-honey-2 to-honey transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(0, livePercent))}%` }}
            />
          </div>

          {isAdminScorer && !isLocked && (
            <div className="mb-4 rounded-xl border border-honey-3 bg-honey-soft px-3.5 py-2.5 text-xs font-semibold text-ink">
              Admin final score: submitting here sets the final team score. Any jury scores stay
              listed below for reference only and are excluded from the average and ranking.
            </div>
          )}

          {isLocked && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {adm.results[app.hack]?.status === 'published'
                ? 'Results are published — evaluations are locked.'
                : myScore?.state === 'recused'
                  ? 'You declared a conflict of interest for this application.'
                  : 'Your final evaluation is submitted and locked. An Admin can reopen it if changes are needed.'}
            </div>
          )}

          {err && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700"
            >
              {err}
            </div>
          )}

          {okMsg && (
            <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800">
              {okMsg}
            </div>
          )}

          <div className="space-y-4">
            {rubric.categories.map((cat) => {
              const catEarned = calculateCategoryScore(cat, scoresMap);
              return (
                <div
                  key={cat.code}
                  data-section={`score-category-${cat.code.toLowerCase()}`}
                  className="rounded-xl border border-line bg-bg p-3.5"
                >
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2">
                    <div className="font-heading text-sm font-bold text-ink">
                      {cat.code}. {cat.name}
                    </div>
                    <span className="rounded-full border border-honey-3 bg-honey-soft px-2.5 py-0.5 text-xs font-extrabold text-honey-dk">
                      {catEarned} / {cat.maxScore} pts
                    </span>
                  </div>

                  <div className="space-y-3">
                    {cat.metrics.map((m) => {
                      const val = scoresMap[m.key] ?? 0;
                      return (
                        <div key={m.key} className="space-y-1.5">
                          <div className="flex items-start justify-between gap-3">
                            <label
                              htmlFor={`metric-${m.key}`}
                              className="text-xs font-semibold text-ink"
                            >
                              {m.label}
                            </label>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <input
                                id={`metric-${m.key}`}
                                type="number"
                                min={0}
                                max={m.maxScore}
                                step={0.5}
                                disabled={isLocked || busy}
                                value={val}
                                onChange={(e) =>
                                  updateMetricValue(m.key, m.maxScore, e.target.value)
                                }
                                className="!w-16 !min-h-0 rounded-lg border border-line bg-card !px-2 !py-1 text-right text-xs font-bold text-ink focus:border-honey focus:outline-none disabled:opacity-60"
                              />
                              <span className="text-xs font-bold text-muted">
                                / {m.maxScore}
                              </span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={m.maxScore}
                            step={0.5}
                            disabled={isLocked || busy}
                            value={val}
                            onChange={(e) =>
                              updateMetricValue(m.key, m.maxScore, e.target.value)
                            }
                            className="!min-h-0 w-full !border-0 !bg-transparent !p-0 accent-[#F2A007]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 space-y-3 border-t border-line pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                disabled={isLocked || busy}
                checked={noCoiConfirmed}
                onChange={(e) => setNoCoiConfirmed(e.target.checked)}
                className="!m-0 !h-4 !w-4 !min-h-0 shrink-0 cursor-pointer !p-0 accent-[#0A1A33]"
              />
              <span>I have no conflict of interest with this team</span>
            </label>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">Recommendation</label>
              <select
                disabled={isLocked || busy}
                value={rec}
                onChange={(e) => setRec(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none disabled:opacity-60"
              >
                {RECS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">
                Per-Criterion &amp; Overall Justification (min 20 characters for submission)
              </label>
              <textarea
                rows={3}
                disabled={isLocked || busy}
                placeholder="Record evidence, strengths and concerns..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none disabled:opacity-60"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isLocked || busy}
                onClick={() => void handleSave('submitted')}
                className="cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Submit Final Score'}
              </button>
              <button
                type="button"
                disabled={isLocked || busy}
                onClick={() => void handleSave('draft')}
                className="cursor-pointer rounded-xl border border-line bg-bg px-4 py-2 text-sm font-bold text-ink hover:bg-honey-soft disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save Draft
              </button>
            </div>

            {!isLocked && (
              <div className="border-t border-line pt-3">
                <label className="mb-1.5 block text-xs font-bold text-muted">
                  Conflict of Interest? Recuse instead:
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    placeholder="Recusal reason..."
                    value={recuseReason}
                    disabled={busy}
                    onChange={(e) => setRecuseReason(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-xs text-ink"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSave('recused')}
                    className="shrink-0 cursor-pointer rounded-xl border border-line bg-bg px-3 py-2 text-xs font-bold text-saffron hover:border-saffron disabled:opacity-50"
                  >
                    Declare COI Recusal
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section
        data-section="jury-evaluations-summary"
        className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
      >
        <h3 className="m-0 mb-3 font-heading text-lg font-bold text-ink">
          Jury Evaluations Summary
        </h3>

        {hiddenForJury ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
            Blind scoring active: other jury scores and averages remain hidden until you submit your own evaluation.
          </div>
        ) : (
          <div className="space-y-3">
            {scSummary.adminOverride ? (
              <div className="rounded-xl border border-honey-3 bg-honey-soft px-4 py-3 text-xs text-ink">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="font-heading text-sm">
                    Final Score (Admin Override): {scSummary.avg} / {rubric.totalMaxScore}
                  </strong>
                  <span className="rounded-full border border-navy bg-navy px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Set by {adminOverrideActor}
                  </span>
                </div>
                <div className="mt-1 text-muted">
                  Admin&apos;s score is final. {scSummary.juryCount} submitted jury score(s) listed
                  below are excluded from the team&apos;s average and shortlist ranking.
                </div>
              </div>
            ) : (
              <p className="m-0 text-sm text-ink">
                Submitted scores: <strong>{scSummary.n}</strong> · Mean:{' '}
                <strong>{scSummary.avg ?? '—'}</strong> · Spread: <strong>{scSummary.spread}</strong>
              </p>
            )}

            {!scSummary.adminOverride && scSummary.spread >= 20 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                Wide jury spread ({scSummary.spread} points) — review individual notes before shortlisting.
              </div>
            )}

            {allAppScores.length === 0 ? (
              <p className="m-0 text-sm text-muted">No evaluations recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {allAppScores.map(([uid, sc]) => {
                  const evaluator = adm.users.find((x) => x.id === uid);
                  const total = critTotal(app.hack, sc.c, adm.scoringRubrics);
                  const usesNewRubric = hasRubricMetricKeys(rubric, sc.c);
                  const isAdminEntry = isAdminEvaluatorScore(uid, sc, adm.users);
                  return (
                    <div
                      key={uid}
                      className={`rounded-xl border p-3.5 text-sm ${
                        isAdminEntry && sc.state === 'submitted'
                          ? 'border-honey-3 bg-honey-soft'
                          : 'border-line bg-bg'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <strong className="font-heading text-sm text-ink">
                              {evaluator?.name || uid}
                            </strong>
                            {isAdminEntry && (
                              <span className="rounded-full border border-navy bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                                Admin Final Score
                              </span>
                            )}
                            {scSummary.adminOverride && !isAdminEntry && sc.state === 'submitted' && (
                              <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10px] font-semibold text-muted">
                                Listed · Excluded from final score
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted">
                            {formatPortalDate(sc.at)}
                          </div>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            sc.state === 'submitted'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {sc.state === 'recused'
                            ? 'Recused (COI)'
                            : `${total}/100 · ${sc.rec || sc.state}`}
                        </span>
                      </div>

                      {sc.state !== 'recused' && usesNewRubric && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {rubric.categories.map((cat) => (
                            <span
                              key={cat.code}
                              className="rounded-full border border-line bg-card px-2 py-0.5 text-[11px] font-semibold text-ink"
                            >
                              {cat.code}: {calculateCategoryScore(cat, sc.c)}/{cat.maxScore}
                            </span>
                          ))}
                        </div>
                      )}

                      {sc.comment && (
                        <p className="mt-2 mb-0 text-xs text-ink">{sc.comment}</p>
                      )}

                      {can('viewAll', user) && sc.recReason && (
                        <p className="mt-1.5 mb-0 text-xs text-muted">
                          <strong className="text-ink">Recommendation rationale:</strong> {sc.recReason}
                        </p>
                      )}

                      {can('viewAll', user) && sc.juryNotes && (
                        <p className="mt-1 mb-0 text-xs text-muted">
                          <strong className="text-ink">Jury record note:</strong> {sc.juryNotes}
                        </p>
                      )}

                      {can('viewAll', user) &&
                        (sc.state === 'submitted' || sc.state === 'recused') &&
                        adm.results[app.hack]?.status !== 'published' && (
                          <div className="mt-2.5">
                            <button
                              type="button"
                              disabled={reopeningUid === uid}
                              onClick={() => void handleReopen(uid)}
                              className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                            >
                              {reopeningUid === uid ? 'Reopening...' : 'Reopen evaluation'}
                            </button>
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
