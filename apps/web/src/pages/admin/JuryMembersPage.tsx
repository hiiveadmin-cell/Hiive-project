import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { JURY_REJ, JURY_ST, can, hackShort, type JuryMemberRecord, type JuryStatus } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { decideJuryMember } from '../../lib/juryAdmin';

export function JuryMembersPage() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [stF, setStF] = useState('all');
  const [rejReason, setRejReason] = useState<string>(JURY_REJ[0]);
  const [busyId, setBusyId] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  if (!user) return null;

  const juryList = adm.juryMembers || [];
  const list = juryList.filter((j) => stF === 'all' || j.status === stF);

  const handleDecision = async (jury: JuryMemberRecord, status: JuryStatus) => {
    setErr('');
    setBusyId(jury.id);
    try {
      const res = await decideJuryMember({
        jury,
        status,
        reason: status === 'rejected' ? rejReason : undefined,
        actorName: user.name,
        updateAdm,
        logAudit,
      });
      if (!res.ok) {
        setErr(res.error);
      }
    } finally {
      setBusyId('');
    }
  };

  return (
    <AdminShell title="Jury Members">
      <PageTransition keyId="adm-jury">
        <div data-section="admin-jury-directory" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                ['all', `All (${juryList.length})`],
                ['pending', `Pending review (${juryList.filter((j) => j.status === 'pending').length})`],
                ['approved', `Approved (${juryList.filter((j) => j.status === 'approved').length})`],
                ['rejected', `Rejected (${juryList.filter((j) => j.status === 'rejected').length})`],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStF(k)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    stF === k
                      ? 'border-honey bg-honey text-navy'
                      : 'border-line bg-card text-ink hover:bg-honey-soft'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {can('approveJury', user) && (
              <select
                aria-label="Rejection reason"
                value={rejReason}
                onChange={(e) => setRejReason(e.target.value)}
                className="rounded-xl border border-line bg-card px-3 py-2 text-xs font-semibold text-ink focus:border-honey focus:outline-none"
              >
                {JURY_REJ.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}
          </div>

          {err && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700"
            >
              {err}
            </div>
          )}

          <div className="rounded-2xl border border-line bg-card p-4 shadow-hiive">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase text-muted">
                    <th className="py-2.5 pr-4">Ref &amp; Jury Member</th>
                    <th className="py-2.5 pr-4">Organisation</th>
                    <th className="py-2.5 pr-4">Hackathons</th>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((j) => {
                    const st = JURY_ST[j.status] || ['Pending', 'soon'];
                    const pillCls =
                      j.status === 'approved'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : j.status === 'rejected'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-amber-200 bg-amber-50 text-amber-800';
                    return (
                      <tr key={j.id} className="border-b border-line last:border-b-0">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/admin/jury/${j.id}`}
                            className="font-heading font-bold text-ink no-underline hover:underline"
                          >
                            {j.sal ? `${j.sal} ` : ''}
                            {j.name}
                          </Link>
                          {j.partnerId && (
                            <span className="ml-1.5 inline-block rounded-full border border-line bg-bg px-2 py-0.5 text-[10px] font-bold text-muted">
                              Partner
                            </span>
                          )}
                          <div className="text-xs text-muted">
                            <code>{j.ref}</code> · {j.exp ? `${j.exp} yrs` : '—'}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="text-ink">{j.org || 'Independent'}</div>
                          <div className="text-xs text-muted">{j.desig || j.free || '—'}</div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-ink">
                          {j.hacks.length ? j.hacks.map(hackShort).join(', ') : '—'}
                        </td>
                        <td className="py-3 pr-4 text-xs capitalize text-muted">{j.mode || '—'}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${pillCls}`}
                          >
                            {st[0]}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <Link
                              to={`/admin/jury/${j.id}`}
                              className="inline-flex items-center rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-bold text-ink no-underline hover:bg-honey-soft"
                            >
                              Open
                            </Link>
                            {can('approveJury', user) && (
                              <>
                                {j.status !== 'approved' && (
                                  <button
                                    type="button"
                                    disabled={busyId === j.id}
                                    onClick={() => void handleDecision(j, 'approved')}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-honey bg-gradient-to-br from-honey-2 to-honey px-2.5 py-1 text-xs font-bold text-navy disabled:opacity-50"
                                  >
                                    <Ic name="check" size={13} /> Approve
                                  </button>
                                )}
                                {j.status === 'pending' && (
                                  <button
                                    type="button"
                                    disabled={busyId === j.id}
                                    onClick={() => void handleDecision(j, 'rejected')}
                                    className="cursor-pointer rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-bold text-saffron hover:border-saffron disabled:opacity-50"
                                  >
                                    Reject
                                  </button>
                                )}
                                {j.status === 'approved' && (
                                  <button
                                    type="button"
                                    disabled={busyId === j.id}
                                    onClick={() => void handleDecision(j, 'pending')}
                                    className="cursor-pointer rounded-lg border border-line bg-bg px-2.5 py-1 text-xs font-bold text-muted hover:text-ink disabled:opacity-50"
                                  >
                                    Withdraw approval
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {list.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-muted">
                        No jury member applications match the selected filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
