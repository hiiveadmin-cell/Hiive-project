import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QUESTIONS,
  autoChecks,
  calculateCategoryScore,
  computeAppScore,
  critTotal,
  hackEn,
  hasRubricMetricKeys,
  isAdminEvaluatorScore,
  mergeSessionsWithAutoMeetings,
  resolveHackathonRubric,
  type ApplicationRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { AdminShell } from '../pages/admin/AdminShell';
import { Ic } from './Icons';
import { PageTransition } from './MotionPrimitives';
import { JuryTeamMediaCard } from './JuryTeamMediaCard';
import { JuryScorecardSidebar } from './JuryScorecardSidebar';
import {
  PROGRESS_RATINGS,
  formatPortalDate,
  getSessionRatingKey,
  getTeamStatusDisplay,
  loadSessionRatings,
  loadTestingBooking,
} from '../lib/mentorPortal';
import {
  getJuryNavigationTeams,
  hasDuplicateRegistration,
  resolveScreenActorName,
} from '../lib/juryTeamEvaluation';
import { openStoredMediaFile, resolveDisplayFileName } from '../lib/mediaFiles';

function formatPrevTypeLabel(cvt?: string): string {
  if (!cvt) return 'Document';
  return cvt.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

export function JuryTeamDetailView({ app }: { app: ApplicationRecord }) {
  const { user, adm } = useApp();
  const [fileErr, setFileErr] = useState('');

  if (!user) return null;

  const navTeams = getJuryNavigationTeams(user, adm);
  const currentIdx = navTeams.findIndex((t) => t.ref === app.ref);
  const nextApp =
    currentIdx >= 0 && currentIdx < navTeams.length - 1 ? navTeams[currentIdx + 1] : null;
  const prevApp = currentIdx > 0 ? navTeams[currentIdx - 1] : null;

  const rubric = resolveHackathonRubric(app.hack, adm.scoringRubrics);
  const scSummary = computeAppScore(
    app.hack,
    adm.scores[app.ref],
    adm.scoringRubrics,
    adm.users
  );
  const myScore = adm.scores[app.ref]?.[user.id];
  const hiddenForJury = myScore?.state !== 'submitted' && myScore?.coi !== false;
  const allAppScores = Object.entries(adm.scores[app.ref] || {});
  const adminOverrideActor = scSummary.adminBy
    ? adm.users.find((u) => u.id === scSummary.adminBy)?.name || scSummary.adminBy
    : '';

  const statusDisplay = getTeamStatusDisplay(app.status);
  const hasIp = app.pw?.some((item) => item.type === 'publication');
  const ipStatus = hasIp ? 'IP / Publication filed' : 'No IP filed yet';
  const questions = QUESTIONS[app.hack] || QUESTIONS['biodegradable-packaging'] || [];

  const sessions = mergeSessionsWithAutoMeetings(
    adm.sessions[app.ref] || [],
    (adm.meetings || {})[app.ref] || []
  );
  const ratingsMap = loadSessionRatings();
  const latestSession = sessions[0];
  const latestRatingCode = latestSession
    ? ratingsMap[getSessionRatingKey(app.ref, latestSession.date, latestSession.notes)]
    : undefined;
  const latestRatingLabel = PROGRESS_RATINGS.find((r) => r.value === latestRatingCode)?.label;
  const testingBooking = loadTestingBooking(app.ref);

  const checks = autoChecks(app);
  const isDuplicate = hasDuplicateRegistration(app, adm.apps || []);

  const handleOpenMemberDoc = async (path: string) => {
    setFileErr('');
    const res = await openStoredMediaFile(path, 'submissions');
    if (!res.ok) {
      setFileErr(res.error);
    }
  };

  return (
    <AdminShell title="Team">
      <PageTransition keyId={`jury-team-${app.ref}`}>
        <div data-section="jury-team-detail-view" className="space-y-5">
          <div
            data-section="jury-team-nav"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 text-xs">
              <Link
                to="/jury/teams"
                className="font-semibold text-ink underline hover:text-honey-dk"
              >
                ← All teams
              </Link>
              {currentIdx >= 0 && (
                <span className="text-muted">
                  {currentIdx + 1} of {navTeams.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {prevApp && (
                <Link
                  to={`/jury/teams/${prevApp.ref}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink no-underline shadow-sm hover:bg-honey-soft"
                >
                  ‹ Prev
                </Link>
              )}
              {nextApp && (
                <Link
                  to={`/jury/teams/${nextApp.ref}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-bold text-ink no-underline shadow-sm hover:bg-honey-soft"
                >
                  Next ›
                </Link>
              )}
            </div>
          </div>

          <section
            data-section="jury-team-hero"
            className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
          >
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="font-mono text-xs text-muted">
                  {app.ref} · {hackEn(app.hack)}
                </div>
                <h2 className="mt-1 mb-1 font-heading text-2xl font-extrabold text-ink">
                  {app.team}
                </h2>
                <p className="m-0 text-sm text-muted">{app.title}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                      app.status === 'eligible'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : app.status === 'ineligible'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-line bg-bg text-ink'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {statusDisplay.label}
                  </span>
                  <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-semibold text-ink">
                    {app.cat}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-bg px-3 py-1 text-xs font-semibold text-ink">
                    <Ic name="pin" size={12} />
                    <span>
                      {app.dist}
                      {app.city ? `, ${app.city}` : ''}
                    </span>
                  </span>
                  {app.submitted && (
                    <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-semibold text-muted">
                      Submitted {formatPortalDate(app.submitted)}
                    </span>
                  )}
                  {app.sample && (
                    <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-semibold text-muted">
                      Sample data
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0 rounded-2xl border border-honey-3 bg-honey-soft px-6 py-4 text-center md:min-w-[230px]">
                <div className="font-heading text-3xl font-extrabold text-ink">
                  {hiddenForJury ? '—' : scSummary.avg !== null ? scSummary.avg.toFixed(1) : '—'}
                </div>
                <div className="mt-1 text-xs font-bold text-ink">
                  {!hiddenForJury && scSummary.adminOverride
                    ? 'Final score (Admin)'
                    : 'Average jury score'}
                </div>
                <div className="mt-0.5 text-xs text-muted">
                  {hiddenForJury
                    ? 'Shown after you submit your score'
                    : scSummary.adminOverride
                      ? `Finalized by ${adminOverrideActor} · Jury average excluded`
                      : scSummary.n > 0
                        ? `${scSummary.n} submitted score(s) · spread ${scSummary.spread}`
                        : 'No submitted scores yet'}
                </div>
              </div>
            </div>
          </section>

          <div
            data-section="jury-team-layout"
            className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]"
          >
            <div className="min-w-0 space-y-6">
              <section
                data-section="jury-team-idea"
                className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
              >
                <h3 className="m-0 mb-4 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                  <Ic name="bulb" size={18} className="text-honey-dk" />
                  <span>Idea</span>
                </h3>

                <div className="grid grid-cols-2 gap-4 border-b border-line pb-4 sm:grid-cols-3 xl:grid-cols-5">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Stage
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">{app.stage || '—'}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Domain
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">{app.dom || '—'}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Technology / Approach
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">{app.tech || '—'}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      IP status
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">{ipStatus}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Prototype building support needed
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">{app.prod || 'No'}</div>
                  </div>
                </div>

                {app.prodDet && (
                  <div className="mt-3 text-xs text-muted">
                    <strong className="text-ink">Support details:</strong> {app.prodDet}
                  </div>
                )}

                {app.pw && app.pw.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-1.5 text-sm font-bold text-ink">Previous work</div>
                    <ul className="m-0 space-y-1.5 pl-5 text-sm text-ink">
                      {app.pw.map((pwItem, idx) => (
                        <li key={idx}>
                          <strong>{pwItem.title}</strong>{' '}
                          <span className="text-muted">
                            {pwItem.type} · {pwItem.year}
                          </span>
                          {pwItem.link && (
                            <>
                              {' '}
                              <a
                                href={
                                  pwItem.link.startsWith('http')
                                    ? pwItem.link
                                    : `https://${pwItem.link}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-honey-dk underline"
                              >
                                Open ↗
                              </a>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {app.prob && (
                  <div className="mt-4">
                    <div className="mb-1 text-sm font-bold text-ink">Problem statement</div>
                    <p className="m-0 text-sm leading-relaxed text-ink">{app.prob}</p>
                  </div>
                )}

                <div className="mt-4">
                  <div className="mb-1 text-sm font-bold text-ink">Proposed solution</div>
                  <p className="m-0 text-sm leading-relaxed text-ink">{app.sol || '—'}</p>
                </div>
              </section>

              <section
                data-section="jury-team-members"
                className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
              >
                <h3 className="m-0 mb-4 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                  <Ic name="users" size={18} className="text-honey-dk" />
                  <span>Team ({app.members.length})</span>
                </h3>

                {fileErr && (
                  <div
                    role="alert"
                    className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                  >
                    {fileErr}
                  </div>
                )}

                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-honey-soft text-[11px] font-bold uppercase tracking-wide text-ink">
                        <th className="px-4 py-3">Member</th>
                        <th className="px-4 py-3">Institution</th>
                        <th className="px-4 py-3">Previous work / LinkedIn</th>
                        <th className="px-4 py-3">ID proof</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-card">
                      {app.members.map((m, idx) => (
                        <tr key={`${m.name}-${idx}`}>
                          <td className="px-4 py-3 align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <strong className="text-ink">{m.name}</strong>
                              {m.lead && (
                                <span className="rounded-full border border-honey-3 bg-honey-soft px-2 py-0.5 text-[11px] font-bold text-honey-dk">
                                  Lead
                                </span>
                              )}
                            </div>
                            {m.role && <div className="mt-0.5 text-xs text-muted">{m.role}</div>}
                          </td>
                          <td className="px-4 py-3 align-top text-ink">{m.org || '—'}</td>
                          <td className="px-4 py-3 align-top text-xs">
                            <div className="space-y-1">
                              {m.cv ? (
                                <>
                                  <div className="text-muted">{formatPrevTypeLabel(m.cvt)}</div>
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenMemberDoc(m.cv)}
                                    className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold text-ink underline hover:text-honey-dk"
                                  >
                                    <Ic name="file" size={12} />
                                    <span>{resolveDisplayFileName(m.cv)}</span>
                                  </button>
                                </>
                              ) : m.cvt ? (
                                <div className="text-muted">{formatPrevTypeLabel(m.cvt)}</div>
                              ) : null}
                              {m.li && (
                                <div>
                                  <a
                                    href={m.li.startsWith('http') ? m.li : `https://${m.li}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-ink underline hover:text-honey-dk"
                                  >
                                    LinkedIn ↗
                                  </a>
                                </div>
                              )}
                              {!m.cv && !m.cvt && !m.li && <span className="text-muted">—</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3 align-top text-xs font-bold">
                            {m.idf ? (
                              <span className="text-emerald-700">On file</span>
                            ) : (
                              <span className="text-muted">Missing</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="mt-3 mb-0 flex items-center gap-1.5 text-xs text-muted">
                  <Ic name="shield" size={14} />
                  <span>Contact details and ID documents are restricted to HiiVE admins.</span>
                </p>
              </section>

              <JuryTeamMediaCard app={app} />

              <section
                data-section="jury-team-answers"
                className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
              >
                <h3 className="m-0 mb-4 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                  <Ic name="msg" size={18} className="text-honey-dk" />
                  <span>Answers to the questions</span>
                </h3>

                <div className="space-y-4">
                  {(app.answers || []).map((ans, idx) => (
                    <div key={idx}>
                      <div className="text-sm font-bold text-ink">
                        {idx + 1}. {questions[idx]?.[0] || `Question ${idx + 1}`}
                      </div>
                      <p className="mt-1 mb-0 text-sm leading-relaxed text-ink">
                        {ans || '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section
                data-section="jury-team-mentors"
                className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
              >
                <h3 className="m-0 mb-4 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                  <Ic name="users" size={18} className="text-honey-dk" />
                  <span>Mentors</span>
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Team&apos;s choice
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">
                      {app.mentorMode === 'choose'
                        ? 'Team preference'
                        : 'Not offered — allocated by HiiVE'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Assigned
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">
                      {app.mentors.length} of up to 3
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Sessions logged
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">{sessions.length}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Latest rating
                    </div>
                    <div className="mt-1 text-sm font-bold text-ink">
                      {latestRatingLabel || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">
                      Certified testing
                    </div>
                    <div className="mt-1">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          testingBooking
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-honey-3 bg-honey-soft text-honey-dk'
                        }`}
                      >
                        {testingBooking ? `Booked · ${testingBooking.lab}` : 'Not booked yet'}
                      </span>
                    </div>
                  </div>
                </div>

                {(app.mentors || []).length === 0 ? (
                  <p className="mt-3 mb-0 text-sm text-muted">No mentor assigned yet.</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(app.mentors || []).map((refItem) => {
                      const m = adm.mentors.find((x) => x.id === refItem.id);
                      return (
                        <span
                          key={refItem.id}
                          className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-semibold text-ink"
                        >
                          {m ? `${m.sal ? `${m.sal} ` : ''}${m.name}` : refItem.id}
                        </span>
                      );
                    })}
                  </div>
                )}
              </section>

              <section
                data-section="jury-team-eligibility"
                className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
              >
                <h3 className="m-0 mb-4 flex items-center gap-2 font-heading text-lg font-bold text-ink">
                  <Ic name="shield" size={18} className="text-honey-dk" />
                  <span>Eligibility</span>
                </h3>

                <div className="divide-y divide-line">
                  {checks.map(([label, ok, detail]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-4 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2.5 font-medium text-ink">
                        <span className={ok ? 'text-emerald-700' : 'text-saffron'}>
                          {ok ? '✓' : '✗'}
                        </span>
                        <span>{label}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted">{detail}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
                    <span className="flex items-center gap-2.5 font-medium text-ink">
                      <span className={!isDuplicate ? 'text-emerald-700' : 'text-saffron'}>
                        {!isDuplicate ? '✓' : '✗'}
                      </span>
                      <span>No duplicate registration</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {isDuplicate
                        ? 'Shares lead email or mobile'
                        : 'No matching email or mobile'}
                    </span>
                  </div>
                </div>

                {app.screen && (
                  <div className="mt-4 rounded-xl border border-line bg-bg px-4 py-3 text-xs text-muted">
                    Marked <strong className="text-ink">{app.status}</strong> by{' '}
                    {resolveScreenActorName(app.screen.by, adm)} on{' '}
                    {formatPortalDate(app.screen.at)}
                    {app.screen.reason ? ` — ${app.screen.reason}` : ''}
                  </div>
                )}
              </section>

              {!hiddenForJury && allAppScores.length > 0 && (
                <section
                  data-section="jury-team-peer-summary"
                  className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 font-heading text-lg font-bold text-ink">
                      Submitted Evaluations ({scSummary.n})
                    </h3>
                    <span className="text-xs font-bold text-muted">
                      {scSummary.adminOverride
                        ? `Final (Admin): ${scSummary.avg?.toFixed(1)}`
                        : `Mean: ${scSummary.avg ?? '—'} · Spread: ${scSummary.spread}`}
                    </span>
                  </div>
                  {scSummary.adminOverride && (
                    <div className="mb-3 rounded-xl border border-honey-3 bg-honey-soft px-3.5 py-2.5 text-xs font-semibold text-ink">
                      Admin final score ({scSummary.avg?.toFixed(1)}) is active. Jury scores remain
                      listed below for reference only and are not averaged.
                    </div>
                  )}
                  <div className="space-y-3">
                    {allAppScores.map(([uid, sc]) => {
                      const evaluator = adm.users.find((u) => u.id === uid);
                      const total = critTotal(app.hack, sc.c, adm.scoringRubrics);
                      const usesRubric = hasRubricMetricKeys(rubric, sc.c);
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
                            <div className="flex flex-wrap items-center gap-1.5">
                              <strong className="text-ink">{evaluator?.name || uid}</strong>
                              {isAdminEntry && (
                                <span className="rounded-full border border-navy bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                                  Admin Final Score
                                </span>
                              )}
                              {scSummary.adminOverride && !isAdminEntry && sc.state === 'submitted' && (
                                <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[10px] font-semibold text-muted">
                                  Listed · Not counted
                                </span>
                              )}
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
                                : `${total} / ${rubric.totalMaxScore}${sc.rec ? ` · ${sc.rec}` : ''}`}
                            </span>
                          </div>
                          {sc.state !== 'recused' && usesRubric && (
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
                          {sc.comment && <p className="mt-2 mb-0 text-xs text-ink">{sc.comment}</p>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            <div className="lg:sticky lg:top-4">
              <JuryScorecardSidebar app={app} />
            </div>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
