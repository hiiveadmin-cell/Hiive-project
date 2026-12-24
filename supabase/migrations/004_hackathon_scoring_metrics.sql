CREATE TABLE IF NOT EXISTS hackathon_scoring_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hackathon_id TEXT NOT NULL REFERENCES hackathons(id) ON DELETE CASCADE,
  category_code TEXT NOT NULL,
  category_name TEXT NOT NULL,
  category_max_score NUMERIC(6,2) NOT NULL CHECK (category_max_score > 0),
  category_order INT NOT NULL DEFAULT 1,
  metric_key TEXT NOT NULL,
  metric_label TEXT NOT NULL,
  max_score NUMERIC(6,2) NOT NULL CHECK (max_score > 0),
  metric_order INT NOT NULL DEFAULT 1,
  is_default BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (hackathon_id, metric_key)
);

CREATE INDEX IF NOT EXISTS idx_scoring_metrics_hack
  ON hackathon_scoring_metrics(hackathon_id, category_order, metric_order);

ALTER TABLE hackathon_scoring_metrics ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'hackathon_scoring_metrics'
      AND policyname = 'Public can read hackathon scoring metrics'
  ) THEN
    CREATE POLICY "Public can read hackathon scoring metrics"
      ON hackathon_scoring_metrics FOR SELECT USING (TRUE);
  END IF;
END $$;

INSERT INTO hackathon_scoring_metrics (
  hackathon_id,
  category_code,
  category_name,
  category_max_score,
  category_order,
  metric_key,
  metric_label,
  max_score,
  metric_order,
  is_default
)
SELECT
  h.id,
  m.category_code,
  m.category_name,
  m.category_max_score,
  m.category_order,
  m.metric_key,
  m.metric_label,
  m.max_score,
  m.metric_order,
  TRUE
FROM hackathons h
CROSS JOIN (
  VALUES
    ('PR', 'Problem Relevance', 20, 1, 'PR_1', 'Alignment with Legrand''s packaging problem', 8, 1),
    ('PR', 'Problem Relevance', 20, 1, 'PR_2', 'Understanding of requirements (3-year shelf life, existing packing lines, product scope)', 6, 2),
    ('PR', 'Problem Relevance', 20, 1, 'PR_3', 'Market and industry relevance', 6, 3),
    ('FE', 'Feasibility', 10, 2, 'FE_1', 'Technical approach and roadmap', 4, 1),
    ('FE', 'Feasibility', 10, 2, 'FE_2', 'Team capability and lab / resource access', 3, 2),
    ('FE', 'Feasibility', 10, 2, 'FE_3', 'Testing plan achievable by Month 10', 3, 3),
    ('IN', 'Innovation', 30, 3, 'IN_1', 'Novelty of material or process', 15, 1),
    ('IN', 'Innovation', 30, 3, 'IN_2', 'Differentiation from existing bio-based alternatives', 10, 2),
    ('IN', 'Innovation', 30, 3, 'IN_3', 'Depth of technical insight', 5, 3),
    ('EB', 'Environmental Benefit', 20, 4, 'EB_1', 'Bio-based content and biodegradation pathway (target 90% or more)', 8, 1),
    ('EB', 'Environmental Benefit', 20, 4, 'EB_2', 'No microplastics or toxic residue; clear end-of-life route', 6, 2),
    ('EB', 'Environmental Benefit', 20, 4, 'EB_3', 'Carbon footprint and LCA advantage over plastic', 6, 3),
    ('IP', 'IP & Originality', 20, 5, 'IP_1', 'Originality and freedom to operate', 8, 1),
    ('IP', 'IP & Originality', 20, 5, 'IP_2', 'Patentability and IP potential', 7, 2),
    ('IP', 'IP & Originality', 20, 5, 'IP_3', 'Clear ownership and plagiarism check result', 5, 3)
) AS m(
  category_code,
  category_name,
  category_max_score,
  category_order,
  metric_key,
  metric_label,
  max_score,
  metric_order
)
ON CONFLICT (hackathon_id, metric_key) DO NOTHING;
