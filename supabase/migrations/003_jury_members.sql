CREATE TABLE IF NOT EXISTS jury_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_code TEXT UNIQUE NOT NULL,
  salutation TEXT,
  full_name TEXT NOT NULL,
  gender TEXT,
  nationality TEXT DEFAULT 'indian',
  email TEXT UNIQUE NOT NULL,
  mobile TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Maharashtra',
  city TEXT NOT NULL,
  linkedin_url TEXT,
  id_type TEXT NOT NULL,
  id_file_path TEXT,
  photo_path TEXT,
  education JSONB NOT NULL DEFAULT '[]'::JSONB,
  certifications JSONB NOT NULL DEFAULT '[]'::JSONB,
  cert_files TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  assoc_org BOOLEAN NOT NULL DEFAULT TRUE,
  org_name TEXT,
  org_type TEXT,
  designation TEXT,
  department TEXT,
  org_city TEXT,
  org_since TEXT,
  org_email TEXT,
  noc_file_path TEXT,
  freelance_status TEXT,
  experience_years INT NOT NULL DEFAULT 0,
  prev_judged TEXT,
  prev_judged_details TEXT,
  domains TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  expertise_areas TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  research_summary TEXT NOT NULL DEFAULT '',
  publications_count INT DEFAULT 0,
  patents_count INT DEFAULT 0,
  scholar_url TEXT,
  bio TEXT NOT NULL DEFAULT '',
  hackathons TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  evaluation_mode TEXT NOT NULL DEFAULT 'both',
  languages TEXT[] NOT NULL DEFAULT ARRAY['en']::TEXT[],
  cv_file_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decided_by UUID REFERENCES profiles(id),
  decided_at TIMESTAMPTZ,
  decision_reason TEXT,
  decision_note TEXT,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jury_members_status ON jury_members(status);
CREATE INDEX IF NOT EXISTS idx_jury_members_hacks ON jury_members USING GIN(hackathons);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS jury_id UUID;

ALTER TABLE jury_members ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'jury_members'
      AND policyname = 'Public can read approved jury'
  ) THEN
    CREATE POLICY "Public can read approved jury" ON jury_members FOR SELECT USING (status = 'approved');
  END IF;
END $$;