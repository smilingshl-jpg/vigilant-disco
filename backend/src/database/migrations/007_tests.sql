-- 007_tests.sql — Custom Test Builder (V2 #2)
-- Run in Supabase SQL editor after 006_v2_features.sql.

CREATE TABLE IF NOT EXISTS test_attempts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  config      JSONB NOT NULL,            -- { concepts, counts, tac, difficulty, time_limit }
  total       SMALLINT NOT NULL,
  correct     SMALLINT NOT NULL,
  score       SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
  by_type     JSONB,                     -- { mcq: {total, correct, avg}, ... }
  by_tac      JSONB,                     -- { K: {total, correct, avg}, ... }
  time_taken  INTEGER,                   -- seconds
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_attempts_user ON test_attempts(user_id);
