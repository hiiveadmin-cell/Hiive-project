import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { openStoredMediaFile } from '../../lib/mediaFiles';
import { ApplicationMediaSection } from '../../components/ApplicationMediaSection';
import {
  APP_ST,
  CRIT,
  EVAL_ST,
  INELIG_REASONS,
  RECS,
  autoChecks,
  can,
  computeAppScore,
  critTotal,
  getMemberInviteStatus,
  getTeamInviteSummary,
  hackEn,
  isRegistrationComplete,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { MentorTeamDetailView } from '../../components/MentorTeamDetailView';
import { AnimatedBar, PageTransition } from '../../components/MotionPrimitives';
import { getPortalBasePrefix } from '../../lib/portalRoutes';

export function ApplicationDetailPage() {
  const { ref = '' } = useParams();
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);
  const [tab, setTab] = useState<'idea' | 'team' | 'media' | 'mentors' | 'score'>('idea');
  const [ineligReason, setIneligReason] = useState<string>(INELIG_REASONS[0]);
  const [ineligNote, setIneligNote] = useState('');

  // Scoring local state
  const app = adm.apps.find((a) => a.ref === ref);
  const existingScore = user && app ? adm.scores[app.ref]?.[user.id] : undefined;
  const critList = app ? CRIT[app.hack]?.list || [] : [];

  const [scoresMap, setScoresMap] = useState<Record<string, number>>(() => {
    if (existingScore?.c) return { ...existingScore.c };
    const init: Record<string, number> = {};
    critList.forEach(([k]) => {
      init[k] = 7;
    });
    return init;
  });
  const [comment, setComment] = useState(existingScore?.comment || '');
  const [rec, setRec] = useState(existingScore?.rec || RECS[1]);
  const [recuseReason, setRecuseReason] = useState('');

  // Mentor session logging
  const [sDate, setSDate] = useState(new Date().toISOString().slice(0, 10));
  const [sMins, setSMins] = useState(45);
  const [sMode, setSMode] = useState<'online' | 'inperson' | 'phone'>('online');
  const [sNotes, setSNotes] = useState('');
  const [sNext, setSNext] = useState('');
  const [assignMid, setAssignMid] = useState('');
  const [fileErr, setFileErr] = useState('');
  const [screenErr, setScreenErr] = useState('');

  const openStoredFile = async (storagePath: string) => {
    setFileErr('');
    const result = await openStoredMediaFile(storagePath);
    if (!result.ok) {
      setFileErr(result.error);
    }
  };

  if (!user || !app) {
    return (
      <AdminShell title="Application not found">
        <div className="adm-panel">
          <p>Application <code>{ref}</code> was not found.</p>
          <Link to={user ? `${getPortalBasePrefix(user.role)}/applications` : '/admin/login'} className="btn btn-p btn-sm">← Back to applications</Link>
        </div>
      </AdminShell>
    );
  }

  if (user.role === 'mentor') {
    return <MentorTeamDetailView app={app} />;
  }

  const st = APP_ST[app.status] || [app.status, 'mute'];
  const checks = autoChecks(app);
  const inviteSummary = getTeamInviteSummary(app);
  const registrationComplete = isRegistrationComplete(app);
  const scSummary = computeAppScore(app.hack, adm.scores[app.ref]);
  const allAppScores = Object.entries(adm.scores[app.ref] || {});
  const myScore = adm.scores[app.ref]?.[user.id];
  const hiddenForJury = user.role === 'jury' && myScore?.state !== 'submitted';

  const markStatus = async (status: 'eligible' | 'ineligible') => {
    setScreenErr('');
    if (status === 'eligible' && !registrationComplete) {
      setScreenErr('Cannot mark eligible until all added team members accept their invite.');
      return;
    }
    if (hasApiBackend()) {
      const res = await apiFetch(`/admin/apps/${app.ref}/screen`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          reason: status === 'ineligible' ? ineligReason : undefined,
          note: status === 'ineligible' ? ineligNote : 'Verified eligible',
        }),
      });
      if (!res.ok) {
        setScreenErr(res.error || 'Failed to update screening status.');
        return;
      }
    }
    updateAdm((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.ref === app.ref
          ? {
              ...a,
              status,
              screen: {
                by: user.name,
                at: new Date().toLocaleDateString('en-GB'),
                reason: status === 'ineligible' ? ineligReason : undefined,
                note: status === 'ineligible' ? ineligNote : 'Verified eligible',
              },
            }
          : a
      ),
    }));
    logAudit(`Screened ${status}`, `${app.ref} · ${app.team}${status === 'ineligible' ? ` (${ineligReason})` : ''}`);
  };

  const saveScore = (state: 'draft' | 'submitted' | 'recused') => {
    updateAdm((prev) => ({
      ...prev,
      scores: {
        ...prev.scores,
        [app.ref]: {
          ...(prev.scores[app.ref] || {}),
          [user.id]: {
            c: state === 'recused' ? {} : scoresMap,
            comment: state === 'recused' ? recuseReason || 'Conflict of interest declared' : comment,
            rec: state === 'recused' ? 'Hold' : rec,
            coi: state !== 'recused',
            state,
            at: new Date().toLocaleDateString('en-GB'),
            note: state === 'recused' ? recuseReason : undefined,
          },
        },
      },
    }));
    logAudit(
      state === 'submitted' ? 'Submitted jury score' : state === 'recused' ? 'Declared COI recusal' : 'Saved score draft',
      `${app.ref} · ${app.team} (${state === 'recused' ? 'Recused' : `${critTotal(app.hack, scoresMap)}/100`})`
    );
  };

  const assignMentor = () => {
    if (!assignMid) return;
    if ((app.mentors || []).some((m) => m.id === assignMid)) return;
    updateAdm((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.ref === app.ref
          ? {
              ...a,
              mentors: [...(a.mentors || []), { id: assignMid, by: user.name, at: new Date().toLocaleDateString('en-GB') }],
            }
          : a
      ),
    }));
    const mName = adm.mentors.find((m) => m.id === assignMid)?.name || assignMid;
    logAudit('Assigned mentor', `${app.ref} · ${mName}`);
    setAssignMid('');
  };

  const logSession = (e: React.FormEvent) => {
    e.preventDefault();
    const mid = user.mentorId || app.mentors?.[0]?.id || 'mn1';
    updateAdm((prev) => ({
      ...prev,
      sessions: {
        ...prev.sessions,
        [app.ref]: [
          { mid, by: user.name, date: sDate, mins: sMins, mode: sMode, notes: sNotes, next: sNext, at: 'Just now' },
          ...(prev.sessions[app.ref] || []),
        ],
      },
    }));
    logAudit('Logged mentoring session', `${app.ref} · ${sMins} min (${sMode})`);
    setSNotes('');
    setSNext('');
  };

  const approvedMentors = adm.mentors.filter((m) => m.status === 'approved' && m.hacks.includes(app.hack));
  const sessions = adm.sessions[app.ref] || [];
  const canSeePii = can('pii', user);

  return (
    <AdminShell title={`${app.team} · ${app.ref}`}>
      <PageTransition keyId={`app-${app.ref}`}>
        <div className="adm-toolbar">
          <Link to={`${getPortalBasePrefix(user.role)}/applications`} className="btn btn-s btn-sm">← All applications</Link>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className={`pill ${st[1]}`}>{st[0]}</span>
            <span className="muted">{hackEn(app.hack)}</span>
          </div>
        </div>

        <div className="adm-tabs" style={{ marginBottom: 16 }}>
          {(['idea', 'team', 'media', 'mentors', 'score'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={tab === t ? 'on' : ''}
              onClick={() => setTab(t)}
            >
              {t === 'idea'
                ? 'Idea & Screening'
                : t === 'team'
                  ? `Team (${app.members.length})`
                  : t === 'media'
                    ? 'Media, IP & Q&A'
                    : t === 'mentors'
                      ? `Mentors (${app.mentors.length})`
                      : `Jury Evaluation (${scSummary.n})`}
            </button>
          ))}
        </div>

        {tab === 'idea' && (
          <div className="adm-cards">
            <div className="adm-panel">
              <h3>{app.title}</h3>
              <p className="muted">{app.cat} · {app.stage} · {app.dist}, {app.state} ({app.pin})</p>
              <div className="f-fld" style={{ marginTop: 14 }}>
                <label>Problem statement</label>
                <p>{app.prob}</p>
              </div>
              <div className="f-fld">
                <label>Proposed solution</label>
                <p>{app.sol}</p>
              </div>
              <div className="f-fld">
                <label>Technology / Materials</label>
                <p>{app.tech || '—'}</p>
              </div>
            </div>

            <div className="adm-panel">
              <h3>Eligibility Auto-Checks & Screening</h3>
              <div className="adm-checks">
                {checks.map(([lbl, ok, det]) => (
                  <div key={lbl} className={`adm-chk ${ok ? 'ok' : 'bad'}`}>
                    <span>{ok ? '✓' : '✗'} {lbl}</span>
                    <small>{det}</small>
                  </div>
                ))}
              </div>

              {app.screen && (
                <div className="adm-banner warn" style={{ marginTop: 12 }}>
                  Last screening: <strong>{app.status}</strong> by {app.screen.by} ({app.screen.at})
                  {app.screen.reason ? ` — ${app.screen.reason}` : ''}
                </div>
              )}

              {!registrationComplete && (
                <div className="adm-banner warn" style={{ marginTop: 12 }}>
                  {inviteSummary.declined > 0
                    ? `Not Final Submission: ${inviteSummary.declined} invited team member(s) declined.`
                    : `Not Final Submission yet: ${inviteSummary.accepted} of ${inviteSummary.total} team members verified.`}
                </div>
              )}

              {screenErr && (
                <div className="adm-banner err" style={{ marginTop: 10 }}>
                  {screenErr}
                </div>
              )}

              {can('screen', user) && (
                <div style={{ marginTop: 16, borderTop: '1px solid var(--ln)', paddingTop: 14 }}>
                  <div className="hcard-act">
                    <button
                      type="button"
                      className="btn btn-p btn-sm"
                      disabled={!registrationComplete}
                      onClick={() => void markStatus('eligible')}
                    >
                      <Ic name="check" size={14} /> Mark Eligible for Jury
                    </button>
                  </div>
                  <div className="f-grid" style={{ marginTop: 12 }}>
                    <select value={ineligReason} onChange={(e) => setIneligReason(e.target.value)}>
                      {INELIG_REASONS.map((r) => <option key={r}>{r}</option>)}
                    </select>
                    <input
                      placeholder="Optional note..."
                      value={ineligNote}
                      onChange={(e) => setIneligNote(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    style={{ marginTop: 8, color: '#B42318' }}
                    onClick={() => void markStatus('ineligible')}
                  >
                    Mark Ineligible
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div className="adm-panel">
            <h3>
              Team Members{' '}
              <span className={`pill ${registrationComplete ? 'open' : inviteSummary.declined > 0 ? 'bad' : 'soon'}`}>
                {registrationComplete
                  ? `Final Submission (${inviteSummary.accepted}/${inviteSummary.total} verified)`
                  : `Pending verification (${inviteSummary.accepted}/${inviteSummary.total})`}
              </span>{' '}
              {!canSeePii && <span className="pill mute">Personal contact masked for {user.role}</span>}
            </h3>
            {fileErr && <div className="adm-banner err" style={{ marginTop: 10 }}>{fileErr}</div>}
            <div className="adm-table-wrap" style={{ marginTop: 12 }}>
              <table className="adm-table">
                <thead>
                  <tr><th>Name</th><th>Role</th><th>Organisation</th><th>Email / Mobile</th><th>Invite</th><th>Gov ID</th></tr>
                </thead>
                <tbody>
                  {app.members.map((m, i) => {
                    const invSt = getMemberInviteStatus(m, app);
                    return (
                      <tr key={i}>
                        <td><strong>{m.name}</strong> {m.lead ? <span className="pill open">Lead</span> : ''}</td>
                        <td>{m.role}</td>
                        <td>{m.org}</td>
                        <td>
                          {canSeePii ? `${m.email} · ${m.mobile}` : '•••@••• (Masked)'}
                        </td>
                        <td>
                          <span className={`pill ${invSt === 'accepted' ? 'open' : invSt === 'declined' ? 'bad' : 'soon'}`}>
                            {m.lead ? 'Lead · Verified' : invSt === 'accepted' ? 'Verified' : invSt === 'declined' ? 'Declined' : 'Pending'}
                          </span>
                        </td>
                        <td>
                          {m.idt.toUpperCase()} · {m.idf ? 'Uploaded' : 'Missing'}
                          {canSeePii && m.idf && m.idf.includes('/') && (
                            <>
                              {' '}
                              <button
                                type="button"
                                className="btn btn-s btn-sm"
                                onClick={() => void openStoredFile(m.idf)}
                              >
                                View ID
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'media' && <ApplicationMediaSection app={app} />}

        {tab === 'mentors' && (
          <div className="adm-cards">
            <div className="adm-panel">
              <h3>Assigned Mentors</h3>
              {app.mentors.length === 0 ? (
                <p className="muted">No mentor assigned yet.</p>
              ) : (
                app.mentors.map((mr) => {
                  const mObj = adm.mentors.find((x) => x.id === mr.id);
                  return (
                    <div key={mr.id} className="gsec-card" style={{ marginBottom: 10 }}>
                      <strong>{mObj ? `${mObj.sal} ${mObj.name}` : mr.id}</strong>
                      <div className="muted">{mObj?.org} · Assigned by {mr.by} ({mr.at})</div>
                    </div>
                  );
                })
              )}

              {can('assignMentor', user) && (
                <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
                  <select value={assignMid} onChange={(e) => setAssignMid(e.target.value)}>
                    <option value="">Select approved mentor...</option>
                    {approvedMentors.map((m) => (
                      <option key={m.id} value={m.id}>{m.sal} {m.name} ({m.org})</option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-p btn-sm" onClick={assignMentor}>
                    Assign
                  </button>
                </div>
              )}
            </div>

            <div className="adm-panel">
              <h3>Mentoring Sessions & Log</h3>
              {(user.role === 'mentor' || can('assignMentor', user)) && (
                <form onSubmit={logSession} style={{ marginBottom: 16 }}>
                  <div className="f-grid">
                    <div className="f-fld">
                      <label>Date</label>
                      <input type="date" value={sDate} onChange={(e) => setSDate(e.target.value)} />
                    </div>
                    <div className="f-fld">
                      <label>Duration (mins)</label>
                      <input type="number" value={sMins} onChange={(e) => setSMins(Number(e.target.value) || 30)} />
                    </div>
                    <div className="f-fld">
                      <label>Mode</label>
                      <select value={sMode} onChange={(e) => setSMode(e.target.value as 'online' | 'inperson' | 'phone')}>
                        <option value="online">Online</option>
                        <option value="inperson">In person</option>
                        <option value="phone">Phone</option>
                      </select>
                    </div>
                  </div>
                  <div className="f-fld">
                    <label>Progress / Readiness Notes (Green/Amber/Red)</label>
                    <textarea rows={2} required value={sNotes} onChange={(e) => setSNotes(e.target.value)} />
                  </div>
                  <div className="f-fld">
                    <label>Next Action / Certified Testing Plan</label>
                    <input value={sNext} onChange={(e) => setSNext(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-p btn-sm">Log Session</button>
                </form>
              )}

              {sessions.map((s, i) => (
                <div key={i} className="gsec-card" style={{ marginBottom: 8 }}>
                  <strong>{s.date} · {s.mins} mins ({s.mode})</strong>
                  <div className="muted">By {s.by}</div>
                  <p>{s.notes}</p>
                  {s.next && <small>Next: {s.next}</small>}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'score' && (
          <div className="adm-cards">
            {can('score', user) && (EVAL_ST as readonly string[]).includes(app.status) && (
              <div className="adm-panel">
                <h3>Your Evaluation ({CRIT[app.hack]?.src})</h3>
                <div style={{ margin: '12px 0' }}>
                  <strong>Total Weighted Score: {critTotal(app.hack, scoresMap)} / 100</strong>
                  <AnimatedBar value={critTotal(app.hack, scoresMap)} max={100} color="#0A1A33" />
                </div>

                {critList.map(([k, lbl, weight]) => (
                  <div key={k} className="sc-row" style={{ marginBottom: 10 }}>
                    <div className="sc-row-top">
                      <strong>{k}. {lbl} ({weight}%)</strong>
                      <span>{scoresMap[k] ?? 0} / 10</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={scoresMap[k] ?? 7}
                      onChange={(e) => setScoresMap({ ...scoresMap, [k]: Number(e.target.value) })}
                    />
                  </div>
                ))}

                <div className="f-fld">
                  <label>Recommendation</label>
                  <select value={rec} onChange={(e) => setRec(e.target.value)}>
                    {RECS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>

                <div className="f-fld">
                  <label>Per-Criterion & Overall Justification *</label>
                  <textarea
                    rows={3}
                    placeholder="Record evidence, strengths and concerns..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                <div className="hcard-act">
                  <button type="button" className="btn btn-p btn-sm" onClick={() => saveScore('submitted')}>
                    Submit Final Score
                  </button>
                  <button type="button" className="btn btn-s btn-sm" onClick={() => saveScore('draft')}>
                    Save Draft
                  </button>
                </div>

                <div style={{ marginTop: 16, borderTop: '1px solid var(--ln)', paddingTop: 12 }}>
                  <label className="muted" style={{ fontSize: 12 }}>Conflict of Interest? Recuse instead:</label>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <input
                      placeholder="Recusal reason..."
                      value={recuseReason}
                      onChange={(e) => setRecuseReason(e.target.value)}
                    />
                    <button type="button" className="btn btn-s btn-sm" onClick={() => saveScore('recused')}>
                      Declare COI Recusal
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="adm-panel">
              <h3>Jury Evaluations Summary</h3>
              {hiddenForJury ? (
                <div className="adm-banner warn">
                  Blind scoring active: other jury scores and averages remain hidden until you submit your own evaluation.
                </div>
              ) : (
                <>
                  <p>
                    Submitted scores: <strong>{scSummary.n}</strong> · Mean:{' '}
                    <strong>{scSummary.avg ?? '—'}</strong> · Spread: <strong>{scSummary.spread}</strong>
                  </p>
                  {scSummary.spread >= 20 && (
                    <div className="adm-banner warn">
                      Wide jury spread ({scSummary.spread} points) — review individual notes before shortlisting.
                    </div>
                  )}
                  <div style={{ marginTop: 12 }}>
                    {allAppScores.map(([uid, sc]) => {
                      const u = adm.users.find((x) => x.id === uid);
                      return (
                        <div key={uid} className="gsec-card" style={{ marginBottom: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{u?.name || uid}</strong>
                            <span className={`pill ${sc.state === 'submitted' ? 'open' : 'soon'}`}>
                              {sc.state === 'recused'
                                ? 'Recused (COI)'
                                : `${critTotal(app.hack, sc.c)}/100 · ${sc.rec}`}
                            </span>
                          </div>
                          <p style={{ marginTop: 6, fontSize: 13 }}>{sc.comment}</p>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </PageTransition>
    </AdminShell>
  );
}
