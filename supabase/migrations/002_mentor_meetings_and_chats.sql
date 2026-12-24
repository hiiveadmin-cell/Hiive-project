CREATE TABLE IF NOT EXISTS mentor_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  mentor_id UUID REFERENCES mentors(id) ON DELETE SET NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_by_label TEXT NOT NULL DEFAULT 'Mentor',
  title TEXT NOT NULL,
  meet_link TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_mins INT NOT NULL DEFAULT 45 CHECK (duration_mins BETWEEN 10 AND 480),
  agenda TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mentor_meetings_app ON mentor_meetings(application_id, scheduled_at);

CREATE TABLE IF NOT EXISTS mentor_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  sender_profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role user_role NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mentor_chats_app ON mentor_chat_messages(application_id, created_at);

ALTER TABLE mentor_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE mentor_chat_messages ENABLE ROW LEVEL SECURITY;