import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  QUESTIONS,
  fmtDur,
  hackEn,
  mergeSessionsWithAutoMeetings,
  type ApplicationRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { AdminShell } from '../pages/admin/AdminShell';
import { Ic } from './Icons';
import { PageTransition } from './MotionPrimitives';
import { TeamMilestoneStrip } from './TeamMilestoneStrip';
import { MentorMeetingSchedulerSection } from './MentorMeetingSchedulerSection';
import { MentorFollowupChatSection } from './MentorFollowupChatSection';
import { apiFetch, hasApiBackend } from '../lib/api';
import {
  PROGRESS_RATINGS,
  formatPortalDate,
  formatSessionMode,
  getSessionRatingKey,
  getTeamProgressSummary,
  loadSessionRatings,
  loadTestingBooking,
  resolveSessionAuthor,
  saveTestingBooking,
} from '../lib/mentorPortal';
import '../styles/mentorPortal.css';

export function MentorTeamDetailView({ app }: { app: ApplicationRecord }) {
  const { user, adm, logAudit } = useApp();
  const [searchParams] = useSearchParams();

  const [testingOpen, setTestingOpen] = useState(true);
  const [booking, setBooking] = useState(() => loadTestingBooking(app.ref));
  const [testLab, setTestLab] = useState(() => loadTestingBooking(app.ref)?.lab || '');
  const [testDate, setTestDate] = useState(() => loadTestingBooking(app.ref)?.date || '');
  const [testErr, setTestErr] = useState('');

  const [ratingsMap] = useState<Record<string, string>>(() => loadSessionRatings());
  const [fileErr, setFileErr] = useState('');

  useEffect(() => {
    const existing = loadTestingBooking(app.ref);
    setBooking(existing);
    setTestLab(existing?.lab || '');
    setTestDate(existing?.date || '');
  }, [app.ref]);

  if (!user) return null;

  const progress = getTeamProgressSummary(app, adm);
  const sessions = mergeSessionsWithAutoMeetings(
    adm.sessions[app.ref] || [],
    (adm.meetings || {})[app.ref] || []
  );
  const questions = QUESTIONS[app.hack] || QUESTIONS['biodegradable-packaging'] || [];
  const hasIp = app.pw?.some((item) => item.type === 'publication');
  const ipStatus = hasIp ? 'IP / Publication filed' : 'No IP filed yet';

  const openStoredFile = async (storagePath: string) => {
    setFileErr('');
    if (!hasApiBackend()) return;
    const res = await apiFetch<{ signedUrl: string }>(
      `/admin/files/signed-url?path=${encodeURIComponent(storagePath)}`
    );
    if (!res.ok || !res.data.signedUrl) {
      setFileErr(res.ok ? 'File URL unavailable' : res.error);
      return;
    }
    window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSaveBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setTestErr('');
    const cleanLab = testLab.trim();
    if (!cleanLab || !testDate) {
      setTestErr('Enter both the lab name and test start or slot date.');
      return;
    }
    const nextBooking = {
      lab: cleanLab,
      date: testDate,
      updatedAt: new Date().toISOString(),
      by: user.name,
    };
    saveTestingBooking(app.ref, nextBooking);
    setBooking(nextBooking);
    logAudit('Recorded certified testing booking', `${app.ref} · ${cleanLab} (${testDate})`);
  };

  return (
    <AdminShell title="Application">
      <PageTransition keyId={`mentor-app-${app.ref}`}>
        <Link to="/mentor/applications" className="mt-back">
          ← My teams
        </Link>

        <div className="mt-hero-card">
          <div className="mt-ref">
            {app.ref} · {hackEn(app.hack)}
          </div>
          <h2>{app.team}</h2>
          <p className="mt-idea-sub">{app.title}</p>
          <div className="mt-hero-badges">
            <span className={`mt-status-pill ${progress.statusTone}`}>{progress.statusLabel}</span>
            <span className="mt-tag-pill">{app.cat}</span>
            <span className="mt-tag-pill">
              <Ic name="pin" size={13} /> {app.dist}
              {app.city ? `, ${app.city}` : ''}
            </span>
          </div>
        </div>

        <div className="mt-detail-grid">
          <div className="mt-col">
            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="trend" size={17} /> Team progress
              </h3>
              <TeamMilestoneStrip progress={progress} />
            </section>

            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="shield" size={17} /> Certified testing
              </h3>
              <span className={`mt-test-pill${booking ? ' booked' : ''}`}>
                {booking
                  ? `Booked · ${booking.lab} · ${formatPortalDate(booking.date)}`
                  : 'Not booked yet'}
              </span>
              <div>
                <button
                  type="button"
                  className="mt-collapse-btn"
                  aria-expanded={testingOpen}
                  onClick={() => setTestingOpen((prev) => !prev)}
                >
                  <span>{testingOpen ? '▼' : '▶'}</span>
                  <span>Record the certified testing booking</span>
                </button>
              </div>
              {testingOpen && (
                <form onSubmit={handleSaveBooking}>
                  <p className="mt-note">
                    Round 2 teams must start certified testing (for example ISO 14855) or confirm a lab slot by the end of Month 5. Use a NABL-accredited or approved partner lab.
                  </p>
                  {testErr && <div className="adm-banner err">{testErr}</div>}
                  <div className="mt-form-2col">
                    <div className="f-fld">
                      <label htmlFor="mt-test-lab">Lab</label>
                      <input
                        id="mt-test-lab"
                        type="text"
                        placeholder="e.g. CIPET Aurangabad (NABL)"
                        value={testLab}
                        onChange={(e) => setTestLab(e.target.value)}
                      />
                    </div>
                    <div className="f-fld">
                      <label htmlFor="mt-test-date">Test start or slot date</label>
                      <input
                        id="mt-test-date"
                        type="date"
                        value={testDate}
                        onChange={(e) => setTestDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-navy btn-sm">
                    <Ic name="check" size={15} /> Save booking
                  </button>
                </form>
              )}
            </section>

            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="bulb" size={17} /> Idea
              </h3>
              <div className="mt-idea-meta">
                <div>
                  <span className="mt-meta-lbl">Stage</span>
                  <span className="mt-meta-val">{app.stage || '—'}</span>
                </div>
                <div>
                  <span className="mt-meta-lbl">Technology / approach</span>
                  <span className="mt-meta-val">{app.tech || '—'}</span>
                </div>
                <div>
                  <span className="mt-meta-lbl">IP status</span>
                  <span className="mt-meta-val">{ipStatus}</span>
                </div>
                <div>
                  <span className="mt-meta-lbl">Prototype building support needed</span>
                  <span className="mt-meta-val">{app.prod || 'No'}</span>
                </div>
              </div>
              <span className="mt-sol-lbl">Proposed solution</span>
              <p className="mt-sol-body">{app.sol}</p>
            </section>

            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="users" size={17} /> Team ({app.members.length})
              </h3>
              <div className="mt-team-table-wrap">
                <table className="mt-team-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Institution</th>
                      <th>Contact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {app.members.map((m, idx) => (
                      <tr key={`${m.name}-${idx}`}>
                        <td>
                          <strong>{m.name}</strong>
                          {m.lead && <span className="mt-lead-badge">Lead</span>}
                          {m.li && (
                            <div>
                              <a
                                href={m.li.startsWith('http') ? m.li : `https://${m.li}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-li-link"
                              >
                                LinkedIn ↗
                              </a>
                            </div>
                          )}
                        </td>
                        <td>{m.org || '—'}</td>
                        <td>
                          <div>{m.email || '—'}</div>
                          {m.mobile && <div className="mt-contact-sub">{m.mobile}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-privacy-note">
                <Ic name="shield" size={14} /> Contact details are shared with you only for mentoring this team. ID documents are not shared.
              </p>
            </section>

            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="file" size={17} /> Solution deck and video
              </h3>
              {fileErr && <div className="adm-banner err">{fileErr}</div>}
              <div className="mt-media-grid">
                <div className="mt-media-box">
                  <span className="mt-media-ic"><Ic name="file" size={17} /></span>
                  <div>
                    <strong>Solution deck</strong>
                    <div className="mt-media-file">{app.deck?.name || 'None'}</div>
                    {app.deck?.storagePath && (
                      <button
                        type="button"
                        className="btn btn-s btn-sm"
                        style={{ marginTop: 8 }}
                        onClick={() => void openStoredFile(app.deck.storagePath!)}
                      >
                        View deck
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-media-box">
                  <span className="mt-media-ic"><Ic name="eye" size={17} /></span>
                  <div>
                    <strong>Solution video</strong>
                    <div className="mt-media-file">{app.video?.name || 'None'}</div>
                    {app.video?.sec ? (
                      <div className="mt-media-meta">Length {fmtDur(app.video.sec)}</div>
                    ) : null}
                    {app.video?.storagePath && (
                      <button
                        type="button"
                        className="btn btn-s btn-sm"
                        style={{ marginTop: 8 }}
                        onClick={() => void openStoredFile(app.video.storagePath!)}
                      >
                        View video
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="msg" size={17} /> Answers to the questions
              </h3>
              <div className="mt-qa-list">
                {app.answers.map((ans, idx) => {
                  const qText = questions[idx]?.[0] || `Question ${idx + 1}`;
                  return (
                    <div key={idx}>
                      <p className="mt-qa-q">
                        {idx + 1}. {qText}
                      </p>
                      <p className="mt-qa-a">{ans}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="mt-col mt-col-side">
            <div className="space-y-4">
              <MentorMeetingSchedulerSection
                app={app}
                autoFocus={
                  searchParams.get('focus') === 'meeting' ||
                  searchParams.get('focus') === 'session'
                }
              />
              <MentorFollowupChatSection app={app} />
            </div>

            <section className="mt-panel">
              <h3 className="mt-panel-title">
                <Ic name="clock" size={17} /> Sessions ({sessions.length})
              </h3>
              <p className="mt-note">
                Meetings scheduled above are logged here automatically.
              </p>
              {sessions.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  No mentoring sessions logged yet.
                </p>
              ) : (
                <div className="mt-ses-list">
                  {sessions.map((s, idx) => {
                    const rKey = getSessionRatingKey(app.ref, s.date, s.notes);
                    const rating = ratingsMap[rKey];
                    const ratingLabel = PROGRESS_RATINGS.find((r) => r.value === rating)?.label;
                    return (
                      <div key={`${s.date}-${idx}`} className="mt-ses-item">
                        <div className="mt-ses-meta">
                          <span>
                            {formatPortalDate(s.date)} · {s.mins} min · {formatSessionMode(s.mode)} ·{' '}
                            {resolveSessionAuthor(s, adm)}
                          </span>
                          {rating && ratingLabel && (
                            <span className={`mt-ses-rating ${rating}`}>{ratingLabel}</span>
                          )}
                        </div>
                        <p className="mt-ses-notes">{s.notes}</p>
                        {s.next && (
                          <p className="mt-ses-next">
                            <strong>Next:</strong> {s.next}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
