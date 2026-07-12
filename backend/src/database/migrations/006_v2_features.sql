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
