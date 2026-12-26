import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MN_REJ, can, hackShort, mentorCapacity } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';
import { openStoredMediaFile, resolveDisplayFileName } from '../../lib/mediaFiles';
import { getPortalBasePrefix } from '../../lib/portalRoutes';
import {
  formatAppliedBadge,
  formatGenderLabel,
  formatMentorDecisionDateTime,
  formatNationalityLabel,
  formatPrevMentoredLabel,
  getDomainLabels,
  getExpertiseLabels,
  getHoursLabel,
  getLanguageLabels,
  getMentorAssignedTeams,
  getMentorDeciderName,
  getMentorInitials,
  getMentorStatusPill,
  getModeLabel,
  getOrgTypeLabel,
  getQualificationLabel,
  getShortIdLabel,
} from '../../lib/mentorDetails';
import '../../styles/mentorProfilePage.css';

export function MentorProfilePage() {
  const { id = '' } = useParams();
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const [rejReason, setRejReason] = useState(MN_REJ[0]);
  const [rejNote, setRejNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [fileErr, setFileErr] = useState('');

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const mentor = adm.mentors.find((m) => m.id === id);

  if (!user || !mentor) {
    return (
      <AdminShell title="Mentor profile">
        <div className="adm-panel">
          <p>Mentor record was not found.</p>
          <Link to={user ? `${getPortalBasePrefix(user.role)}/mentors` : '/admin/login'} className="btn btn-s btn-sm">
            ← Back to mentors
          </Link>
        </div>
      </AdminShell>
    );
  }

  const portalBase = getPortalBasePrefix(user.role);
  const canOpenAppDetail = user.role === 'admin' || user.role === 'superadmin';

  const assignedTeams = getMentorAssignedTeams(mentor.id, adm.apps, adm.sessions);
  const capacity = mentorCapacity(mentor.hours);
  const hoursLabel = getHoursLabel(mentor.hours);
  const statusPill = getMentorStatusPill(mentor.status);
  const initials = getMentorInitials(mentor.name);
  const mentorAcct = adm.users.find(
    (u) =>
      u.role === 'mentor' &&
      (u.mentorId === mentor.id ||
        u.email.trim().toLowerCase() === mentor.email.trim().toLowerCase())
  );

  const handleFileOpen = async (path: string) => {
    setFileErr('');
    const result = await openStoredMediaFile(path);
    if (!result.ok) {
      setFileErr(result.error);
    }
  };

  const handleDecision = async (status: 'approved' | 'rejected' | 'pending') => {
    setSaving(true);
    try {
      const action = status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'withdraw';
      if (hasApiBackend()) {
        await apiFetch(`/admin/mentors/${mentor.id}/decision`, {
          method: 'POST',
          body: JSON.stringify({
            action,
            ...(status === 'rejected' ? { reason: rejReason, note: rejNote.trim() } : {}),
          }),
        });
      }

      updateAdm((prev) => ({
        ...prev,
        mentors: prev.mentors.map((m) =>
          m.id === mentor.id
            ? {
                ...m,
                status,
                decided:
                  status === 'pending'
                    ? undefined
                    : {
                        by: user.name,
                        at: new Date().toISOString(),
                        ...(status === 'rejected' ? { reason: rejReason, note: rejNote.trim() } : {}),
                      },
              }
            : m
        ),
        users:
          status === 'approved'
            ? prev.users.map((u) =>
                u.role === 'mentor' &&
                (u.mentorId === mentor.id ||
                  u.email.trim().toLowerCase() === mentor.email.trim().toLowerCase())
                  ? { ...u, mentorId: mentor.id, active: true, hacks: [...mentor.hacks] }
                  : u
              )
            : status === 'pending'
              ? prev.users.map((u) =>
                  u.role === 'mentor' &&
                  (u.mentorId === mentor.id ||
                    u.email.trim().toLowerCase() === mentor.email.trim().toLowerCase())
                    ? { ...u, active: false }
                    : u
                )
              : prev.users,
      }));
      logAudit(`Mentor ${status}`, `${mentor.ref} · ${mentor.name}`);
    } finally {
      setSaving(false);
    }
  };

  const subtitle =
    mentor.assoc !== 'no'
      ? [mentor.desig, mentor.org].filter(Boolean).join(', ')
      : getOrgTypeLabel(mentor);

  return (
    <AdminShell title="Mentor profile">
      <PageTransition keyId={`mentor-profile-${mentor.id}`}>
        <div className="mpf-wrap">
          <div>
            <Link to={`${portalBase}/mentors`} className="mpf-back">
              ← All mentors
            </Link>
          </div>

          {fileErr && (
            <div className="adm-banner err" role="alert">
              {fileErr}
            </div>
          )}

          <section className="mpf-hero">
            <div className="mpf-hero-left">
              <span className="mpf-avatar">{initials || 'M'}</span>
              <div style={{ minWidth: 0 }}>
                <div className="mpf-ref">{mentor.ref}</div>
                <h2>
                  {mentor.sal ? `${mentor.sal} ` : ''}
                  {mentor.name}
                </h2>
                {subtitle && <p className="mpf-sub">{subtitle}</p>}
                <div className="mpf-pills">
                  <span className={`mpf-pill ${statusPill.tone}`}>{statusPill.label}</span>
                  {mentor.partnerId && <span className="mpf-pill mute">Partner</span>}
                  {mentor.hacks.map((hk) => (
                    <span key={hk} className="mpf-pill mute">
                      {hackShort(hk)}
                    </span>
                  ))}
                  <span className="mpf-pill mute">{formatAppliedBadge(mentor.at)}</span>
                </div>
              </div>
            </div>

            <div className="mpf-cap-box">
              <div className="mpf-cap-val">
                {assignedTeams.length}/{capacity}
              </div>
              <div className="mpf-cap-lbl">Teams assigned / capacity</div>
              <div className="mpf-cap-sub">{hoursLabel}</div>
            </div>
          </section>

          <div className="mpf-layout">
            <div className="mpf-col">
              <section className="mpf-panel">
                <h3 className="mpf-panel-hd">
                  <Ic name="users" size={17} /> Personal details
                </h3>
                <div className="mpf-meta-grid">
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Gender</span>
                    <span className="mpf-val">{formatGenderLabel(mentor.gender)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Nationality</span>
                    <span className="mpf-val">{formatNationalityLabel(mentor.nat)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Location</span>
                    <span className="mpf-val">
                      {[mentor.city, mentor.state].filter(Boolean).join(', ') || '—'}
                    </span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Email</span>
                    <span className="mpf-val">{mentor.email}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Mobile</span>
                    <span className="mpf-val">{mentor.mobile || '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">LinkedIn</span>
                    {mentor.li ? (
                      <a
                        href={mentor.li.startsWith('http') ? mentor.li : `https://${mentor.li}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mpf-val"
                      >
                        LinkedIn ↗
                      </a>
                    ) : (
                      <span className="mpf-val">—</span>
                    )}
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Government ID</span>
                    <span className="mpf-val">{getShortIdLabel(mentor.idt)}</span>
                    {mentor.idf && (
                      <button
                        type="button"
                        className="mpf-file-btn"
                        onClick={() => void handleFileOpen(mentor.idf)}
                      >
                        <Ic name="file" size={14} />
                        <span>{resolveDisplayFileName(mentor.idf)}</span>
                      </button>
                    )}
                  </div>
                  {mentor.photo && (
                    <div className="mpf-meta-item">
                      <span className="mpf-lbl">Photo</span>
                      <button
                        type="button"
                        className="mpf-file-btn"
                        onClick={() => void handleFileOpen(mentor.photo)}
                      >
                        <Ic name="file" size={14} />
                        <span>{resolveDisplayFileName(mentor.photo)}</span>
                      </button>
                    </div>
                  )}
                </div>
              </section>

              <section className="mpf-panel">
                <h3 className="mpf-panel-hd">
                  <Ic name="cap" size={17} /> Education
                </h3>
                {mentor.edu?.length ? (
                  <div className="mpf-edu-wrap">
                    <table className="mpf-edu-table">
                      <thead>
                        <tr>
                          <th>Qualification</th>
                          <th>Discipline</th>
                          <th>Institution</th>
                          <th>Year</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mentor.edu.map((edu, idx) => (
                          <tr key={idx}>
                            <td>{getQualificationLabel(edu.deg)}</td>
                            <td>{edu.sub || '—'}</td>
                            <td>{edu.inst || '—'}</td>
                            <td>{edu.year || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="muted" style={{ margin: 0 }}>
                    No education entries recorded.
                  </p>
                )}

                <h4 className="mpf-sub-h">Certifications</h4>
                {mentor.certs?.length ? (
                  <div className="mpf-cert-list">
                    {mentor.certs.map((cert, idx) => (
                      <div key={idx} className="mpf-cert-row">
                        <span className="mpf-cert-left">
                          <Ic name="shield" size={15} />
                          <span>
                            {cert.name}
                            {cert.body ? ` — ${cert.body}` : ''}
                            {cert.year ? ` · ${cert.year}` : ''}
                          </span>
                        </span>
                        {cert.cred && <span className="mpf-cert-cred">{cert.cred}</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted" style={{ margin: 0 }}>
                    None listed.
                  </p>
                )}
                {mentor.certFiles && mentor.certFiles.length > 0 && (
                  <div className="mpf-pills" style={{ marginTop: 10 }}>
                    {mentor.certFiles.map((cf, idx) => (
                      <button
                        key={`${cf}-${idx}`}
                        type="button"
                        className="mpf-file-btn"
                        onClick={() => void handleFileOpen(cf)}
                      >
                        <Ic name="file" size={14} />
                        <span>{resolveDisplayFileName(cf)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              <section className="mpf-panel">
                <h3 className="mpf-panel-hd">
                  <Ic name="building" size={17} /> Organisation and experience
                </h3>
                <div className="mpf-meta-grid">
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Organisation</span>
                    <span className="mpf-val">
                      {mentor.assoc === 'no' ? 'Independent' : mentor.org || '—'}
                    </span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Type</span>
                    <span className="mpf-val">{getOrgTypeLabel(mentor)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Designation</span>
                    <span className="mpf-val">{mentor.desig || '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Department</span>
                    <span className="mpf-val">{mentor.dept || '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">City</span>
                    <span className="mpf-val">{mentor.orgCity || '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Since</span>
                    <span className="mpf-val">{mentor.orgSince || '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Official email</span>
                    <span className="mpf-val">{mentor.orgEmail || '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">No-objection certificate</span>
                    {mentor.noc ? (
                      <button
                        type="button"
                        className="mpf-file-btn"
                        onClick={() => void handleFileOpen(mentor.noc)}
                      >
                        <Ic name="file" size={14} />
                        <span>{resolveDisplayFileName(mentor.noc)}</span>
                      </button>
                    ) : (
                      <span className="mpf-val">None</span>
                    )}
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Experience</span>
                    <span className="mpf-val">{mentor.exp ? `${mentor.exp} years` : '—'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Mentored before</span>
                    <span className="mpf-val">{formatPrevMentoredLabel(mentor.prevm)}</span>
                  </div>
                </div>
              </section>

              <section className="mpf-panel">
                <h3 className="mpf-panel-hd">
                  <Ic name="flask" size={17} /> Expertise and research
                </h3>
                <div className="mpf-meta-grid">
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Domains</span>
                    <span className="mpf-val">{getDomainLabels(mentor.doms)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Expertise</span>
                    <span className="mpf-val">{getExpertiseLabels(mentor.areas)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Publications</span>
                    <span className="mpf-val">{mentor.pubs || '0'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Patents</span>
                    <span className="mpf-val">{mentor.pat || '0'}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Research profile</span>
                    {mentor.scholar ? (
                      <a
                        href={
                          mentor.scholar.startsWith('http')
                            ? mentor.scholar
                            : `https://${mentor.scholar}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mpf-val"
                      >
                        Open profile ↗
                      </a>
                    ) : (
                      <span className="mpf-val">—</span>
                    )}
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Languages</span>
                    <span className="mpf-val">{getLanguageLabels(mentor.langs)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">Mode</span>
                    <span className="mpf-val">{getModeLabel(mentor.mode)}</span>
                  </div>
                  <div className="mpf-meta-item">
                    <span className="mpf-lbl">CV</span>
                    {mentor.cv ? (
                      <button
                        type="button"
                        className="mpf-file-btn"
                        onClick={() => void handleFileOpen(mentor.cv)}
                      >
                        <Ic name="file" size={14} />
                        <span>{resolveDisplayFileName(mentor.cv)}</span>
                      </button>
                    ) : (
                      <span className="mpf-val">None</span>
                    )}
                  </div>
                </div>

                <div className="mpf-text-block">
                  <h4>Research or professional work</h4>
                  <p>{mentor.research || '—'}</p>
                </div>

                <div className="mpf-text-block">
                  <h4>Profile shown to participants</h4>
                  <p>{mentor.bio || '—'}</p>
                </div>
              </section>
            </div>

            <div className="mpf-col mpf-col-side">
              <section className="mpf-panel">
                <h3 className="mpf-panel-hd">
                  <Ic name="shield" size={17} /> Verification
                </h3>

                <div className="mpf-ver-box">
                  {mentor.status === 'approved' && (
                    <>
                      Approved by {getMentorDeciderName(mentor.decided?.by, adm.users)} on{' '}
                      {formatMentorDecisionDateTime(mentor.decided?.at || mentor.at)}
                    </>
                  )}
                  {mentor.status === 'pending' && (
                    <>
                      Pending review — submitted on {formatMentorDecisionDateTime(mentor.at)}
                    </>
                  )}
                  {mentor.status === 'rejected' && (
                    <>
                      Rejected by {getMentorDeciderName(mentor.decided?.by, adm.users)} on{' '}
                      {formatMentorDecisionDateTime(mentor.decided?.at || mentor.at)}
                      {mentor.decided?.reason ? ` — ${mentor.decided.reason}` : ''}
                      {mentor.decided?.note ? ` (${mentor.decided.note})` : ''}
                    </>
                  )}
                </div>

                <p className="mpf-acct-line">
                  Mentor dashboard account:
                  <strong>
                    {mentor.email} ({mentorAcct?.active ? 'active' : 'inactive'}).
                  </strong>
                </p>

                {can('approveMentor', user) && (
                  <div>
                    {mentor.status === 'approved' ? (
                      <button
                        type="button"
                        className="btn btn-s btn-sm"
                        disabled={saving}
                        onClick={() => void handleDecision('pending')}
                      >
                        <Ic name="x" size={14} /> Withdraw approval
                      </button>
                    ) : (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {mentor.status === 'pending' && (
                          <>
                            <select
                              value={rejReason}
                              onChange={(e) => setRejReason(e.target.value)}
                            >
                              {MN_REJ.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            <input
                              placeholder="Optional note for applicant..."
                              value={rejNote}
                              onChange={(e) => setRejNote(e.target.value)}
                            />
                          </>
                        )}
                        <div className="hcard-act">
                          <button
                            type="button"
                            className="btn btn-p btn-sm"
                            disabled={saving}
                            onClick={() => void handleDecision('approved')}
                          >
                            <Ic name="check" size={14} /> Approve
                          </button>
                          {mentor.status === 'pending' && (
                            <button
                              type="button"
                              className="btn btn-s btn-sm"
                              disabled={saving}
                              onClick={() => void handleDecision('rejected')}
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="mpf-panel">
                <h3 className="mpf-panel-hd">
                  <Ic name="users" size={17} /> Assigned teams ({assignedTeams.length})
                </h3>
                {assignedTeams.length === 0 ? (
                  <p className="muted" style={{ margin: 0 }}>
                    No teams assigned to this mentor yet.
                  </p>
                ) : (
                  <div className="mpf-team-list">
                    {assignedTeams.map(({ app, sessionCount }) =>
                      canOpenAppDetail ? (
                        <Link
                          key={app.ref}
                          to={`${portalBase}/applications/${app.ref}`}
                          className="mpf-team-card"
                        >
                          <strong>{app.team}</strong>
                          <span className="mpf-team-title">{app.title}</span>
                          <span className="mpf-team-meta">
                            {app.ref} · {sessionCount} session{sessionCount === 1 ? '' : 's'}
                          </span>
                        </Link>
                      ) : (
                        <div key={app.ref} className="mpf-team-card">
                          <strong>{app.team}</strong>
                          <span className="mpf-team-title">{app.title}</span>
                          <span className="mpf-team-meta">
                            {app.ref} · {sessionCount} session{sessionCount === 1 ? '' : 's'}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
