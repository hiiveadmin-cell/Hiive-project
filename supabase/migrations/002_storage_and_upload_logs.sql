INSERT INTO storage.buckets (id, name, public)
VALUES ('submissions', 'submissions', FALSE), ('mentor', 'mentor', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS upload_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_id TEXT NOT NULL,
  actor_email TEXT,
  bucket TEXT NOT NULL CHECK (bucket IN ('submissions', 'mentor')),
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  size_mb NUMERIC(8,2) NOT NULL DEFAULT 0,
  mime_type TEXT,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('application', 'mentor')),
  entity_ref TEXT,
  field_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('signed_url_issued', 'uploaded', 'failed', 'viewed')),
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_upload_logs_created ON upload_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_upload_logs_bucket_ref ON upload_logs(bucket, entity_ref);
CREATE INDEX IF NOT EXISTS idx_upload_logs_path ON upload_logs(storage_path);

ALTER TABLE upload_logs ENABLE ROW LEVEL SECURITY;
