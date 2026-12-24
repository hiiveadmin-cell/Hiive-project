import { useState } from 'react';
import {
  ADM_REQ_EVAL,
  HACKS,
  ResultRow,
  can,
  computeAppScore,
  hackEn,
  isEvaluationReadyForShortlist,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { PageTransition } from '../../components/MotionPrimitives';

export function ResultsPage() {
  const { user, adm, updateAdm, logAudit } = useApp();
  const [hk, setHk] = useState(HACKS[0].id);
  const [topN, setTopN] = useState(4);
  const [waitN, setWaitN] = useState(2);
  const [resType, setResType] = useState<'shortlist' | 'final'>('shortlist');

  if (!user) return null;

  const eligApps = adm.apps.filter(
    (a) => a.hack === hk && ['eligible', 'shortlisted', 'waitlisted', 'notselected'].includes(a.status)
  );

  const ranked = eligApps
    .map((a) => {
      const sc = computeAppScore(hk, adm.scores[a.ref], adm.scoringRubrics, adm.users);
      return { app: a, ...sc };
    })
    .filter((x) => isEvaluationReadyForShortlist(x, ADM_REQ_EVAL))
    .sort((a, b) => (b.avg || 0) - (a.avg || 0));

  const underEvaluated = eligApps.filter(
    (a) =>
      !isEvaluationReadyForShortlist(
        computeAppScore(hk, adm.scores[a.ref], adm.scoringRubrics, adm.users),
        ADM_REQ_EVAL
      )
  );
  const currentRes = adm.results[hk];

  const generateDraft = () => {
    const toRow = (x: typeof ranked[number], idx: number): ResultRow => ({
      rank: idx + 1,
      ref: x.app.ref,
      team: x.app.team,
      org: x.app.members[0]?.org || x.app.dist,
      title: x.app.title,
      score: x.avg || 0,
      recog: '',
    });

    const rows = ranked.slice(0, topN).map(toRow);
    const wait = ranked.slice(topN, topN + waitN).map(toRow);

    updateAdm((prev) => ({
      ...prev,
      results: {
        ...prev.results,
        [hk]: {
          status: 'draft',
          cfg: { type: resType, n: topN, wait: waitN, minEval: ADM_REQ_EVAL },
          rows,
          wait,
          at: new Date().toLocaleDateString('en-GB'),
          by: user.name,
        },
      },
    }));
    logAudit('Generated results draft', `${hackEn(hk)} · Top ${rows.length}, Waitlist ${wait.length}`);
  };

  const publishResults = () => {
    if (!currentRes) return;
    if (hasApiBackend()) {
      void apiFetch(`/admin/results/${hk}/publish`, { method: 'POST' });
    }
    const winRefs = new Set(currentRes.rows.map((r) => r.ref));
    const waitRefs = new Set(currentRes.wait.map((r) => r.ref));

    updateAdm((prev) => ({
      ...prev,
      results: {
        ...prev.results,
        [hk]: {
          ...currentRes,
          status: 'published',
          pubAt: new Date().toLocaleDateString('en-GB'),
          pubBy: user.name,
        },
      },
      apps: prev.apps.map((a) => {
        if (a.hack !== hk) return a;
        if (winRefs.has(a.ref)) return { ...a, status: 'shortlisted' };
        if (waitRefs.has(a.ref)) return { ...a, status: 'waitlisted' };
        if (a.status === 'eligible') return { ...a, status: 'notselected' };
        return a;
      }),
    }));
    logAudit('Published hackathon results', `${hackEn(hk)} · ${currentRes.rows.length} shortlisted`);
  };

  const withdrawResults = () => {
    if (!currentRes) return;
    updateAdm((prev) => ({
      ...prev,
      results: {
        ...prev.results,
        [hk]: { ...currentRes, status: 'draft' },
      },
      apps: prev.apps.map((a) =>
        a.hack === hk && ['shortlisted', 'waitlisted', 'notselected'].includes(a.status)
          ? { ...a, status: 'eligible' }
          : a
      ),
    }));
    logAudit('Withdrew published results', `${hackEn(hk)} reverted to draft (Superadmin action)`);
  };

  return (
    <AdminShell title="Shortlist & results">
      <PageTransition keyId="adm-results">
        <div className="ev-chips" style={{ marginBottom: 16 }}>
          {HACKS.map((h) => (
            <button
              key={h.id}
              type="button"
              className={`chip${hk === h.id ? ' on' : ''}`}
              onClick={() => setHk(h.id)}
            >
              {h.en.n}
            </button>
          ))}
        </div>

        {underEvaluated.length > 0 && (
          <div className="adm-banner warn" style={{ marginBottom: 16 }}>
            <Ic name="shield" size={16} />{' '}
            <strong>{underEvaluated.length} eligible teams</strong> still have fewer than {ADM_REQ_EVAL} jury
            scores and are excluded from automated ranking until evaluated.
          </div>
        )}

        <div className="adm-cards">
          <div className="adm-panel">
            <h3>Ranking Leaderboard ({ranked.length} qualified teams)</h3>
            {can('shortlist', user) && (
              <div className="f-grid" style={{ margin: '12px 0' }}>
                <div className="f-fld">
                  <label>Result Stage</label>
                  <select value={resType} onChange={(e) => setResType(e.target.value as 'shortlist' | 'final')}>
                    <option value="shortlist">Shortlist</option>
                    <option value="final">Final Winners</option>
                  </select>
                </div>
                <div className="f-fld">
                  <label>Select Top N</label>
                  <input type="number" min={1} max={20} value={topN} onChange={(e) => setTopN(Number(e.target.value) || 4)} />
                </div>
                <div className="f-fld">
                  <label>Waitlist</label>
                  <input type="number" min={0} max={10} value={waitN} onChange={(e) => setWaitN(Number(e.target.value) || 0)} />
                </div>
              </div>
            )}

            {can('shortlist', user) && (
              <button type="button" className="btn btn-p btn-sm" onClick={generateDraft}>
                Generate Shortlist Draft
              </button>
            )}

            <table className="adm-table" style={{ marginTop: 14 }}>
              <thead>
                <tr><th>#</th><th>Team</th><th>Scores</th><th>Spread</th><th>Mean</th></tr>
              </thead>
              <tbody>
                {ranked.map((r, i) => (
                  <tr key={r.app.ref}>
                    <td>{i + 1}</td>
                    <td><strong>{r.app.team}</strong><div className="muted" style={{ fontSize: 12 }}>{r.app.ref}</div></td>
                    <td>
                      {r.adminOverride ? (
                        <>
                          <span className="pill win">Admin final</span>
                          {r.juryCount > 0 && (
                            <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                              {r.juryCount} jury listed
                            </div>
                          )}
                        </>
                      ) : (
                        r.n
                      )}
                    </td>
                    <td>{r.spread >= 20 ? <span className="pill soon">{r.spread}</span> : r.spread}</td>
                    <td><strong>{r.avg}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="adm-panel">
            <div className="adm-hcard-top">
              <h3>Result Document</h3>
              <span className={`pill ${currentRes?.status === 'published' ? 'open' : 'mute'}`}>
                {currentRes ? currentRes.status : 'Not generated'}
              </span>
            </div>

            {!currentRes ? (
              <p className="muted">Generate a draft on the left to review shortlist and waitlist rows before publishing.</p>
            ) : (
              <>
                <p className="muted">Drafted {currentRes.at} by {currentRes.by}</p>
                <table className="adm-table" style={{ marginTop: 10 }}>
                  <thead><tr><th>Rank</th><th>Team</th><th>Score</th></tr></thead>
                  <tbody>
                    {currentRes.rows.map((r) => (
                      <tr key={r.ref}>
                        <td>#{r.rank}</td>
                        <td><strong>{r.team}</strong> ({r.org})</td>
                        <td><strong>{r.score}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {currentRes.wait.length > 0 && (
                  <p className="muted" style={{ marginTop: 10 }}>
                    Waitlist: {currentRes.wait.map((w) => w.team).join(', ')}
                  </p>
                )}

                <div className="hcard-act" style={{ marginTop: 16 }}>
                  {can('publish', user) && currentRes.status === 'draft' && (
                    <button type="button" className="btn btn-p btn-sm" onClick={publishResults}>
                      <Ic name="check" size={14} /> Release & Publish Results
                    </button>
                  )}
                  {can('unpublish', user) && currentRes.status === 'published' && (
                    <button
                      type="button"
                      className="btn btn-s btn-sm"
                      style={{ color: '#B42318' }}
                      onClick={withdrawResults}
                    >
                      Withdraw Released Result (Superadmin)
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
