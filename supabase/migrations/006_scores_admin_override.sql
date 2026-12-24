ALTER TABLE scores
  ADD COLUMN IF NOT EXISTS evaluator_role TEXT;

UPDATE scores s
SET evaluator_role = p.role::TEXT
FROM profiles p
WHERE s.evaluator_id = p.id
  AND s.evaluator_role IS NULL;
