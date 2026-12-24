import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  APP_ST,
  HACKS,
  MN_EXP,
  MN_HOURS,
  MN_MODE,
  mergeSessionsWithAutoMeetings,
} from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { PageTransition } from '../../components/MotionPrimitives';
import { MentorMeetingSchedulerSection } from '../../components/MentorMeetingSchedulerSection';
import { MentorFollowupChatSection } from '../../components/MentorFollowupChatSection';
import {
  PROGRESS_RATINGS,
  formatPortalDate,
  formatSessionMode,
  getSessionRatingKey,
  loadSessionRatings,
  resolveSessionAuthor,
} from '../../lib/mentorPortal';
import { getParticipantApplications } from '../../lib/participantPortal';

export function ParticipantMentorPage() {
  const { user, adm, refreshAdminState } = useApp();
  const [selectedHackId, setSelectedHackId] = useState<string>(() => {
    if (user) {
      const apps = getParticipantApplications(user, adm.apps);
      if (apps[0]?.hack) return apps[0].hack;
    }
    return HACKS[0]?.id || 'biodegradable-packaging';
  });

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  if (!user) return null;

  const myApps = getParticipantApplications(user, adm.apps);
  const selectedApp = myApps.find((a) => a.hack === selectedHackId);
  const sessions = selectedApp
    ? mergeSessionsWithAutoMeetings(
        adm.sessions[selectedApp.ref] || [],
        (adm.meetings || {})[selectedApp.ref] || []
      )
    : [];
  const ratingsMap = loadSessionRatings();

  const resolveExpertise = (keys: string[]) =>
    keys
      .map((k) => MN_EXP.find(([id]) => id === k)?.[1] || k)
      .filter(Boolean);

  const resolveModeLabel = (mode: string) =>
    MN_MODE.find(([k]) => k === mode)?.[1] || mode;

  const resolveHoursLabel = (hours: string) =>
    MN_HOURS.find(([k]) => k === hours)?.[1] || hours;

  return (
    <AdminShell title="Mentor">
      <PageTransition keyId="participant-mentor">
        <div data-section="participant-mentor-page" className="space-y-6">
          <section
            data-section="participant-mentor-hackathon-selector"
            className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="m-0 font-heading text-lg font-bold text-ink">
                  Select Hackathon
                </h2>
                <p className="mt-0.5 mb-0 text-sm text-muted">
                  Choose a hackathon to view your assigned mentor, scheduled meetings, session logs, and follow-ups.
                </p>
              </div>
              <div className="min-w-[260px]">
                <select
                  aria-label="Choose hackathon"
                  value={selectedHackId}
                  onChange={(e) => setSelectedHackId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm font-semibold text-ink focus:border-honey focus:outline-none"
                >
                  {HACKS.map((h) => {
                    const hasApp = myApps.some((a) => a.hack === h.id);
                    return (
                      <option key={h.id} value={h.id}>
                        {h.en.n}
                        {hasApp ? ' (Registered)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {HACKS.map((h) => {
                const app = myApps.find((a) => a.hack === h.id);
                const active = h.id === selectedHackId;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedHackId(h.id)}
                    className={`cursor-pointer rounded-xl border px-3.5 py-2 text-left text-xs font-bold transition-colors ${
                      active
                        ? 'border-honey bg-gradient-to-br from-honey-2 to-honey text-navy shadow-sm'
                        : 'border-line bg-bg text-ink hover:bg-honey-soft'
                    }`}
                  >
                    <div>{h.en.n}</div>
                    <div className={`mt-0.5 text-[11px] font-medium ${active ? 'text-navy' : 'text-muted'}`}>
                      {app ? `Team: ${app.team} (${app.ref})` : 'Not registered yet'}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {!selectedApp ? (
            <section
              data-section="participant-mentor-no-application"
              className="rounded-2xl border border-line bg-card p-6 shadow-hiive"
            >
              <h3 className="m-0 font-heading text-lg font-bold text-ink">
                No team registered for this hackathon
              </h3>
              <p className="mt-1.5 mb-4 text-sm text-muted">
                Register your team under this hackathon to be matched with a mentor and view schedules, logs, and follow-ups.
              </p>
              <Link
                to={`/hackathons/${selectedHackId}/register`}
                className="inline-flex items-center rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-sm font-bold text-navy no-underline"
              >
                Open Hackathon Registration
              </Link>
            </section>
          ) : (
            <>
              <section
                data-section="participant-mentor-profile"
                className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="m-0 font-heading text-lg font-bold text-ink">
                      Assigned Mentor
                    </h3>
                    <div className="mt-0.5 text-xs font-semibold text-muted">
                      Team {selectedApp.team} · {selectedApp.ref} ·{' '}
                      {APP_ST[selectedApp.status]?.[0] || selectedApp.status}
                    </div>
                  </div>
                  <span className="rounded-full bg-honey-soft px-3 py-1 text-xs font-bold text-honey-dk">
                    {selectedApp.mentors.length} Assigned
                  </span>
                </div>

                {selectedApp.mentors.length === 0 ? (
                  <p className="m-0 text-sm text-muted">
                    No mentor has been assigned to your team for this hackathon yet. Once assigned by the HiiVE team, your mentor details and meeting updates will appear here.
                  </p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {selectedApp.mentors.map((mr) => {
                      const m = adm.mentors.find((x) => x.id === mr.id);
                      if (!m) {
                        return (
                          <div
                            key={mr.id}
                            className="rounded-xl border border-line bg-bg p-4 text-sm"
                          >
                            <div className="font-heading font-bold text-ink">
                              Assigned Mentor
                            </div>
                            <div className="mt-1 text-xs text-muted">
                              Assigned {formatPortalDate(mr.at)}
                            </div>
                          </div>
                        );
                      }
                      const tags = resolveExpertise(m.areas || []);
                      return (
                        <article
                          key={mr.id}
                          className="rounded-xl border border-line bg-bg p-4 text-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h4 className="m-0 font-heading text-base font-bold text-ink">
                                {m.sal ? `${m.sal} ` : ''}
                                {m.name}
                              </h4>
                              <div className="mt-0.5 text-xs font-semibold text-muted">
                                {[m.desig, m.org].filter(Boolean).join(' · ') || 'HiiVE Mentor'}
                              </div>
                            </div>
                            <span className="rounded-full border border-honey-3 bg-honey-soft px-2.5 py-0.5 text-[11px] font-bold text-honey-dk">
                              {resolveModeLabel(m.mode)}
                            </span>
                          </div>

                          {m.bio && <p className="mt-2.5 mb-2 text-xs text-ink">{m.bio}</p>}

                          {tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {tags.slice(0, 5).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full border border-line bg-card px-2 py-0.5 text-[11px] font-semibold text-muted"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                            <span>
                              {[m.city, m.state].filter(Boolean).join(', ')} ·{' '}
                              {resolveHoursLabel(m.hours)}
                            </span>
                            {m.li && (
                              <a
                                href={m.li.startsWith('http') ? m.li : `https://${m.li}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-honey-dk no-underline hover:underline"
                              >
                                LinkedIn ↗
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <div data-section="participant-mentor-meetings">
                  <MentorMeetingSchedulerSection app={selectedApp} readOnly />
                </div>

                <section
                  data-section="participant-mentor-logs"
                  className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="m-0 font-heading text-lg font-bold text-ink">
                      Meeting Logs
                    </h3>
                    <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-xs font-bold text-honey-dk">
                      {sessions.length}
                    </span>
                  </div>

                  {sessions.length === 0 ? (
                    <p className="m-0 text-sm text-muted">
                      No mentoring session logs recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {sessions.map((s, idx) => {
                        const rKey = getSessionRatingKey(selectedApp.ref, s.date, s.notes);
                        const rating = ratingsMap[rKey];
                        const ratingLabel = PROGRESS_RATINGS.find((r) => r.value === rating)?.label;
                        return (
                          <div
                            key={`${s.date}-${idx}`}
                            className="rounded-xl border border-line bg-bg p-3.5 text-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-heading text-xs font-bold text-ink">
                                {formatPortalDate(s.date)} · {s.mins} mins ·{' '}
                                {formatSessionMode(s.mode)}
                              </span>
                              {ratingLabel && (
                                <span className="rounded-full border border-honey-3 bg-honey-soft px-2 py-0.5 text-[11px] font-bold text-honey-dk">
                                  {ratingLabel}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-muted">
                              Logged by {resolveSessionAuthor(s, adm)}
                            </div>
                            <p className="mt-2 mb-0 text-ink">{s.notes}</p>
                            {s.next && (
                              <p className="mt-1.5 mb-0 text-xs font-semibold text-honey-dk">
                                Next steps: {s.next}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              <MentorFollowupChatSection
                app={selectedApp}
                title="Mentor Chats & Follow-up"
                emptyText="No messages or follow-ups from your mentor yet."
                placeholder="Write a message or follow-up to your mentor..."
              />
            </>
          )}
        </div>
      </PageTransition>
    </AdminShell>
  );
}
