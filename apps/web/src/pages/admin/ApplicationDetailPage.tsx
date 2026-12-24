import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { LOGIN_PATH } from '../../lib/authPaths';
import { openStoredMediaFile } from '../../lib/mediaFiles';
import { ApplicationMediaSection } from '../../components/ApplicationMediaSection';
import { ApplicationMentorsSection } from '../../components/ApplicationMentorsSection';
import { ApplicationScoreSection } from '../../components/ApplicationScoreSection';
import {
  APP_ST,
  INELIG_REASONS,
  autoChecks,
  can,
  computeAppScore,
  getMemberInviteStatus,
  getTeamInviteSummary,
  hackEn,
  isRegistrationComplete,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { JuryTeamDetailView } from '../../components/JuryTeamDetailView';
import { MentorTeamDetailView } from '../../components/MentorTeamDetailView';
import { PageTransition } from '../../components/MotionPrimitives';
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

  const app = adm.apps.find((a) => a.ref === ref);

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
    const isJury = user?.role === 'jury';
    return (
      <AdminShell title={isJury ? 'Team not found' : 'Application not found'}>
        <div className="adm-panel">
          <p>{isJury ? 'Team' : 'Application'} <code>{ref}</code> was not found.</p>
          <Link
            to={user ? `${getPortalBasePrefix(user.role)}/${isJury ? 'teams' : 'applications'}` : LOGIN_PATH}
            className="btn btn-p btn-sm"
          >
            ← Back to {isJury ? 'teams' : 'applications'}
          </Link>
        </div>
      </AdminShell>
    );
  }

  if (user.role === 'mentor') {
    return <MentorTeamDetailView app={app} />;
  }

  if (user.role === 'jury') {
    return <JuryTeamDetailView app={app} />;
  }

  const st = APP_ST[app.status] || [app.status, 'mute'];
  const checks = autoChecks(app);
  const inviteSummary = getTeamInviteSummary(app);
  const registrationComplete = isRegistrationComplete(app);
  const scSummary = computeAppScore(
    app.hack,
    adm.scores[app.ref],
    adm.scoringRubrics,
    adm.users
  );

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

        {tab === 'mentors' && <ApplicationMentorsSection app={app} />}

        {tab === 'score' && <ApplicationScoreSection app={app} />}
      </PageTransition>
    </AdminShell>
  );
}
