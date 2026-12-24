import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  can,
  mergeSessionsWithAutoMeetings,
  type ApplicationRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import {
  assignMentorToApplication,
  getMentorAssignmentOptions,
  removeMentorFromApplication,
} from '../lib/mentorAssignment';
import { formatPortalDate } from '../lib/mentorPortal';
import { getPortalBasePrefix } from '../lib/portalRoutes';
import { MentorMeetingSchedulerSection } from './MentorMeetingSchedulerSection';
import { MentorFollowupChatSection } from './MentorFollowupChatSection';

export function ApplicationMentorsSection({ app }: { app: ApplicationRecord }) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [assignMid, setAssignMid] = useState('');
  const [assignBusy, setAssignBusy] = useState(false);
  const [removingMid, setRemovingMid] = useState('');
  const [mentorErr, setMentorErr] = useState('');
  const [mentorOk, setMentorOk] = useState('');

  if (!user) return null;

  const canAssign = can('assignMentor', user);
  const options = getMentorAssignmentOptions(app, adm);
  const sessions = mergeSessionsWithAutoMeetings(
    adm.sessions[app.ref] || [],
    (adm.meetings || {})[app.ref] || []
  );
  const portalBase = getPortalBasePrefix(user.role);

  const resolveActorName = (actorId: string) =>
    adm.users.find((u) => u.id === actorId)?.name || actorId;

  const handleAssign = async () => {
    if (!assignMid) return;
    setMentorErr('');
    setMentorOk('');
    setAssignBusy(true);
    try {
      const res = await assignMentorToApplication({
        app,
        mentorId: assignMid,
        user,
        adm,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setMentorErr(res.error);
        return;
      }
      const mName = adm.mentors.find((m) => m.id === assignMid)?.name || 'Mentor';
      setAssignMid('');
      setMentorOk(`${mName} assigned to ${app.team}.`);
    } finally {
      setAssignBusy(false);
    }
  };

  const handleRemove = async (mentorId: string) => {
    setMentorErr('');
    setMentorOk('');
    setRemovingMid(mentorId);
    try {
      const res = await removeMentorFromApplication({
        app,
        mentorId,
        adm,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setMentorErr(res.error);
        return;
      }
      setMentorOk('Mentor removed from this team.');
    } finally {
      setRemovingMid('');
    }
  };

  return (
    <div data-section="application-mentors-section" className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <section
          data-section="assigned-mentors-panel"
        className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="m-0 font-heading text-lg font-bold text-ink">
            Assigned Mentors
          </h3>
          <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-xs font-bold text-honey-dk">
            {app.mentors.length} / 3
          </span>
        </div>

        {mentorErr && (
          <div
            role="alert"
            className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"
          >
            {mentorErr}
          </div>
        )}

        {mentorOk && (
          <div className="mb-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">
            {mentorOk}
          </div>
        )}

        {app.mentors.length === 0 ? (
          <p className="m-0 text-sm text-muted">No mentor assigned yet.</p>
        ) : (
          <div className="space-y-2.5">
            {app.mentors.map((mr) => {
              const mObj = adm.mentors.find((x) => x.id === mr.id);
              const displayName = mObj
                ? `${mObj.sal ? `${mObj.sal} ` : ''}${mObj.name}`
                : mr.id;
              return (
                <div
                  key={mr.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-line bg-bg p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate font-heading text-sm font-bold text-ink">
                      {displayName}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {mObj?.org ? `${mObj.org} · ` : ''}
                      Assigned by {resolveActorName(mr.by)} ({formatPortalDate(mr.at)})
                    </div>
                  </div>
                  {canAssign && (
                    <button
                      type="button"
                      disabled={removingMid === mr.id}
                      onClick={() => void handleRemove(mr.id)}
                      className="shrink-0 cursor-pointer rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-semibold text-saffron transition-colors hover:border-saffron hover:bg-honey-soft disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {removingMid === mr.id ? 'Removing...' : 'Remove'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {canAssign && (
          <div className="mt-4 border-t border-line pt-4">
            {options.length === 0 ? (
              <p className="m-0 text-sm text-muted">
                No approved mentors available for this hackathon yet.{' '}
                {can('mentors', user) && (
                  <Link
                    to={`${portalBase}/mentors`}
                    className="font-semibold text-honey-dk underline"
                  >
                    Review mentors
                  </Link>
                )}
              </p>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  aria-label="Select approved mentor"
                  value={assignMid}
                  disabled={assignBusy || app.mentors.length >= 3}
                  onChange={(e) => {
                    setAssignMid(e.target.value);
                    setMentorErr('');
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-honey focus:outline-none disabled:opacity-60"
                >
                  <option value="">
                    {app.mentors.length >= 3
                      ? 'Maximum 3 mentors assigned'
                      : 'Select approved mentor...'}
                  </option>
                  {options.map(({ mentor, assignedCount, capacity, alreadyAssigned, atCapacity }) => (
                    <option
                      key={mentor.id}
                      value={mentor.id}
                      disabled={alreadyAssigned || atCapacity}
                    >
                      {mentor.sal ? `${mentor.sal} ` : ''}
                      {mentor.name}
                      {mentor.org ? ` (${mentor.org})` : ''} — {assignedCount}/{capacity} teams
                      {alreadyAssigned ? ' · Assigned' : atCapacity ? ' · Full' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!assignMid || assignBusy || app.mentors.length >= 3}
                  onClick={() => void handleAssign()}
                  className="shrink-0 cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {assignBusy ? 'Assigning...' : 'Assign'}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <section
        data-section="mentoring-sessions-panel"
        className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="m-0 font-heading text-lg font-bold text-ink">
            Session Logs
          </h3>
          <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-xs font-bold text-honey-dk">
            {sessions.length}
          </span>
        </div>
        <p className="mt-0 mb-4 text-xs text-muted">
          Sessions are logged automatically whenever a mentoring meeting is scheduled.
        </p>

        {sessions.length === 0 ? (
          <p className="m-0 text-sm text-muted">No mentoring sessions logged yet.</p>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((s, i) => (
              <div
                key={`${s.date}-${i}`}
                className="rounded-xl border border-line bg-bg p-3 text-sm"
              >
                <div className="font-heading font-bold text-ink">
                  {formatPortalDate(s.date)} · {s.mins} mins ({s.mode})
                </div>
                <div className="text-xs text-muted">By {resolveActorName(s.by)}</div>
                <p className="my-1.5 text-ink">{s.notes}</p>
                {s.next && <small className="text-xs text-muted">Next: {s.next}</small>}
              </div>
            ))}
          </div>
        )}
      </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <MentorMeetingSchedulerSection app={app} />
        <MentorFollowupChatSection app={app} />
      </div>
    </div>
  );
}
