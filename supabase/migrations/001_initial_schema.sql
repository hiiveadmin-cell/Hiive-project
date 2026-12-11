-- HiiVE Platform Initial PostgreSQL Schema (Supabase / PostgreSQL 16)
-- Region: Mumbai (ap-south-1)
-- Run via: supabase db push  OR  psql $DATABASE_URL -f 001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Enums
CREATE TYPE user_role AS ENUM ('superadmin', 'admin', 'jury', 'partner', 'mentor', 'participant');
CREATE TYPE app_status AS ENUM ('submitted', 'eligible', 'ineligible', 'shortlisted', 'waitlisted', 'notselected');
CREATE TYPE mentor_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE eval_avail_status AS ENUM ('y', 'm', 'n');
CREATE TYPE result_type AS ENUM ('shortlist', 'final');
CREATE TYPE result_status AS ENUM ('draft', 'published');

-- 2. Hackathons & Criteria
CREATE TABLE hackathons (
  id TEXT PRIMARY KEY,
  domain_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'soon', 'closed')),
  mentor_choice BOOLEAN NOT NULL DEFAULT TRUE,
  team_size_min INT NOT NULL DEFAULT 1,
  team_size_max INT NOT NULL DEFAULT 5,
  title_en TEXT NOT NULL,
  title_mr TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_mr TEXT NOT NULL,
  criteria_source TEXT NOT NULL,
  criteria JSONB NOT NULL, -- [{ key, label, weight, minScore }]
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Staff / Console Profiles (linked to Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE, -- links to auth.users(id) in Supabase Auth
  legacy_id TEXT UNIQUE,    -- e.g. 'u1', 'u2' for seed mapping
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  mobile TEXT,
  role user_role NOT NULL,
  hackathon_scope TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], -- ['*'] or ['biodegradable-packaging']
  mentor_id UUID,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  last_sign_in_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);

-- 4. Mentors
CREATE TABLE mentors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_code TEXT UNIQUE NOT NULL, -- e.g. HIV-MN-204511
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
  prev_mentored TEXT,
  prev_mentored_details TEXT,
  domains TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  expertise_areas TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  research_summary TEXT NOT NULL,
  publications_count INT DEFAULT 0,
  patents_count INT DEFAULT 0,
  scholar_url TEXT,
  bio TEXT NOT NULL,
  hackathons TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  hours_per_month TEXT NOT NULL, -- '2-4' | '5-8' | '9-16' | '16+'
  mentoring_mode TEXT NOT NULL,  -- 'online' | 'inperson' | 'both'
  languages TEXT[] NOT NULL DEFAULT ARRAY['en']::TEXT[],
  cv_file_path TEXT,
  status mentor_status NOT NULL DEFAULT 'pending',
  decided_by UUID REFERENCES profiles(id),
  decided_at TIMESTAMPTZ,
  decision_reason TEXT,
  decision_note TEXT,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mentors_status ON mentors(status);
CREATE INDEX idx_mentors_hacks ON mentors USING GIN(hackathons);

-- 5. Hackathon Applications
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_code TEXT UNIQUE NOT NULL, -- e.g. HIV-HK-LG-1001
  hackathon_id TEXT NOT NULL REFERENCES hackathons(id),
  idempotency_key TEXT UNIQUE,
  team_name TEXT NOT NULL,
  idea_title TEXT NOT NULL,
  category TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  pincode TEXT NOT NULL,
  stage TEXT NOT NULL,
  domain_label TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  proposed_solution TEXT NOT NULL,
  technology_approach TEXT,
  production_support TEXT, -- 'yes' | 'no'
  production_details TEXT,
  previous_work JSONB NOT NULL DEFAULT '[]'::JSONB,
  previous_work_files TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  deck_meta JSONB,   -- { name, mb, storagePath }
  video_meta JSONB,  -- { name, mb, sec, storagePath }
  answers JSONB NOT NULL DEFAULT '[]'::JSONB,
  citizenship_declared BOOLEAN NOT NULL DEFAULT FALSE,
  mentor_mode TEXT NOT NULL DEFAULT 'assign', -- 'assign' | 'choose'
  mentor_preferences UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  status app_status NOT NULL DEFAULT 'submitted',
  screened_by UUID REFERENCES profiles(id),
  screened_at TIMESTAMPTZ,
  ineligible_reason TEXT,
  ineligible_note TEXT,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_apps_hack_status ON applications(hackathon_id, status);
CREATE INDEX idx_apps_district ON applications(district);
CREATE INDEX idx_apps_category ON applications(category);
CREATE INDEX idx_apps_submitted ON applications(submitted_at DESC);

-- 6. Team Members (PII isolated for RBAC)
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  is_lead BOOLEAN NOT NULL DEFAULT FALSE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT,
  organisation TEXT,
  role_or_course TEXT,
  prev_doc_type TEXT,
  prev_doc_path TEXT,
  linkedin_url TEXT,
  id_type TEXT NOT NULL,
  id_file_path TEXT,
  address_proof_path TEXT,
  member_order INT NOT NULL DEFAULT 1
);

CREATE INDEX idx_members_app ON team_members(application_id);

