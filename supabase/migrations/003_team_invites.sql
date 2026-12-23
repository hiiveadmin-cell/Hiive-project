ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS registration_complete BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE team_members
  ADD COLUMN IF NOT EXISTS invite_status TEXT NOT NULL DEFAULT 'accepted';

ALTER TABLE team_members
  ADD COLUMN IF NOT EXISTS invite_responded_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_team_members_email_invite
  ON team_members(email, invite_status);
