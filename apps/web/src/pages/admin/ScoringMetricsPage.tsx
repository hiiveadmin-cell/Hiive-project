import { useEffect, useState } from 'react';
import {
  HACKS,
  cloneEvaluationCategories,
  resolveHackathonRubric,
  type EvaluationCategory,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { PageTransition } from '../../components/MotionPrimitives';
import {
  resetHackathonScoringRubric,
  saveHackathonScoringRubric,
} from '../../lib/scoringMetrics';

export function ScoringMetricsPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [hk, setHk] = useState(HACKS[0]?.id || 'biodegradable-packaging');
  const currentRubric = resolveHackathonRubric(hk, adm.scoringRubrics);
  const [categories, setCategories] = useState<EvaluationCategory[]>(() =>
    cloneEvaluationCategories(currentRubric.categories)
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  useEffect(() => {
    const next = resolveHackathonRubric(hk, adm.scoringRubrics);
    setCategories(cloneEvaluationCategories(next.categories));
    setErr('');
    setOkMsg('');
  }, [hk, adm.scoringRubrics]);

  if (!user) return null;

  const grandTotal =
    Math.round(
      categories.reduce(
        (sum, cat) =>
          sum + cat.metrics.reduce((mSum, m) => mSum + (Number(m.maxScore) || 0), 0),
        0
      ) * 10
    ) / 10;

  const updateCategoryField = (idx: number, field: 'code' | 'name', value: string) => {
    setCategories((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  const updateMetricField = (
    catIdx: number,
    metricIdx: number,
    field: 'key' | 'label' | 'maxScore',
    value: string
  ) => {
    setCategories((prev) =>
      prev.map((c, i) => {
        if (i !== catIdx) return c;
        const nextMetrics = c.metrics.map((m, j) => {
          if (j !== metricIdx) return m;
          if (field === 'maxScore') {
            return { ...m, maxScore: Number(value) || 0 };
          }
          return { ...m, [field]: value };
        });
        const nextSum = nextMetrics.reduce((acc, m) => acc + (Number(m.maxScore) || 0), 0);
        return {
          ...c,
          maxScore: Math.round(nextSum * 10) / 10,
          metrics: nextMetrics,
        };
      })
    );
  };

  const addMetric = (catIdx: number) => {
    setCategories((prev) =>
      prev.map((c, i) => {
        if (i !== catIdx) return c;
        const nextOrder = c.metrics.length + 1;
        const nextMetrics = [
          ...c.metrics,
          {
            key: `${c.code || 'CAT'}_${nextOrder}_${Date.now().toString(36).slice(-2)}`,
            label: '',
            maxScore: 5,
            order: nextOrder,
          },
        ];
        const nextSum = nextMetrics.reduce((acc, m) => acc + (Number(m.maxScore) || 0), 0);
        return { ...c, maxScore: Math.round(nextSum * 10) / 10, metrics: nextMetrics };
      })
    );
  };

  const removeMetric = (catIdx: number, metricIdx: number) => {
    setCategories((prev) =>
      prev.map((c, i) => {
        if (i !== catIdx) return c;
        const nextMetrics = c.metrics.filter((_, j) => j !== metricIdx);
        const nextSum = nextMetrics.reduce((acc, m) => acc + (Number(m.maxScore) || 0), 0);
        return { ...c, maxScore: Math.round(nextSum * 10) / 10, metrics: nextMetrics };
      })
    );
  };

  const addCategory = () => {
    const nextIdx = categories.length + 1;
    const code = `C${nextIdx}`;
    setCategories((prev) => [
      ...prev,
      {
        code,
        name: 'New Criterion',
        maxScore: 5,
        order: nextIdx,
        metrics: [
          {
            key: `${code}_1`,
            label: 'Evaluation sub-metric',
            maxScore: 5,
            order: 1,
          },
        ],
      },
    ]);
  };

  const removeCategory = (catIdx: number) => {
    setCategories((prev) => prev.filter((_, i) => i !== catIdx));
  };

  const handleSave = async () => {
    setErr('');
    setOkMsg('');
    setSaving(true);
    try {
      const res = await saveHackathonScoringRubric({
        hackId: hk,
        categories,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setOkMsg('Hackathon scoring metrics saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setErr('');
    setOkMsg('');
    setSaving(true);
    try {
      const res = await resetHackathonScoringRubric({
        hackId: hk,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setCategories(cloneEvaluationCategories(res.rubric.categories));
      setOkMsg('Reset to default PR / FE / IN / EB / IP scoring metrics (100 pts).');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Evaluation Metrics">
      <PageTransition keyId="adm-scoring-metrics">
        <div data-section="admin-scoring-metrics-page" className="space-y-5">
          <section
            data-section="scoring-metrics-header"
            className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="m-0 font-heading text-lg font-bold text-ink">
                  Hackathon Scoring Metrics Table
                </h2>
                <p className="mt-1 mb-0 text-sm text-muted">
                  Configure evaluation categories, sub-metrics, and allotted scores used by the jury for each hackathon.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-honey-3 bg-honey-soft px-3 py-1 font-heading text-xs font-extrabold text-honey-dk">
                  Total: {grandTotal} pts
                </span>
                <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-bold text-muted">
                  {currentRubric.source}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {HACKS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHk(h.id)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    hk === h.id
                      ? 'border-honey bg-honey text-navy'
                      : 'border-line bg-bg text-ink hover:bg-honey-soft'
                  }`}
                >
                  {h.en.n}
                </button>
              ))}
            </div>
          </section>

          {err && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
            >
              {err}
            </div>
          )}

          {okMsg && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              {okMsg}
            </div>
          )}

          <section
            data-section="scoring-metrics-table"
            className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-hiive"
          >
            {categories.map((cat, catIdx) => {
              const catTotal =
                Math.round(
                  cat.metrics.reduce((acc, m) => acc + (Number(m.maxScore) || 0), 0) * 10
                ) / 10;
              return (
                <div
                  key={`${cat.code}-${catIdx}`}
                  className="rounded-xl border border-line bg-bg p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        aria-label="Category code"
                        value={cat.code}
                        onChange={(e) => updateCategoryField(catIdx, 'code', e.target.value)}
                        className="w-20 rounded-lg border border-line bg-card px-2.5 py-1.5 font-heading text-xs font-bold text-ink"
                      />
                      <input
                        aria-label="Category name"
                        value={cat.name}
                        onChange={(e) => updateCategoryField(catIdx, 'name', e.target.value)}
                        className="min-w-[220px] rounded-lg border border-line bg-card px-3 py-1.5 font-heading text-sm font-bold text-ink"
                      />
                      <span className="rounded-full border border-honey-3 bg-honey-soft px-2.5 py-0.5 text-xs font-extrabold text-honey-dk">
                        {catTotal} pts
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => addMetric(catIdx)}
                        className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-ink hover:bg-honey-soft"
                      >
                        + Add Metric
                      </button>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCategory(catIdx)}
                          className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-saffron hover:border-saffron"
                        >
                          Remove Category
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-line text-muted">
                          <th className="py-2 pr-3">Key</th>
                          <th className="py-2 pr-3">Evaluation Metric</th>
                          <th className="py-2 pr-3">Allotted Score</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cat.metrics.map((m, mIdx) => (
                          <tr key={`${m.key}-${mIdx}`} className="border-b border-line last:border-b-0">
                            <td className="py-2 pr-3">
                              <input
                                aria-label="Metric key"
                                value={m.key}
                                onChange={(e) =>
                                  updateMetricField(catIdx, mIdx, 'key', e.target.value)
                                }
                                className="w-24 rounded-lg border border-line bg-card px-2 py-1 font-mono text-xs text-ink"
                              />
                            </td>
                            <td className="py-2 pr-3">
                              <input
                                aria-label="Metric description"
                                value={m.label}
                                onChange={(e) =>
                                  updateMetricField(catIdx, mIdx, 'label', e.target.value)
                                }
                                className="w-full min-w-[260px] rounded-lg border border-line bg-card px-2.5 py-1 text-xs text-ink"
                              />
                            </td>
                            <td className="py-2 pr-3">
                              <div className="flex items-center gap-1">
                                <span className="text-muted">/</span>
                                <input
                                  aria-label="Allotted max score"
                                  type="number"
                                  min={0.5}
                                  max={100}
                                  step={0.5}
                                  value={m.maxScore}
                                  onChange={(e) =>
                                    updateMetricField(catIdx, mIdx, 'maxScore', e.target.value)
                                  }
                                  className="w-20 rounded-lg border border-line bg-card px-2 py-1 text-right text-xs font-bold text-ink"
                                />
                              </div>
                            </td>
                            <td className="py-2">
                              {cat.metrics.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeMetric(catIdx, mIdx)}
                                  className="cursor-pointer rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-bold text-saffron hover:border-saffron"
                                >
                                  Remove
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={addCategory}
                className="cursor-pointer rounded-xl border border-line bg-bg px-3.5 py-2 text-xs font-bold text-ink hover:bg-honey-soft"
              >
                + Add Category
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleReset()}
                  className="cursor-pointer rounded-xl border border-line bg-bg px-3.5 py-2 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                >
                  Reset to Default (100 pts)
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-xs font-bold text-navy shadow-sm disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Metrics'}
                </button>
              </div>
            </div>
          </section>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
