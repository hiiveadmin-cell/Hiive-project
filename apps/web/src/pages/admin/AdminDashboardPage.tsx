import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ADM_REQ_EVAL,
  HACKS,
  can,
  computeAppScore,
  hackShort,
  inScope,
  isEvaluationReadyForShortlist,
  resolveHackathonRubric,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { MentorTeamsView } from '../../components/MentorTeamsView';
import { JuryDashboardView } from '../../components/JuryDashboardView';
import { ParticipantDashboardView } from '../../components/ParticipantDashboardView';
import { getPortalBasePrefix } from '../../lib/portalRoutes';
import { AnimatedBar, AnimatedCounter, PageTransition, StaggerCard, StaggerGrid } from '../../components/MotionPrimitives';

const LEGRAND_ID = 'biodegradable-packaging';

export function AdminDashboardPage() {
  const { user, adm, refreshAdminState } = useApp();
  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);
  if (!user) return null;

  if (user.role === 'participant') {
    return (
      <AdminShell title="Dashboard">
        <ParticipantDashboardView />
      </AdminShell>
    );
  }

  if (user.role === 'mentor') {
    const mentorApps = adm.apps.filter((a) => inScope(a, user));
    return (
      <AdminShell title="Dashboard">
        <MentorTeamsView scopedApps={mentorApps} />
      </AdminShell>
    );
  }

  if (user.role === 'jury') {
    return (
      <AdminShell title="Dashboard">
        <JuryDashboardView />
      </AdminShell>
    );
  }

  const portalBase = getPortalBasePrefix(user.role);

  const scopedApps = adm.apps.filter((a) => a.hack === LEGRAND_ID && inScope(a, user));
  const toScreenApps = scopedApps.filter((a) => a.status === 'submitted');
  const awaitingScreen = toScreenApps.length;
  const ineligible = scopedApps.filter((a) => a.status === 'ineligible').length;
  const eligApps = scopedApps.filter((a) =>
    ['eligible', 'shortlisted', 'waitlisted', 'notselected'].includes(a.status)
  );

  const isAdminCoordinator = user.role === 'admin' || user.role === 'superadmin';
  const scoredByMe = eligApps.filter((a) => {
    const sc = adm.scores[a.ref]?.[user.id];
    return sc && sc.state === 'submitted';
  }).length;

  const twoPlusScores = eligApps.filter((a) =>
    isEvaluationReadyForShortlist(
      computeAppScore(a.hack, adm.scores[a.ref], adm.scoringRubrics, adm.users),
      ADM_REQ_EVAL
    )
  ).length;
  const shortlisted = scopedApps.filter((a) => a.status === 'shortlisted').length;
  const reserveCount = scopedApps.filter((a) => a.status === 'waitlisted').length;
  const pendingMentors = adm.mentors.filter((m) => m.status === 'pending' && m.hacks.includes(LEGRAND_ID)).length;
  const pendingJury = (adm.juryMembers || []).filter(
    (j) => j.status === 'pending' && j.hacks.includes(LEGRAND_ID)
  ).length;

  // Duplicate email / lead mobile detection
  const emailCounts = new Map<string, number>();
  const mobileCounts = new Map<string, number>();
  for (const a of scopedApps) {
    const lead = a.members.find((m) => m.lead) || a.members[0];
    if (lead?.email) {
      const k = lead.email.trim().toLowerCase();
      emailCounts.set(k, (emailCounts.get(k) || 0) + 1);
    }
    if (lead?.mobile) {
      const k = lead.mobile.trim();
      mobileCounts.set(k, (mobileCounts.get(k) || 0) + 1);
    }
  }
  const duplicateApps = scopedApps.filter((a) => {
    const lead = a.members.find((m) => m.lead) || a.members[0];
    return (
      (lead?.email && (emailCounts.get(lead.email.trim().toLowerCase()) || 0) > 1) ||
      (lead?.mobile && (mobileCounts.get(lead.mobile.trim()) || 0) > 1)
    );
  });

  const spreadAlertApps = eligApps.filter((a) => {
    const sc = computeAppScore(a.hack, adm.scores[a.ref], adm.scoringRubrics, adm.users);
    return !sc.adminOverride && sc.spread > 15;
  });

  // Jury alert check
  const lgEval = adm.evals[LEGRAND_ID];
  const lgJuryUsers = adm.users.filter((u) => u.role === 'jury' && u.hacks.includes(LEGRAND_ID));
  const lgSharedCount = lgJuryUsers.filter((j) => lgEval?.avail?.[j.id]).length;

  // Category counts
  const catCounts = Object.entries(
    scopedApps.reduce<Record<string, number>>((acc, a) => {
      acc[a.cat] = (acc[a.cat] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...catCounts.map((c) => c[1]));

  // District counts
  const distCounts = Object.entries(
    scopedApps.reduce<Record<string, number>>((acc, a) => {
      acc[a.dist] = (acc[a.dist] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxDist = Math.max(1, ...distCounts.map((d) => d[1]));

  const queueApps = isAdminCoordinator
    ? toScreenApps.slice(0, 6)
    : eligApps
        .filter((a) => {
          const sc = adm.scores[a.ref]?.[user.id];
          return !sc || sc.state === 'draft';
        })
        .slice(0, 6);

  const visibleHacks = HACKS.filter((h) => h.id === LEGRAND_ID);

  return (
    <AdminShell title="Dashboard">
      <PageTransition keyId="adm-dash">
        <p className="adm-welcome">
          Welcome, <strong>{user.name}</strong>. Live overview for{' '}
          <strong>Legrand-HiiVE Sustainable Packaging Solutions Challenge</strong>.
        </p>

        {/* Admin Alerts */}
        <div className="adm-alerts">
          {awaitingScreen > 0 && can('screen', user) && (
            <div className="adm-banner warn">
              <span>
                <Ic name="file" size={16} />{' '}
                <strong>{awaitingScreen} team registration(s)</strong> in{' '}
                <em>Registered · to screen</em> waiting for Gate 0 review.{' '}
                <Link to={`${portalBase}/applications`}>Review & screen →</Link>
              </span>
            </div>
          )}

          {duplicateApps.length > 0 && (
            <div className="adm-banner warn">
              <span>
                <Ic name="shield" size={16} />{' '}
                <strong>Possible duplicate alert:</strong> {duplicateApps.length} application(s) share an
                email or lead mobile number.{' '}
                <Link to={`${portalBase}/applications`}>Inspect duplicates →</Link>
              </span>
            </div>
          )}

          {spreadAlertApps.length > 0 && (
            <div className="adm-banner warn">
              <span>
                <Ic name="target" size={16} />{' '}
                <strong>Needs third reviewer:</strong> {spreadAlertApps.length} team(s) have a &gt;15
                point spread between jurors.{' '}
                <Link to={`${portalBase}/results`}>Open Shortlist & results →</Link>
              </span>
            </div>
          )}

          {lgEval?.asked && (can('schedule', user) || user.hacks.includes(LEGRAND_ID)) && (
            <div className="adm-banner warn">
              <span>
                <Ic name="calendar" size={16} />{' '}
                <strong>{hackShort(LEGRAND_ID)}:</strong> {lgSharedCount} of {lgJuryUsers.length}{' '}
                jury members have shared availability for {lgEval.round}.{' '}
                <Link to={`${portalBase}/schedule`}>Open evaluation schedule →</Link>
              </span>
            </div>
          )}

          {can('approveMentor', user) && pendingMentors > 0 && (
            <div className="adm-banner warn">
              <span>
                <Ic name="bulb" size={16} /> <strong>{pendingMentors} mentor applications</strong> waiting for
                review. <Link to={`${portalBase}/mentors`}>Review mentors →</Link>
              </span>
            </div>
          )}

          {can('approveJury', user) && pendingJury > 0 && (
            <div className="adm-banner warn">
              <span>
                <Ic name="target" size={16} /> <strong>{pendingJury} jury applications</strong> waiting for
                review. <Link to={`${portalBase}/jury`}>Review jury →</Link>
              </span>
            </div>
          )}
        </div>

        {/* 5 KPI Cards */}
        <StaggerGrid className="adm-stats">
          <StaggerCard className="adm-stat">
            <div className="adm-stat-ic"><Ic name="file" size={16} /></div>
            <div className="adm-stat-val"><AnimatedCounter value={scopedApps.length} /></div>
            <div className="adm-stat-lbl">Registered teams</div>
            <div className="adm-stat-sub">{awaitingScreen} Registered · to screen</div>
          </StaggerCard>

          <StaggerCard className="adm-stat">
            <div className="adm-stat-ic"><Ic name="check" size={16} /></div>
            <div className="adm-stat-val"><AnimatedCounter value={eligApps.length} /></div>
            <div className="adm-stat-lbl">Eligible · in scoring</div>
            <div className="adm-stat-sub">{ineligible} Not eligible</div>
          </StaggerCard>

          <StaggerCard className="adm-stat">
            <div className="adm-stat-ic"><Ic name="target" size={16} /></div>
            <div className="adm-stat-val">
              <AnimatedCounter value={isAdminCoordinator ? twoPlusScores : scoredByMe} />/{eligApps.length}
            </div>
            <div className="adm-stat-lbl">
              {isAdminCoordinator ? 'Ready for shortlist' : 'Scored by you'}
            </div>
            <div className="adm-stat-sub">
              {isAdminCoordinator
                ? `${spreadAlertApps.length} need third reviewer`
                : `${eligApps.length ? Math.round((scoredByMe / eligApps.length) * 100) : 0}% done`}
            </div>
          </StaggerCard>

          <StaggerCard className="adm-stat">
            <div className="adm-stat-ic"><Ic name="users" size={16} /></div>
            <div className="adm-stat-val">
              <AnimatedCounter value={twoPlusScores} />/{eligApps.length}
            </div>
            <div className="adm-stat-lbl">2+ jury scores</div>
            <div className="adm-stat-sub">Admins coordinate; jury scores</div>
          </StaggerCard>

          <StaggerCard className="adm-stat">
            <div className="adm-stat-ic"><Ic name="trophy" size={16} /></div>
            <div className="adm-stat-val"><AnimatedCounter value={shortlisted} /></div>
            <div className="adm-stat-lbl">Shortlisted</div>
            <div className="adm-stat-sub">{reserveCount} on Reserve list</div>
          </StaggerCard>
        </StaggerGrid>

        {/* Legrand Challenge Card + Stage Funnel */}
        <div className="adm-cards">
          {visibleHacks.map((h) => {
            const hApps = scopedApps;
            const hElig = eligApps;
            const hFull = twoPlusScores;
            const hMentored = hElig.filter((a) => (a.mentors || []).length > 0).length;
            const res = adm.results[h.id];
            const rubric = resolveHackathonRubric(h.id, adm.scoringRubrics);

            return (
              <div key={h.id} className="adm-panel">
                <div className="adm-hcard-top">
                  <h3>{h.en.n}</h3>
                  <span className={`pill ${res?.status === 'published' ? 'open' : 'mute'}`}>
                    {res ? (res.status === 'published' ? 'Released / Published' : 'Draft ready') : 'Round 1 Open'}
                  </span>
                </div>

                <div className="adm-hmeta">
                  <div><span>REGISTERED</span><strong>{hApps.length}</strong></div>
                  <div><span>ELIGIBLE</span><strong>{hElig.length}</strong></div>
                  <div><span>CRITERIA</span><strong>{rubric.categories.length} · {rubric.totalMaxScore} pts</strong></div>
                </div>

                <div className="adm-bars">
                  <div className="adm-bar-row">
                    <div><span>Gate 0 screened</span><strong>{hApps.length - awaitingScreen}/{hApps.length}</strong></div>
                    <AnimatedBar value={hApps.length - awaitingScreen} max={Math.max(1, hApps.length)} color="#0A1A33" />
                  </div>
                  <div className="adm-bar-row">
                    <div><span>Jury evaluated (2+ scores)</span><strong>{hFull}/{hElig.length}</strong></div>
                    <AnimatedBar value={hFull} max={Math.max(1, hElig.length)} color="#16794C" />
                  </div>
                  <div className="adm-bar-row">
                    <div><span>Mentor assigned</span><strong>{hMentored}/{hElig.length}</strong></div>
                    <AnimatedBar value={hMentored} max={Math.max(1, hElig.length)} color="#5B3DB8" />
                  </div>
                </div>

                <div className="hcard-act" style={{ marginTop: 14 }}>
                  {user.role === 'partner' ? (
                    <Link to={`${portalBase}/mentors`} className="btn btn-p btn-sm">
                      <Ic name="bulb" size={14} /> Mentors ({adm.mentors.length})
                    </Link>
                  ) : (
                    <Link to={`${portalBase}/applications?hack=${h.id}`} className="btn btn-p btn-sm">
                      <Ic name="file" size={14} /> Applications ({hApps.length})
                    </Link>
                  )}
                  {can('shortlist', user) && (
                    <Link to={`${portalBase}/results?hack=${h.id}`} className="btn btn-s btn-sm">
                      <Ic name="trophy" size={14} /> Shortlist & results
                    </Link>
                  )}
                  {can('schedule', user) && (
                    <Link to={`${portalBase}/schedule`} className="btn btn-s btn-sm">
                      <Ic name="calendar" size={14} /> Evaluation schedule
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Lower 3-column grid: Gate 0 Screening Queue, By category, Top districts */}
        <div className="adm-grid3">
          <div className="adm-panel">
            <h3>
              <Ic name="target" size={16} />{' '}
              {isAdminCoordinator ? 'Gate 0 screening queue' : 'Your scoring queue'}
            </h3>
            <div className="adm-queue">
              {queueApps.length === 0 || user.role === 'partner' ? (
                <p className="muted">
                  {user.role === 'partner'
                    ? 'Use the Mentors directory to review mentors in your scope.'
                    : isAdminCoordinator
                      ? 'All submitted applications have been screened.'
                      : 'You have scored every eligible application in scope.'}
                </p>
              ) : (
                queueApps.map((a) => (
                  <Link key={a.ref} to={`${portalBase}/applications/${a.ref}`} className="adm-qitem">
                    <strong>{a.team}</strong>
                    <p>{a.title}</p>
                    <span>
                      {a.ref} · {a.submitted}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="adm-panel">
            <h3><Ic name="users" size={16} /> By category</h3>
            <div className="adm-dist-list">
              {catCounts.map(([cat, cnt]) => (
                <div key={cat} className="adm-drow">
                  <span>{cat}</span>
                  <AnimatedBar value={cnt} max={maxCat} color="#16794C" />
                  <strong>{cnt}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="adm-panel">
            <h3><Ic name="pin" size={16} /> Top districts</h3>
            <div className="adm-dist-list">
              {distCounts.map(([dist, cnt]) => (
                <div key={dist} className="adm-drow">
                  <span>{dist}</span>
                  <AnimatedBar value={cnt} max={maxDist} color="#1E7FD8" />
                  <strong>{cnt}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent activity */}
        {can('audit', user) && (
          <div className="adm-panel" style={{ marginTop: 18 }}>
            <div className="adm-hcard-top">
              <h3><Ic name="clock" size={16} /> Recent activity</h3>
              <Link to={`${portalBase}/audit`}>Full audit log →</Link>
            </div>
            <div className="adm-act-list">
              {adm.audit.slice(0, 5).map((e, i) => (
                <div key={i} className="adm-act-row">
                  <span className="muted">{e.at}</span>
                  <strong>{e.by}</strong>
                  <span>{e.act} · {e.det}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </PageTransition>
    </AdminShell>
  );
}
