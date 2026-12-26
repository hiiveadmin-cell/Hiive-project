ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS partner_category TEXT;

ALTER TABLE mentors
  ADD COLUMN IF NOT EXISTS partner_id TEXT;

CREATE INDEX IF NOT EXISTS idx_mentors_partner
  ON mentors(partner_id);

ALTER TABLE jury_members
  ADD COLUMN IF NOT EXISTS partner_id TEXT;

CREATE INDEX IF NOT EXISTS idx_jury_members_partner
  ON jury_members(partner_id);
