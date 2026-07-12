-- Migration 004: Create lessons table for AI-generated structured lessons

CREATE TABLE IF NOT EXISTS lessons (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept_name VARCHAR(255) NOT NULL,
  difficulty   SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  tac_type     CHAR(1) NOT NULL CHECK (tac_type IN ('K','A','T','C')),
  content      JSONB NOT NULL,
  view_count   INTEGER DEFAULT 1,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, concept_name, difficulty, tac_type)
);

CREATE INDEX IF NOT EXISTS idx_lessons_user_concept ON lessons(user_id, concept_name);
