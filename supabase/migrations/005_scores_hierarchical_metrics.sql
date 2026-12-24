ALTER TABLE scores
  ADD COLUMN IF NOT EXISTS hackathon_id TEXT REFERENCES hackathons(id),
  ADD COLUMN IF NOT EXISTS category_scores JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS category_justifications JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS max_possible_total NUMERIC(6,2) NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS recommendation_reason TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS jury_notes TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;

UPDATE scores s
SET hackathon_id = a.hackathon_id
FROM applications a
WHERE s.application_id = a.id
  AND s.hackathon_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_scores_category_scores
  ON scores USING GIN(category_scores);

CREATE INDEX IF NOT EXISTS idx_scores_hackathon
  ON scores(hackathon_id);
