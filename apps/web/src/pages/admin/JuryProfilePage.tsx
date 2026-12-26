import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { JURY_REJ, JURY_ST, can, hackEn, type JuryStatus } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { decideJuryMember } from '../../lib/juryAdmin';
import { getJuryOrgTypeLabel } from '../../lib/juryProfile';
import { openStoredMediaFile, resolveDisplayFileName } from '../../lib/mediaFiles';
import { getPortalBasePrefix } from '../../lib/portalRoutes';
import {
  getDomainLabels,
  getExpertiseLabels,
  getLanguageLabels,
  getMentorInitials,
  getModeLabel,
  getQualificationLabel,
  getShortIdLabel,
} from '../../lib/mentorDetails';
import { formatPortalDate } from '../../lib/mentorPortal';

export function JuryProfilePage() {
  const { id = '' } = useParams();
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [rejReason, setRejReason] = useState<string>(JURY_REJ[0]);
  const [rejNote, setRejNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [fileErr, setFileErr] = useState('');
  const [decisionErr, setDecisionErr] = useState('');

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const jury = (adm.juryMembers || []).find((j) => j.id === id);
  const backPath = user ? `${getPortalBasePrefix(user.role)}/jury` : '/admin/jury';

  if (!user || !jury) {
    return (
      <AdminShell title="Jury profile">
        <div className="rounded-2xl border border-line bg-card p-6 shadow-hiive">
          <p className="mt-0 text-sm text-ink">Jury member record was not found.</p>
          <Link
            to={backPath}
            className="inline-flex items-center rounded-xl border border-line bg-bg px-3.5 py-2 text-xs font-bold text-ink no-underline hover:bg-honey-soft"
          >
            ← Back to jury members
          </Link>
        </div>
      </AdminShell>
    );
  }

  const st = JURY_ST[jury.status] || ['Pending', 'soon'];
  const initials = getMentorInitials(jury.name);

  const handleFileOpen = async (path: string) => {
    setFileErr('');
    const result = await openStoredMediaFile(path, 'jury');
    if (!result.ok) {
      setFileErr(result.error);
    }
  };

  const handleDecision = async (status: JuryStatus) => {
    setDecisionErr('');
    setSaving(true);
    try {
      const res = await decideJuryMember({
        jury,
        status,
        reason: status === 'rejected' ? rejReason : undefined,
        note: status === 'rejected' ? rejNote.trim() : undefined,
        actorName: user.name,
        updateAdm,
        logAudit,
      });
      if (!res.ok) {
        setDecisionErr(res.error);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title={`${jury.sal ? `${jury.sal} ` : ''}${jury.name}`}>
      <PageTransition keyId={`jury-profile-${jury.id}`}>
        <div data-section="admin-jury-profile" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to={backPath}
              className="inline-flex items-center rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-bold text-ink no-underline hover:bg-honey-soft"
            >
              ← All jury members
            </Link>
            <div className="flex items-center gap-2">
              {jury.partnerId && (
                <span className="rounded-full border border-line bg-card px-2.5 py-0.5 text-xs font-bold text-muted">
                  Partner
                </span>
              )}
              <span className="font-mono text-xs text-muted">{jury.ref}</span>
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                  jury.status === 'approved'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : jury.status === 'rejected'
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {st[0]}
              </span>
            </div>
          </div>

          {fileErr && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">
              {fileErr}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <section className="rounded-2xl border border-line bg-card p-5 shadow-hiive">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-honey bg-honey-soft font-heading text-lg font-extrabold text-honey-dk">
                    {initials}
                  </div>
                  <div>
                    <h2 className="m-0 font-heading text-xl font-bold text-ink">
                      {jury.sal ? `${jury.sal} ` : ''}
                      {jury.name}
                    </h2>
                    <div className="mt-0.5 text-sm text-muted">
                      {jury.assoc !== 'no'
                        ? [jury.desig, jury.org].filter(Boolean).join(' · ')
                        : jury.free || 'Independent reviewer'}
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      {[jury.city, jury.state].filter(Boolean).join(', ') || 'Location not provided'} ·
                      Applied {formatPortalDate(jury.at)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
                  <div>
                    <span className="block text-xs font-bold text-muted">Email</span>
                    <span className="text-ink">{jury.email}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Mobile</span>
                    <span className="text-ink">{jury.mobile || '—'}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Organisation Type</span>
                    <span className="text-ink">{getJuryOrgTypeLabel(jury)}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Evaluation Mode</span>
                    <span className="text-ink">{getModeLabel(jury.mode)}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Experience</span>
                    <span className="text-ink">{jury.exp ? `${jury.exp} years` : '—'}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Languages</span>
                    <span className="text-ink">{getLanguageLabels(jury.langs)}</span>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-line bg-card p-5 shadow-hiive">
                <h3 className="m-0 mb-3 font-heading text-lg font-bold text-ink">
                  Background, Expertise &amp; Scope
                </h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="block text-xs font-bold text-muted">Hackathons</span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {jury.hacks.map((h) => (
                        <span
                          key={h}
                          className="rounded-full border border-honey-3 bg-honey-soft px-2.5 py-0.5 text-xs font-bold text-honey-dk"
                        >
                          {hackEn(h)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Domains</span>
                    <span className="text-ink">{getDomainLabels(jury.doms)}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Expertise</span>
                    <span className="text-ink">{getExpertiseLabels(jury.areas)}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">
                      Evaluation &amp; Domain Summary
                    </span>
                    <p className="mt-1 mb-0 text-ink">{jury.research || '—'}</p>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">Bio</span>
                    <p className="mt-1 mb-0 text-ink">{jury.bio || '—'}</p>
                  </div>
                  {jury.edu?.length > 0 && (
                    <div>
                      <span className="block text-xs font-bold text-muted">Education</span>
                      <ul className="mt-1 mb-0 list-disc pl-5 text-ink">
                        {jury.edu.map((e, i) => (
                          <li key={i}>
                            {getQualificationLabel(e.deg)} {e.sub ? `in ${e.sub}` : ''} — {e.inst}{' '}
                            {e.year ? `(${e.year})` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            </div>

            <div className="space-y-5">
              <section className="rounded-2xl border border-line bg-card p-5 shadow-hiive">
                <h3 className="m-0 mb-3 font-heading text-lg font-bold text-ink">
                  Verification Documents
                </h3>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg p-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-muted">
                        ID ({getShortIdLabel(jury.idt)})
                      </div>
                      <div className="truncate text-xs text-ink">
                        {resolveDisplayFileName(jury.idf) || 'Missing'}
                      </div>
                    </div>
                    {jury.idf && jury.idf.includes('/') && (
                      <button
                        type="button"
                        onClick={() => void handleFileOpen(jury.idf)}
                        className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-honey-dk"
                      >
                        View
                      </button>
                    )}
                  </div>

                  {jury.cv && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg p-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-muted">CV / Resume</div>
                        <div className="truncate text-xs text-ink">
                          {resolveDisplayFileName(jury.cv)}
                        </div>
                      </div>
                      {jury.cv.includes('/') && (
                        <button
                          type="button"
                          onClick={() => void handleFileOpen(jury.cv)}
                          className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-honey-dk"
                        >
                          View
                        </button>
                      )}
                    </div>
                  )}

                  {jury.noc && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg p-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-muted">NOC Document</div>
                        <div className="truncate text-xs text-ink">
                          {resolveDisplayFileName(jury.noc)}
                        </div>
                      </div>
                      {jury.noc.includes('/') && (
                        <button
                          type="button"
                          onClick={() => void handleFileOpen(jury.noc)}
                          className="cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-honey-dk"
                        >
                          View
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {can('approveJury', user) && (
                <section className="rounded-2xl border border-line bg-card p-5 shadow-hiive">
                  <h3 className="m-0 mb-3 font-heading text-lg font-bold text-ink">
                    Admin Verification Decision
                  </h3>
                  {decisionErr && (
                    <div className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      {decisionErr}
                    </div>
                  )}
                  <div className="space-y-3">
                    {jury.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDecision('approved')}
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2.5 text-sm font-bold text-navy disabled:opacity-50"
                      >
                        <Ic name="check" size={15} /> Approve Jury Member
                      </button>
                    )}
                    {jury.status === 'approved' && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDecision('pending')}
                        className="w-full cursor-pointer rounded-xl border border-line bg-bg px-4 py-2 text-xs font-bold text-ink hover:bg-honey-soft disabled:opacity-50"
                      >
                        Withdraw Approval
                      </button>
                    )}
                    {jury.status !== 'rejected' && (
                      <div className="space-y-2 border-t border-line pt-3">
                        <label className="block text-xs font-bold text-muted">
                          Rejection Reason
                        </label>
                        <select
                          value={rejReason}
                          onChange={(e) => setRejReason(e.target.value)}
                          className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-xs text-ink"
                        >
                          {JURY_REJ.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <textarea
                          rows={2}
                          placeholder="Optional note to applicant..."
                          value={rejNote}
                          onChange={(e) => setRejNote(e.target.value)}
                          className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-xs text-ink"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleDecision('rejected')}
                          className="w-full cursor-pointer rounded-xl border border-line bg-bg px-4 py-2 text-xs font-bold text-saffron hover:border-saffron disabled:opacity-50"
                        >
                          Reject Application
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
