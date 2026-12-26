import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MN_REJ, MN_ST, can, hackShort, mentorCapacity } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { getPortalBasePrefix } from '../../lib/portalRoutes';

export function MentorsPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [stF, setStF] = useState('all');
  const [rejReason, setRejReason] = useState(MN_REJ[0]);

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  if (!user) return null;

  const list = adm.mentors.filter((m) => stF === 'all' || m.status === stF);
  const portalBase = getPortalBasePrefix(user.role);

  const decideMentor = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
    const mObj = adm.mentors.find((m) => m.id === id);
    const action = status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'withdraw';

    if (hasApiBackend()) {
      await apiFetch(`/admin/mentors/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          ...(status === 'rejected' ? { reason: rejReason } : {}),
        }),
      });
    }

    updateAdm((prev) => ({
      ...prev,
      mentors: prev.mentors.map((m) =>
        m.id === id
          ? {
              ...m,
              status,
              decided: {
                by: user.name,
                at: new Date().toLocaleDateString('en-GB'),
                reason: status === 'rejected' ? rejReason : undefined,
              },
            }
          : m
      ),
      users:
        status === 'approved' && mObj
          ? prev.users.map((u) =>
              u.role === 'mentor' &&
              (u.mentorId === id ||
                u.email.trim().toLowerCase() === mObj.email.trim().toLowerCase())
                ? { ...u, mentorId: id, active: true, hacks: [...mObj.hacks] }
                : u
            )
          : prev.users,
    }));
    logAudit(`Mentor ${status}`, `${mObj?.ref || id} · ${mObj?.name || ''}`);
  };

  const removeMentor = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${name}?`)) return;

    if (hasApiBackend()) {
      try {
        await apiFetch(`/admin/mentors/${id}`, { method: 'DELETE' });
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Failed to delete mentor');
        return;
      }
    }

    updateAdm((prev) => ({
      ...prev,
      mentors: prev.mentors.filter((m) => m.id !== id),
    }));
    logAudit('Mentor removed', `${id} · ${name}`);
  };

  const assignedCount = (mid: string) =>
    adm.apps.filter((a) => (a.mentors || []).some((x) => x.id === mid)).length;

  return (
    <AdminShell title="Mentors">
      <PageTransition keyId="adm-mentors">
        <div className="adm-toolbar">
          <div className="ev-chips">
            {[
              ['all', 'All mentors'],
              ['pending', 'Pending review'],
              ['approved', 'Approved'],
              ['rejected', 'Rejected'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`chip${stF === k ? ' on' : ''}`}
                onClick={() => setStF(k)}
              >
                {lbl}
              </button>
            ))}
          </div>

          {can('approveMentor', user) && (
            <select value={rejReason} onChange={(e) => setRejReason(e.target.value)}>
              {MN_REJ.map((r) => <option key={r}>{r}</option>)}
            </select>
          )}
        </div>

        <div className="adm-panel">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Ref & Mentor</th>
                  <th>Organisation</th>
                  <th>Hackathons</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((m) => {
                  const st = MN_ST[m.status];
                  const assigned = assignedCount(m.id);
                  const cap = mentorCapacity(m.hours);
                  return (
                    <tr key={m.id}>
                      <td>
                        <Link
                          to={`${portalBase}/mentors/${m.id}`}
                          style={{ fontWeight: 700, color: 'var(--navy)', textDecoration: 'none' }}
                        >
                          {m.sal ? `${m.sal} ` : ''}{m.name}
                        </Link>
                        {m.partnerId && (
                          <span className="pill mute" style={{ marginLeft: 6 }}>
                            Partner
                          </span>
                        )}
                        <div className="muted" style={{ fontSize: 12 }}><code>{m.ref}</code> · {m.exp} yrs{m.partnerId ? ' (via partner: ' + m.partnerId + ')' : ''}</div>
                      </td>
                      <td>
                        {m.org || '—'}
                        <div className="muted" style={{ fontSize: 12 }}>{m.desig || m.free || '—'}</div>
                      </td>
                      <td>{m.hacks.length ? m.hacks.map(hackShort).join(', ') : '—'}</td>
                      <td>{assigned} / {cap} teams</td>
                      <td><span className={`pill ${st[1]}`}>{st[0]}</span></td>
                      <td>
                        <div className="hcard-act">
                          <Link to={`${portalBase}/mentors/${m.id}`} className="btn btn-s btn-sm">
                            Open
                          </Link>
                          {can('approveMentor', user) && (
                            <>
                              {m.status !== 'approved' && (
                                <button
                                  type="button"
                                  className="btn btn-p btn-sm"
                                  onClick={() => decideMentor(m.id, 'approved')}
                                >
                                  <Ic name="check" size={14} /> Approve
                                </button>
                              )}
                              {m.status === 'pending' && (
                                <button
                                  type="button"
                                  className="btn btn-s btn-sm"
                                  onClick={() => decideMentor(m.id, 'rejected')}
                                >
                                  Reject
                                </button>
                              )}
                              {m.status === 'approved' && (
                                <button
                                  type="button"
                                  className="btn btn-s btn-sm"
                                  onClick={() => decideMentor(m.id, 'pending')}
                                >
                                  Withdraw approval
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-s btn-sm"
                                style={{ color: '#C0262D' }}
                                onClick={() => removeMentor(m.id, m.name)}
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {list.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 24 }}>
                      No mentors match the selected filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
