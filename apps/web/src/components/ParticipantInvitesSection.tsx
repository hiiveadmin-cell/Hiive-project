import { hackShort, type InviteDecision, type PendingTeamInvite } from '@hiive/shared';
import { formatPortalDate } from '../lib/mentorPortal';
import { Ic } from './Icons';

interface ParticipantInvitesSectionProps {
  invites: PendingTeamInvite[];
  busyRef: string | null;
  error: string;
  onRespond: (ref: string, decision: InviteDecision) => void;
}

export function ParticipantInvitesSection({
  invites,
  busyRef,
  error,
  onRespond,
}: ParticipantInvitesSectionProps) {
  if (invites.length === 0) return null;

  return (
    <section className="pt-invites">
      <div className="pt-invites-head">
        <div>
          <h3>Pending Team Verifications ({invites.length})</h3>
          <p>
            Verify your participation below. An application is only marked as Final Submission once every added member verifies themselves.
          </p>
        </div>
      </div>

      {error && <div className="adm-banner err">{error}</div>}

      <div className="pt-invite-list">
        {invites.map(({ app, member, lead }) => {
          const isBusy = busyRef === app.ref;
          return (
            <article key={`${app.ref}-${member.email}`} className="pt-invite-card">
              <div className="pt-invite-top">
                <div>
                  <div className="mt-ref">
                    {app.ref} · {hackShort(app.hack)}
                  </div>
                  <h4>
                    Team {app.team} — {app.title}
                  </h4>
                </div>
                <span className="mt-status-pill soon">Verification pending</span>
              </div>

              <div className="pt-invite-meta">
                <span>
                  Invited by <strong>{lead?.name || 'Team Lead'}</strong>
                  {lead?.email ? ` (${lead.email})` : ''}
                </span>
                <span>Role: {member.role || 'Team Member'}</span>
                <span>Submitted {formatPortalDate(app.submitted)}</span>
              </div>

              <div className="pt-invite-actions">
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  disabled={isBusy}
                  onClick={() => onRespond(app.ref, 'accepted')}
                >
                  <Ic name="check" size={14} /> {isBusy ? 'Verifying...' : 'Verify & Accept'}
                </button>
                <button
                  type="button"
                  className="btn btn-s btn-sm"
                  disabled={isBusy}
                  onClick={() => onRespond(app.ref, 'declined')}
                >
                  Decline
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
