import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addTeamMemberToApplication,
  canModifyApplicationMembers,
  getMemberInviteStatus,
  getTeamInviteSummary,
  hackEn,
  isRegistrationComplete,
  isTeamLeadUser,
  removeTeamMemberFromApplication,
  type AdminUser,
  type ApplicationRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { apiFetch, hasApiBackend } from '../lib/api';
import { formatPortalDate } from '../lib/mentorPortal';
import { getDashboardPathForRole } from '../lib/portalRoutes';
import { Ic } from './Icons';
import '../styles/hackathonTeamManage.css';

interface HackathonTeamManagePanelProps {
  app: ApplicationRecord;
  user: AdminUser;
  hasDeclinedInvite?: boolean;
  onRegisterNewTeam?: () => void;
}

export function HackathonTeamManagePanel({
  app,
  user,
  hasDeclinedInvite = false,
  onRegisterNewTeam,
}: HackathonTeamManagePanelProps) {
  const { updateAdm, logAudit, refreshAdminState } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [org, setOrg] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const summary = getTeamInviteSummary(app);
  const finalSubmission = summary.status === 'complete';
  const isLead = isTeamLeadUser(app, user.email);
  const canEditMembers = canModifyApplicationMembers(app, user.email);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!canEditMembers) return;

    const preview = addTeamMemberToApplication(app, { name, email, role, org });
    if (!preview.ok) {
      setError(preview.error);
      return;
    }

    setBusy(true);
    try {
      let nextApp = preview.updatedApp;
      if (hasApiBackend()) {
        const res = await apiFetch<{ app?: ApplicationRecord }>(`/admin/apps/${app.ref}/members`, {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            role: role.trim(),
            org: org.trim(),
          }),
        });
        if (!res.ok) {
          setError(res.error || 'Could not add team member.');
          return;
        }
        if (res.data.app) {
          nextApp = res.data.app;
        }
      }

      updateAdm((prev) => ({
        ...prev,
        apps: prev.apps.map((a) => (a.ref === app.ref ? nextApp : a)),
      }));
      logAudit('Added team member', `${app.ref} · ${email.trim()}`);
      setName('');
      setEmail('');
      setRole('');
      setOrg('');
      setNotice(
        `Added ${preview.addedMember.name} (${preview.addedMember.email}). Application stays pending until every team member verifies.`
      );
      if (hasApiBackend()) {
        void refreshAdminState();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (memberIndex: number) => {
    setError('');
    setNotice('');
    if (!canEditMembers) return;

    const preview = removeTeamMemberFromApplication(app, memberIndex);
    if (!preview.ok) {
      setError(preview.error);
      return;
    }

    setBusy(true);
    try {
      let nextApp = preview.updatedApp;
      if (hasApiBackend()) {
        const res = await apiFetch<{ app?: ApplicationRecord }>(
          `/admin/apps/${app.ref}/members/${memberIndex}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          setError(res.error || 'Could not remove team member.');
          return;
        }
        if (res.data.app) {
          nextApp = res.data.app;
        }
      }

      updateAdm((prev) => ({
        ...prev,
        apps: prev.apps.map((a) => (a.ref === app.ref ? nextApp : a)),
      }));
      logAudit('Removed team member', `${app.ref} · ${preview.removedMember.email}`);
      if (isRegistrationComplete(nextApp)) {
        setNotice(
          `Removed ${preview.removedMember.name || preview.removedMember.email}. All remaining members are verified — application is now marked as Final Submission.`
        );
      } else {
        setNotice(`Removed ${preview.removedMember.name || preview.removedMember.email}.`);
      }
      if (hasApiBackend()) {
        void refreshAdminState();
      }
    } finally {
      setBusy(false);
    }
  };

  const pillClass = finalSubmission ? 'open' : summary.declined > 0 ? 'bad' : 'soon';
  const pillLabel = finalSubmission
    ? 'Final Submission'
    : summary.declined > 0
      ? 'Verification declined'
      : `Pending verification (${summary.accepted}/${summary.total})`;

  return (
    <div className="htm-wrap">
      <div className="htm-head">
        <div>
          <div className="htm-ref">
            {app.ref} · {hackEn(app.hack)}
          </div>
          <h2>{app.team}</h2>
          <p className="htm-sub">{app.title}</p>
        </div>
        <span className={`pill ${pillClass}`}>{pillLabel}</span>
      </div>

      <div className="htm-meta">
        <span>Submitted: {formatPortalDate(app.submitted)}</span>
        <span>Category: {app.cat}</span>
        <span>Stage: {app.stage}</span>
        <span>
          Location: {app.dist}, {app.state}
        </span>
      </div>

      {finalSubmission ? (
        <div className="htm-banner ok">
          <strong>Final Submission locked.</strong> All team members have verified themselves. No
          further changes can be made to the application or team members.
        </div>
      ) : isLead ? (
        <div className="htm-banner warn">
          <strong>Pending Member Verification (not Final Submission yet).</strong> This application
          will only be marked as Final Submission once all team members verify themselves from their
          Participant Dashboard. Until then, you can add or remove team members below (all other
          application details are locked).
          {!summary.sizeValid && (
            <div>
              At least {summary.minMembers} team member(s) are required for {app.cat} before Final
              Submission.
            </div>
          )}
        </div>
      ) : hasDeclinedInvite ? (
        <div className="htm-banner info">
          You declined the invitation to join this team. You can now{' '}
          <strong>Register as a New Team</strong> for this hackathon using your registered email as
          the Team Lead.
        </div>
      ) : (
        <div className="htm-banner info">
          Your team application is awaiting verification from all members before it is marked Final
          Submission. Only the Team Lead can add or remove team members until everyone verifies.
        </div>
      )}

      {error && <div className="adm-banner err">{error}</div>}
      {notice && <div className="adm-banner ok">{notice}</div>}

      <div className="htm-members">
        {app.members.map((member, index) => {
          const invStatus = getMemberInviteStatus(member, app);
          const badgeTone =
            member.lead || invStatus === 'accepted'
              ? 'open'
              : invStatus === 'declined'
                ? 'bad'
                : 'soon';
          const badgeText = member.lead
            ? 'Team Lead · Verified'
            : invStatus === 'accepted'
              ? 'Verified'
              : invStatus === 'declined'
                ? 'Declined'
                : 'Pending verification';

          return (
            <div key={`${member.email}-${index}`} className="htm-member-row">
              <div className="htm-member-info">
                <div className="htm-member-name">
                  <span>{member.name || 'Unnamed member'}</span>
                  <span className={`pill ${badgeTone}`}>{badgeText}</span>
                </div>
                <div className="htm-member-meta">
                  {member.email}
                  {member.role ? ` · ${member.role}` : ''}
                  {member.org ? ` · ${member.org}` : ''}
                </div>
              </div>

              {canEditMembers && !member.lead && index > 0 && (
                <div className="htm-member-actions">
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    disabled={busy}
                    onClick={() => void handleRemoveMember(index)}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {canEditMembers && (
        <div className="htm-add-box">
          <h3>
            Manage Team Members ({app.members.length}/{summary.maxMembers})
          </h3>
          {app.members.length >= summary.maxMembers ? (
            <p className="muted" style={{ margin: 0 }}>
              Maximum team size ({summary.maxMembers}) reached. Remove a member above if you need to
              replace someone.
            </p>
          ) : (
            <form onSubmit={(e) => void handleAddMember(e)}>
              <div className="fgrid">
                <div className="fld">
                  <label>
                    Member name <span className="req">*</span>
                  </label>
                  <input
                    required
                    value={name}
                    placeholder="Full name"
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="fld">
                  <label>
                    Member email <span className="req">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    placeholder="member@example.com"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="fld">
                  <label>Role (optional)</label>
                  <input
                    value={role}
                    placeholder="e.g. Packaging Engineer"
                    onChange={(e) => setRole(e.target.value)}
                  />
                </div>
                <div className="fld">
                  <label>Institution / Organisation (optional)</label>
                  <input
                    value={org}
                    placeholder="Optional"
                    onChange={(e) => setOrg(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-navy btn-sm" disabled={busy}>
                  <Ic name="users" size={14} /> {busy ? 'Adding...' : '+ Add team member'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="form-actions">
        {hasDeclinedInvite && onRegisterNewTeam && (
          <button
            type="button"
            className="btn btn-honey btn-sm"
            onClick={onRegisterNewTeam}
          >
            <Ic name="rocket" size={14} /> Register as a New Team
          </button>
        )}
        <Link to={getDashboardPathForRole(user.role)} className="btn btn-navy btn-sm">
          <Ic name="home" size={14} /> Open Participant Dashboard
        </Link>
        <Link to={`/hackathons/${app.hack}/results`} className="btn btn-s btn-sm">
          <Ic name="trophy" size={14} /> View Results
        </Link>
      </div>
    </div>
  );
}
