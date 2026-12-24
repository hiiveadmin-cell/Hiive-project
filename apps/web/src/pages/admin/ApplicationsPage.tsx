import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  APP_ST,
  HACKS,
  can,
  computeAppScore,
  getTeamInviteSummary,
  hackShort,
  inScope,
  isRegistrationComplete,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { Ic } from '../../components/Icons';
import { MentorTeamsView } from '../../components/MentorTeamsView';
import { PageTransition } from '../../components/MotionPrimitives';
import { getPortalBasePrefix } from '../../lib/portalRoutes';

function formatRegistrationDateTime(raw: string): { date: string; time: string } {
  if (!raw) return { date: '—', time: '' };
  const hasTime = raw.includes('T') || /\d{1,2}:\d{2}/.test(raw);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return { date: raw, time: '' };
  }
  return {
    date: parsed.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    }),
    time: hasTime
      ? `${parsed.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Kolkata',
        })} IST`
      : '',
  };
}

export function ApplicationsPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [sp] = useSearchParams();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const [hackF, setHackF] = useState(sp.get('hack') || 'all');
  const [stF, setStF] = useState('all');
  const [catF, setCatF] = useState('all');
  const [q, setQ] = useState('');
  const [screenErr, setScreenErr] = useState('');

  const scoped = useMemo(() => {
    if (!user) return [];
    return adm.apps.filter((a) => {
      if (!inScope(a, user)) return false;
      if (hackF !== 'all' && a.hack !== hackF) return false;
      if (stF !== 'all' && a.status !== stF) return false;
      if (catF !== 'all' && a.cat !== catF) return false;
      if (q.trim()) {
        const s = q.toLowerCase();
        const hit =
          a.ref.toLowerCase().includes(s) ||
          a.team.toLowerCase().includes(s) ||
          a.title.toLowerCase().includes(s) ||
          a.dist.toLowerCase().includes(s);
        if (!hit) return false;
      }
      return true;
    });
  }, [adm.apps, user, hackF, stF, catF, q]);

  if (!user) return null;

  const isJuryHiddenAvg = user.role === 'jury';
  const portalBase = getPortalBasePrefix(user.role);

  const exportCsv = () => {
    const hdr = ['Ref', 'Registered At', 'Hackathon', 'Team', 'Title', 'Category', 'District', 'Status', 'JuryScores', 'AvgScore'];
    const rows = scoped.map((a) => {
      const sc = computeAppScore(a.hack, adm.scores[a.ref], adm.scoringRubrics, adm.users);
      const dt = formatRegistrationDateTime(a.submitted);
      const regAt = dt.time ? `${dt.date} ${dt.time}` : dt.date;
      return [
        a.ref,
        regAt,
        hackShort(a.hack),
        a.team,
        a.title,
        a.cat,
        a.dist,
        a.status,
        sc.n,
        sc.avg ?? '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    const blob = new Blob([[hdr.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'hiive-applications.csv';
    link.click();
    logAudit('Exported applications CSV', `${scoped.length} rows`);
  };

  const bulkApproveSubmitted = async () => {
    setScreenErr('');
    const submittedRefs = scoped
      .filter((a) => a.status === 'submitted' && isRegistrationComplete(a))
      .map((a) => a.ref);
    if (!submittedRefs.length) {
      setScreenErr('No submitted applications have complete team member invite acceptance yet.');
      return;
    }
    if (hasApiBackend()) {
      const res = await apiFetch('/admin/apps/bulk-screen', {
        method: 'POST',
        body: JSON.stringify({ refs: submittedRefs, status: 'eligible', note: 'Bulk screened eligible' }),
      });
      if (!res.ok) {
        setScreenErr(res.error || 'Bulk screening failed.');
        return;
      }
    }
    updateAdm((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        submittedRefs.includes(a.ref)
          ? {
              ...a,
              status: 'eligible',
              screen: { by: user.name, at: new Date().toLocaleDateString('en-GB'), note: 'Bulk screened eligible' },
            }
          : a
      ),
    }));
    logAudit('Bulk screened eligible', `${submittedRefs.length} applications (${submittedRefs.join(', ')})`);
  };

  return (
    <AdminShell title={user.role === 'mentor' ? 'My teams' : user.role === 'jury' ? 'Teams' : 'Applications'}>
      {user.role === 'mentor' ? (
        <MentorTeamsView scopedApps={scoped} />
      ) : (
      <PageTransition keyId="adm-apps">
        <div className="adm-toolbar">
          <div className="adm-filters">
            <select value={hackF} onChange={(e) => setHackF(e.target.value)}>
              <option value="all">All hackathons</option>
              {HACKS.map((h) => (
                <option key={h.id} value={h.id}>{hackShort(h.id)}</option>
              ))}
            </select>
            <select value={stF} onChange={(e) => setStF(e.target.value)}>
              <option value="all">All statuses</option>
              {Object.entries(APP_ST).map(([k, [lbl]]) => (
                <option key={k} value={k}>{lbl}</option>
              ))}
            </select>
            <select value={catF} onChange={(e) => setCatF(e.target.value)}>
              <option value="all">All categories</option>
              <option>Startup</option>
              <option>Researcher / Scientist</option>
              <option>Student team</option>
              <option>MSME</option>
              <option>Open category</option>
            </select>
            <input
              type="search"
              placeholder="Search team, ref, district..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <div className="hcard-act">
            {can('screen', user) && scoped.some((a) => a.status === 'submitted' && isRegistrationComplete(a)) && (
              <button type="button" className="btn btn-p btn-sm" onClick={() => void bulkApproveSubmitted()}>
                Mark awaiting eligible ({scoped.filter((a) => a.status === 'submitted' && isRegistrationComplete(a)).length})
              </button>
            )}
            {can('export', user) && (
              <button type="button" className="btn btn-s btn-sm" onClick={exportCsv}>
                <Ic name="download" size={14} /> Export CSV
              </button>
            )}
          </div>
        </div>

        {screenErr && <div className="adm-banner err" style={{ marginBottom: 12 }}>{screenErr}</div>}

        <div className="adm-panel">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Registered</th>
                  <th>Team & Idea</th>
                  <th>Hackathon</th>
                  <th>Category</th>
                  <th>District</th>
                  <th>Status</th>
                  <th>Jury / Avg</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {scoped.map((a) => {
                  const st = APP_ST[a.status] || [a.status, 'mute'];
                  const sc = computeAppScore(a.hack, adm.scores[a.ref], adm.scoringRubrics, adm.users);
                  const myScore = adm.scores[a.ref]?.[user.id];
                  const showAvg = !isJuryHiddenAvg || myScore?.state === 'submitted';
                  const regAt = formatRegistrationDateTime(a.submitted);
                  const inv = getTeamInviteSummary(a);

                  return (
                    <tr key={a.ref}>
                      <td><code>{a.ref}</code></td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div>{regAt.date}</div>
                        {regAt.time && <div className="muted" style={{ fontSize: 12 }}>{regAt.time}</div>}
                      </td>
                      <td>
                        <strong>{a.team}</strong>
                        <div className="muted" style={{ fontSize: 12.5 }}>{a.title}</div>
                      </td>
                      <td>{hackShort(a.hack)}</td>
                      <td>{a.cat}</td>
                      <td>{a.dist}</td>
                      <td>
                        <span className={`pill ${st[1]}`}>{st[0]}</span>
                        {(a.members.length > 1 || inv.status !== 'complete') && (
                          <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                            {inv.status === 'complete'
                              ? 'Final Submission'
                              : inv.status === 'declined'
                                ? 'Verification declined'
                                : `Pending verification (${inv.accepted}/${inv.total})`}
                          </div>
                        )}
                      </td>
                      <td>
                        {showAvg && sc.adminOverride ? (
                          <>
                            <span className="pill win">Final {sc.avg} (Admin)</span>
                            {sc.juryCount > 0 && (
                              <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                                {sc.juryCount} jury listed
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            {sc.n} scored
                            {showAvg && sc.avg !== null
                              ? ` · Avg ${sc.avg}`
                              : isJuryHiddenAvg
                                ? ' · Avg hidden'
                                : ''}
                          </>
                        )}
                      </td>
                      <td>
                        <Link
                          to={`${portalBase}/${user.role === 'jury' ? 'teams' : 'applications'}/${a.ref}`}
                          className="btn btn-s btn-sm"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {scoped.length === 0 && (
                  <tr>
                    <td colSpan={9} className="muted" style={{ textAlign: 'center', padding: 24 }}>
                      {user.role === 'jury'
                        ? 'No teams match the selected filters.'
                        : 'No applications match the selected filters.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </PageTransition>
      )}
    </AdminShell>
  );
}
