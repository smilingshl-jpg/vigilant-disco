-- 006_v2_features.sql — V2 easy wins: confidence tracking (#9), bookmarking (#8),
-- hint ladder (#7), skipped-question persistence (Issue #19).
-- Run in Supabase SQL editor. Features degrade gracefully until this is applied
-- (attempt rows just skip saving the new fields).

ALTER TABLE attempts  ADD COLUMN IF NOT EXISTS confidence TEXT CHECK (confidence IN ('low', 'medium', 'high'));
ALTER TABLE attempts  ADD COLUMN IF NOT EXISTS hints_used SMALLINT DEFAULT 0 CHECK (hints_used BETWEEN 0 AND 3);
ALTER TABLE attempts  ADD COLUMN IF NOT EXISTS skipped    BOOLEAN DEFAULT FALSE;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS bookmarked BOOLEAN DEFAULT FALSE;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS hints      JSONB;

-- Fast lookup of a user's bookmarked questions
CREATE INDEX IF NOT EXISTS idx_questions_bookmarked ON questions(user_id) WHERE bookmarked;

-- Profile expansion (Issue #12)
ALTER TABLE users ADD COLUMN IF NOT EXISTS learning_goal TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS timezone      VARCHAR(64);
ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_target  SMALLINT DEFAULT 10 CHECK (daily_target BETWEEN 1 AND 100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarded     BOOLEAN DEFAULT FALSE;
