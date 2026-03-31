-- skill_profile.sql — Per-user, per-concept, per-TAC skill tracking (v2)
-- Replaces the old performance.sql table.
-- Stores separate scores for each TAC type so the adaptive engine
-- can identify exactly which question TYPE the student struggles with.

CREATE TABLE IF NOT EXISTS skill_profile (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id              UUID REFERENCES users(id) ON DELETE CASCADE,
  concept              VARCHAR(255) NOT NULL,

  -- Individual TAC type scores (0–100 rolling average)
  knowledge_score      NUMERIC(5,2) DEFAULT 0,   -- K type
  application_score    NUMERIC(5,2) DEFAULT 0,   -- A type
  thinking_score       NUMERIC(5,2) DEFAULT 0,   -- T type
  communication_score  NUMERIC(5,2) DEFAULT 0,   -- C type

  -- Derived overall score (weighted: K×0.2, A×0.4, T×0.3, C×0.1)
  overall_score        NUMERIC(5,2) GENERATED ALWAYS AS (
    knowledge_score * 0.2 +
    application_score * 0.4 +
    thinking_score * 0.3 +
    communication_score * 0.1
  ) STORED,

  -- Current adaptive difficulty for this concept (1–5)
  difficulty_level     SMALLINT DEFAULT 2 CHECK (difficulty_level BETWEEN 1 AND 5),

  -- Total attempts for this concept (all TAC types combined)
  attempt_count        INTEGER DEFAULT 0,

  last_updated         TIMESTAMP DEFAULT NOW(),

  UNIQUE(user_id, concept)
);

-- Index for fast lookup by user
CREATE INDEX IF NOT EXISTS idx_skill_profile_user ON skill_profile(user_id);

-- Index for finding weakest concepts quickly
CREATE INDEX IF NOT EXISTS idx_skill_profile_overall ON skill_profile(user_id, overall_score ASC);
