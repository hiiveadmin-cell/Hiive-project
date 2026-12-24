import { Link } from 'react-router-dom';
import {
  APP_ST,
  computeAppScore,
  critTotal,
  findJuryRecordForUser,
  hackEn,
  hackShort,
  isJuryAccountVerified,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';
import { PageTransition } from './MotionPrimitives';
import { getJuryDashboardStats } from '../lib/juryAdmin';

export function JuryDashboardView() {
  const { user, adm } = useApp();
  if (!user) return null;

  const juryRecord = findJuryRecordForUser(user, adm.juryMembers || []);
  const isVerified = isJuryAccountVerified(user, adm.juryMembers || []);
  const stats = getJuryDashboardStats(user, adm);

  const scopeLabel = user.hacks.includes('*')
    ? 'All hackathons'
    : user.hacks.map(hackEn).join(' · ');

  const evalRounds = Object.entries(adm.evals || {}).filter(
    ([hk]) => user.hacks.includes('*') || user.hacks.includes(hk)
  );

  return (
    <PageTransition keyId="jury-dashboard">
      <div data-section="jury-dashboard-view" className="space-y-6">
        <section
          data-section="jury-dashboard-hero"
          className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-honey-3 bg-honey-soft px-3 py-0.5 text-xs font-bold text-honey-dk">
                  Jury Member
                </span>
                <span
                  className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                    isVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {isVerified ? 'Verified Reviewer' : 'Pending Verification'}
                </span>
                {juryRecord?.ref && (
                  <span className="font-mono text-xs text-muted">{juryRecord.ref}</span>
                )}
              </div>
              <h2 className="mt-2 mb-1 font-heading text-xl font-bold text-ink">
                Welcome, {juryRecord?.sal ? `${juryRecord.sal} ` : ''}
                {user.name}
              </h2>
              <p className="m-0 text-sm text-muted">
                Assigned scope: <strong className="text-ink">{scopeLabel}</strong>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/jury/teams"
                className="inline-flex items-center gap-1.5 rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-3.5 py-2 text-xs font-bold text-navy no-underline shadow-sm"
              >
                <Ic name="file" size={14} /> Review Teams
              </Link>
              <Link
                to="/jury/schedule"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-3.5 py-2 text-xs font-bold text-ink no-underline hover:bg-honey-soft"
              >
                <Ic name="calendar" size={14} /> Evaluation Schedule
              </Link>
              <Link
                to="/jury/personal-details"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-3.5 py-2 text-xs font-bold text-ink no-underline hover:bg-honey-soft"
              >
                <Ic name="users" size={14} /> Personal Details
              </Link>
            </div>
          </div>
        </section>

        <section
          data-section="jury-dashboard-kpis"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-line bg-card p-4 shadow-hiive">
            <div className="text-xs font-bold text-muted">Eligible in Scope</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {stats.eligibleApps.length}
            </div>
            <div className="mt-0.5 text-xs text-muted">
              Out of {stats.scopedApps.length} total teams
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4 shadow-hiive">
            <div className="text-xs font-bold text-muted">Scored by You</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {stats.scoredApps.length} / {stats.eligibleApps.length}
            </div>
            <div className="mt-0.5 text-xs text-muted">
              {stats.eligibleApps.length
                ? `${Math.round((stats.scoredApps.length / stats.eligibleApps.length) * 100)}% completed`
                : 'No eligible teams yet'}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4 shadow-hiive">
            <div className="text-xs font-bold text-muted">Pending Your Review</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {stats.pendingApps.length}
            </div>
            <div className="mt-0.5 text-xs text-muted">
              {stats.draftCount > 0 ? `${stats.draftCount} saved as draft` : 'Ready to evaluate'}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4 shadow-hiive">
            <div className="text-xs font-bold text-muted">COI Recused</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {stats.recusedCount}
            </div>
            <div className="mt-0.5 text-xs text-muted">Conflict of interest declarations</div>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section
            data-section="jury-scoring-queue"
            className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="m-0 font-heading text-lg font-bold text-ink">
                Your Scoring Queue
              </h3>
              <Link
                to="/jury/teams"
                className="text-xs font-bold text-honey-dk no-underline hover:underline"
              >
                View all →
              </Link>
            </div>

            {stats.pendingApps.length === 0 ? (
              <p className="m-0 text-sm text-muted">
                You have evaluated every eligible team in your scope.
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.pendingApps.slice(0, 6).map((a) => {
                  const sc = adm.scores[a.ref]?.[user.id];
                  const isDraft = sc?.state === 'draft';
                  return (
                    <Link
                      key={a.ref}
                      to={`/jury/teams/${a.ref}`}
                      className="block rounded-xl border border-line bg-bg p-3 no-underline transition-colors hover:border-honey hover:bg-honey-soft"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="font-heading text-sm font-bold text-ink">
                          {a.team}
                        </strong>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                            isDraft
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-line bg-card text-muted'
                          }`}
                        >
                          {isDraft ? 'Draft saved' : 'Needs score'}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-ink">{a.title}</div>
                      <div className="mt-1 text-[11px] text-muted">
                        {a.ref} · {hackShort(a.hack)} · {a.cat}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <div className="space-y-5">
            <section
              data-section="jury-completed-scores"
              className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
            >
              <h3 className="m-0 mb-3 font-heading text-lg font-bold text-ink">
                Submitted Evaluations ({stats.scoredApps.length})
              </h3>
              {stats.scoredApps.length === 0 ? (
                <p className="m-0 text-sm text-muted">No scores submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {stats.scoredApps.slice(0, 5).map((a) => {
                    const entry = adm.scores[a.ref]?.[user.id];
                    const total = entry ? critTotal(a.hack, entry.c, adm.scoringRubrics) : 0;
                    const summary = computeAppScore(
                      a.hack,
                      adm.scores[a.ref],
                      adm.scoringRubrics,
                      adm.users
                    );
                    const st = APP_ST[a.status];
                    return (
                      <Link
                        key={a.ref}
                        to={`/jury/teams/${a.ref}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg p-3 no-underline hover:bg-honey-soft"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-heading text-sm font-bold text-ink">
                            {a.team}
                          </div>
                          <div className="truncate text-xs text-muted">
                            {a.ref} · {entry?.rec || st?.[0]}
                            {summary.adminOverride ? ` · Admin final: ${summary.avg}` : ''}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-honey-3 bg-honey-soft px-2.5 py-1 text-xs font-extrabold text-honey-dk">
                          {total} / 100
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              data-section="jury-schedule-summary"
              className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="m-0 font-heading text-lg font-bold text-ink">
                  Evaluation Availability
                </h3>
                <Link
                  to="/jury/schedule"
                  className="text-xs font-bold text-honey-dk no-underline hover:underline"
                >
                  Open schedule →
                </Link>
              </div>
              {evalRounds.length === 0 ? (
                <p className="m-0 text-sm text-muted">
                  No evaluation rounds scheduled for your scope yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {evalRounds.map(([hk, ev]) => {
                    const myAvail = ev.avail?.[user.id];
                    const slotCount = myAvail ? Object.keys(myAvail.s || {}).length : 0;
                    return (
                      <div
                        key={hk}
                        className="rounded-xl border border-line bg-bg p-3 text-sm"
                      >
                        <div className="font-heading text-xs font-bold text-ink">
                          {hackShort(hk)} · {ev.round}
                        </div>
                        <div className="mt-0.5 text-xs text-muted">
                          Window: {ev.from} to {ev.to} ·{' '}
                          {myAvail
                            ? `Availability shared (${slotCount} slots marked)`
                            : ev.asked
                              ? 'Availability requested — please respond'
                              : 'Schedule draft'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
