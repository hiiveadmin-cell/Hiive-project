import { Link } from 'react-router-dom';
import { hackShort, type ApplicationRecord } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';
import { PageTransition } from './MotionPrimitives';
import { TeamMilestoneStrip } from './TeamMilestoneStrip';
import {
  formatPortalDate,
  getMentorPortalStats,
  getTeamProgressSummary,
} from '../lib/mentorPortal';
import '../styles/mentorPortal.css';

export function MentorTeamsView({ scopedApps }: { scopedApps: ApplicationRecord[] }) {
  const { user, adm } = useApp();
  if (!user) return null;

  const stats = getMentorPortalStats(user, adm, scopedApps);

  return (
    <PageTransition keyId="mentor-teams">
      <p className="mt-welcome">
        Welcome, <strong>{user.name}</strong>. Here is how your teams are doing. Open a team to see its idea and log a mentoring session.
      </p>

      <div className="mt-stats">
        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="users" size={18} /></span>
          <div className="mt-stat-val">
            {stats.assignedCount}/{stats.capacity}
          </div>
          <div className="mt-stat-lbl">Teams assigned</div>
          <div className="mt-stat-sub">Based on the time you can give</div>
        </div>

        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="msg" size={18} /></span>
          <div className="mt-stat-val">{stats.sessionsLogged}</div>
          <div className="mt-stat-lbl">Sessions you logged</div>
        </div>

        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="clock" size={18} /></span>
          <div className="mt-stat-val">{stats.teamsWithNoSession}</div>
          <div className="mt-stat-lbl">Teams with no session yet</div>
        </div>

        <div className="mt-stat">
          <span className="mt-stat-ic"><Ic name="trophy" size={18} /></span>
          <div className="mt-stat-val">{stats.teamsShortlisted}</div>
          <div className="mt-stat-lbl">Teams shortlisted</div>
        </div>
      </div>

      {scopedApps.length === 0 ? (
        <div className="mt-panel">
          <p className="muted" style={{ margin: 0 }}>
            No teams are currently assigned to you.
          </p>
        </div>
      ) : (
        <div className="mt-grid">
          {scopedApps.map((app) => {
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

                <p className="mt-last-ses">
                  {latest ? (
                    <>
                      <strong>Last session {formatPortalDate(latest.date)}</strong>
                      {latest.next ? ` · Next: ${latest.next}` : ` · ${latest.notes}`}
                    </>
                  ) : (
                    'No mentoring sessions logged yet.'
                  )}
                </p>

                <div className="mt-card-actions">
                  <Link to={`/mentor/applications/${app.ref}`} className="btn btn-navy btn-sm">
                    <Ic name="eye" size={15} /> Open team
                  </Link>
                  <Link to={`/mentor/applications/${app.ref}?focus=meeting`} className="btn btn-s btn-sm">
                    <Ic name="calendar" size={15} /> Schedule meeting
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