-- 7. Jury Scores & Conflict-of-Interest Recusals
CREATE TABLE scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  evaluator_id UUID NOT NULL REFERENCES profiles(id),
  criteria_scores JSONB NOT NULL DEFAULT '{}'::JSONB, -- { A: 8, B: 7, ... }
  weighted_total NUMERIC(5,2),
  recommendation TEXT,
  comment TEXT,
  no_coi_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  state TEXT NOT NULL CHECK (state IN ('draft', 'submitted', 'recused')),
  recusal_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(application_id, evaluator_id)
);

CREATE INDEX idx_scores_app ON scores(application_id);
CREATE INDEX idx_scores_eval ON scores(evaluator_id);

-- 8. Mentor Assignments & Mentoring Sessions
CREATE TABLE mentor_assignments (
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES profiles(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (application_id, mentor_id)
);

CREATE TABLE mentoring_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  mentor_id UUID NOT NULL REFERENCES mentors(id),
  logged_by UUID REFERENCES profiles(id),
  session_date DATE NOT NULL,
  duration_mins INT NOT NULL CHECK (duration_mins BETWEEN 10 AND 480),
  mode TEXT NOT NULL CHECK (mode IN ('online', 'inperson', 'phone')),
  notes TEXT NOT NULL,
  next_steps TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_msessions_app ON mentoring_sessions(application_id);

-- 9. Evaluation Scheduling
CREATE TABLE evaluation_rounds (
  hackathon_id TEXT PRIMARY KEY REFERENCES hackathons(id),
  round_name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('online', 'inperson')),
  venue_or_link TEXT,
  date_from DATE,
  date_to DATE,
  response_due DATE,
  mins_per_team INT NOT NULL DEFAULT 20,
  availability_requested_at TIMESTAMPTZ,
  availability_requested_by UUID REFERENCES profiles(id),
  last_reminder_at TIMESTAMPTZ,
  draft_note TEXT
);

CREATE TABLE jury_availability (
  hackathon_id TEXT NOT NULL REFERENCES evaluation_rounds(hackathon_id) ON DELETE CASCADE,
  jury_id UUID NOT NULL REFERENCES profiles(id),
  slots JSONB NOT NULL DEFAULT '{}'::JSONB, -- { "2026-11-23|am": "y" | "m" | "n" }
  note TEXT,
  responded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (hackathon_id, jury_id)
);

CREATE TABLE evaluation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hackathon_id TEXT NOT NULL REFERENCES evaluation_rounds(hackathon_id) ON DELETE CASCADE,
  slot_key TEXT NOT NULL, -- "2026-11-24|am"
  jury_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  team_refs TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
);

CREATE TABLE evaluation_notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hackathon_id TEXT NOT NULL REFERENCES evaluation_rounds(hackathon_id) ON DELETE CASCADE,
  sent_by UUID REFERENCES profiles(id),
  channels TEXT[] NOT NULL,
  teams_count INT NOT NULL,
  jury_count INT NOT NULL,
  kind TEXT NOT NULL,
  note TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Shortlist & Results
CREATE TABLE results (
  hackathon_id TEXT PRIMARY KEY REFERENCES hackathons(id),
  type result_type NOT NULL DEFAULT 'shortlist',
  status result_status NOT NULL DEFAULT 'draft',
  config JSONB NOT NULL,     -- { type, n, wait, minEval }
  selected_rows JSONB NOT NULL DEFAULT '[]'::JSONB,
  waitlist_rows JSONB NOT NULL DEFAULT '[]'::JSONB,
  generated_by UUID REFERENCES profiles(id),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_by UUID REFERENCES profiles(id),
  published_at TIMESTAMPTZ
);

-- 11. Public Center Visits & Grievances
CREATE TABLE center_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_code TEXT UNIQUE NOT NULL,
  center_name TEXT NOT NULL,
  visit_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  visitors_count INT NOT NULL CHECK (visitors_count BETWEEN 1 AND 50),
  purpose TEXT NOT NULL,
  visitor_type TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT NOT NULL,
  organisation TEXT,
  id_type TEXT,
  domain_interest TEXT NOT NULL,
  notes TEXT,
  accessibility_needed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE grievances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT UNIQUE NOT NULL,
  grievance_type TEXT NOT NULL,
  category TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  attachment_path TEXT,
  status TEXT NOT NULL DEFAULT 'under_review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Immutable Audit Log
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id UUID REFERENCES profiles(id),
  actor_label TEXT NOT NULL, -- 'system', 'public', or profile name
  action TEXT NOT NULL,
  details TEXT DEFAULT ''
);

CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);

-- 13. Row-Level Security (RLS) — Defence in Depth
ALTER TABLE hackathons ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentoring_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE jury_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE center_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read access for hackathons and published results only
CREATE POLICY "Public can read hackathons" ON hackathons FOR SELECT USING (TRUE);
CREATE POLICY "Public can read published results" ON results FOR SELECT USING (status = 'published');
CREATE POLICY "Public can read approved mentors" ON mentors FOR SELECT USING (status = 'approved');
-- All console writes and PII reads go through Express API using Supabase service_role key
-- after strict RBAC verification, or authenticated Supabase RLS policies.
