import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  applyInviteResponse,
  canModifyApplicationMembers,
  getMemberInviteStatus,
  getPendingInvitesForUser,
  getTeamInviteSummary,
  hackShort,
  hasActiveMembershipInHackathon,
  hasDeclinedInviteInApplication,
  type ApplicationRecord,
  type InviteDecision,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { apiFetch, hasApiBackend } from '../lib/api';
import { Ic } from './Icons';
import { PageTransition } from './MotionPrimitives';
import { ParticipantInvitesSection } from './ParticipantInvitesSection';
import { TeamMilestoneStrip } from './TeamMilestoneStrip';
import { formatPortalDate, getTeamProgressSummary } from '../lib/mentorPortal';
import {
  getParticipantApplications,
  getParticipantDashboardStats,
} from '../lib/participantPortal';
import '../styles/mentorPortal.css';
import '../styles/participantPortal.css';

export function ParticipantDashboardView() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [inviteErr, setInviteErr] = useState('');

  if (!user) return null;

  const myApps = getParticipantApplications(user, adm.apps);
  const pendingInvites = getPendingInvitesForUser(user.email, myApps);
  const stats = getParticipantDashboardStats(myApps);

  const handleInviteResponse = async (ref: string, decision: InviteDecision) => {
    setInviteErr('');
    setBusyRef(ref);
    try {
      const targetApp = adm.apps.find((a) => a.ref === ref);
      if (hasApiBackend()) {
        const res = await apiFetch<{ app?: ApplicationRecord }>(`/admin/apps/${ref}/invite-response`, {
          method: 'POST',
          body: JSON.stringify({ decision }),
        });
        if (!res.ok) {
          setInviteErr(res.error || 'Could not record invite response.');
          return;
        }
        if (res.data.app) {
          updateAdm((prev) => ({
            ...prev,
            apps: prev.apps.map((a) => (a.ref === ref ? res.data.app! : a)),
          }));
          logAudit(
            decision === 'accepted' ? 'Accepted team invite' : 'Declined team invite',
            `${ref} · ${res.data.app.team}`
          );
          void refreshAdminState();
          return;
        }
      }

      if (targetApp) {
        const next = applyInviteResponse(targetApp, user.email, decision);
        if (next.changed) {
          updateAdm((prev) => ({
            ...prev,
            apps: prev.apps.map((a) => (a.ref === ref ? next.updatedApp : a)),
          }));
          logAudit(
            decision === 'accepted' ? 'Accepted team invite' : 'Declined team invite',
            `${ref} · ${targetApp.team}`
          );
        }
      }
    } finally {
      setBusyRef(null);
    }
  };

  return (
    <PageTransition keyId="participant-dashboard">
      <p className="mt-welcome">
        Welcome, <strong>{user.name}</strong>. Track your hackathon applications, accept pending team invites, or explore open challenges.
      </p>

      <ParticipantInvitesSection
        invites={pendingInvites}
        busyRef={busyRef}
        error={inviteErr}
        onRespond={(ref, decision) => void handleInviteResponse(ref, decision)}
      />

      <div className="mt-stats">
        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="file" size={18} /></span>
          <div className="mt-stat-val">{stats.totalApps}</div>
          <div className="mt-stat-lbl">My applications</div>
          <div className="mt-stat-sub">Linked to {user.email}</div>
        </div>

        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="check" size={18} /></span>
          <div className="mt-stat-val">{stats.eligibleApps}</div>
          <div className="mt-stat-lbl">Eligible / in scoring</div>
        </div>

        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="trophy" size={18} /></span>
          <div className="mt-stat-val">{stats.shortlistedApps}</div>
          <div className="mt-stat-lbl">Shortlisted</div>
        </div>

        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="rocket" size={18} /></span>
          <div className="mt-stat-val">{stats.openHackathons}</div>
          <div className="mt-stat-lbl">Open hackathons</div>
        </div>
      </div>

      {myApps.length === 0 ? (
        <div className="pt-empty">
          <div>
            <h3>No hackathon applications submitted yet</h3>
            <p>
              Browse available hackathons and register your team, or keep your personal details updated.
            </p>
          </div>
          <div className="mt-card-actions">
            <Link to="/participant/hackathons" className="btn btn-navy btn-sm">
              <Ic name="trophy" size={15} /> View Hackathons
            </Link>
            <Link to="/participant/personal-detail" className="btn btn-s btn-sm">
              <Ic name="users" size={15} /> Personal Detail
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-grid">
          {myApps.map((app) => {
            const progress = getTeamProgressSummary(app, adm);
            const sessions = adm.sessions[app.ref] || [];
            const latest = sessions[0];

            return (
              <article key={app.ref} className="mt-card">
                <div className="mt-card-top">
                  <div>
                    <div className="mt-ref">
                      {app.ref} · {hackShort(app.hack)}
                    </div>
                    <h3>{app.team}</h3>
                    <p className="mt-idea-sub">{app.title}</p>
                  </div>
                  <span className={`mt-status-pill ${progress.statusTone}`}>
                    {progress.statusLabel}
                  </span>
                </div>

                <TeamMilestoneStrip progress={progress} />

                <div className="pt-member-invites">
                  {app.members.map((member, index) => {
                    const memberInviteStatus = getMemberInviteStatus(member, app);
                    const stateLabel = member.lead
                      ? 'Lead · Verified'
                      : memberInviteStatus === 'accepted'
                        ? 'Verified'
                        : memberInviteStatus === 'declined'
                          ? 'Declined'
                          : 'Pending';
                    return (
                      <span key={`${app.ref}-m-${index}`} className="pt-member-chip">
                        <span>{member.name || member.email}</span>
                        <span className={`pt-member-state ${member.lead ? 'accepted' : memberInviteStatus}`}>
                          {stateLabel}
                        </span>
                      </span>
                    );
                  })}
                </div>

                <p className="mt-last-ses">
                  {latest ? (
                    <>
                      <strong>Last mentoring session {formatPortalDate(latest.date)}</strong>
                      {latest.next ? ` · Next: ${latest.next}` : ` · ${latest.notes}`}
                    </>
                  ) : (() => {
                    const summary = getTeamInviteSummary(app);
                    if (summary.status === 'complete') {
                      return `Submitted on ${formatPortalDate(app.submitted)} · Final Submission (${summary.accepted}/${summary.total} verified)`;
                    }
                    if (summary.status === 'declined') {
                      return `Submitted on ${formatPortalDate(app.submitted)} · Verification declined (${summary.accepted}/${summary.total} verified)`;
                    }
                    return `Submitted on ${formatPortalDate(app.submitted)} · Pending member verification (${summary.accepted}/${summary.total} verified)`;
                  })()}
                </p>

                <div className="mt-card-actions">
                  {hasDeclinedInviteInApplication(app, user.email) &&
                  !hasActiveMembershipInHackathon(myApps, app.hack, user.email) ? (
                    <Link to={`/hackathons/${app.hack}/register?newTeam=1`} className="btn btn-honey btn-sm">
                      <Ic name="rocket" size={15} /> Register as a New Team
                    </Link>
                  ) : (
                    <Link to={`/hackathons/${app.hack}/register`} className="btn btn-navy btn-sm">
                      <Ic name="file" size={15} />{' '}
                      {canModifyApplicationMembers(app, user.email)
                        ? 'Manage team members'
                        : 'Open hackathon'}
                    </Link>
                  )}
                  <Link to={`/hackathons/${app.hack}/results`} className="btn btn-s btn-sm">
                    <Ic name="trophy" size={15} /> View results
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
