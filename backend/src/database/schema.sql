-- AI Study Coach - Supabase SQL Schema
-- Run this entire file in: Supabase Dashboard -> SQL Editor -> New Query -> Run

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- USERS
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name          VARCHAR(100) NOT NULL,
  approved      BOOLEAN NOT NULL DEFAULT false,
  learning_goal TEXT,
  timezone      VARCHAR(64),
  daily_target  SMALLINT DEFAULT 10 CHECK (daily_target BETWEEN 1 AND 100),
  onboarded     BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- MIGRATION: run this if the table already exists
-- ALTER TABLE users ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT false;

-- DOCUMENTS
CREATE TABLE IF NOT EXISTS documents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name     VARCHAR(255) NOT NULL,
  file_type     VARCHAR(20) NOT NULL,
  text_content  TEXT,
  status        VARCHAR(20) DEFAULT 'pending',
  error_message TEXT,
  subject       VARCHAR(100),
  storage_path  VARCHAR(500),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- MIGRATION: run this if the table already exists
-- ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_path VARCHAR(500);

-- CONCEPTS
CREATE TABLE IF NOT EXISTS concepts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id   UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          VARCHAR(255) NOT NULL,
  difficulty    SMALLINT DEFAULT 2 CHECK (difficulty BETWEEN 1 AND 5),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- QUESTIONS
CREATE TABLE IF NOT EXISTS questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concept_id    UUID REFERENCES concepts(id) ON DELETE SET NULL,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept_name  VARCHAR(255) NOT NULL,
  question_text TEXT NOT NULL,
  answer        TEXT NOT NULL,
  explanation   TEXT NOT NULL,
  hint          TEXT,
  difficulty    SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  tac_type      CHAR(1) NOT NULL CHECK (tac_type IN ('K','A','T','C')),
  question_type VARCHAR(20) NOT NULL DEFAULT 'short_answer',
  options       JSONB,
  correct_option CHAR(1),
  source        VARCHAR(20) NOT NULL DEFAULT 'generated' CHECK (source IN ('generated','extracted')),
  bookmarked    BOOLEAN DEFAULT FALSE,
  hints         JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- MIGRATION: run this if the table already exists
-- ALTER TABLE questions ADD COLUMN IF NOT EXISTS source VARCHAR(20) NOT NULL DEFAULT 'generated' CHECK (source IN ('generated','extracted'));

-- ATTEMPTS
CREATE TABLE IF NOT EXISTS attempts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id    UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  student_answer TEXT NOT NULL,
  correct        BOOLEAN NOT NULL,
  score          SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
  time_taken     INTEGER,
  feedback       TEXT,
  confidence     TEXT CHECK (confidence IN ('low', 'medium', 'high')),
  hints_used     SMALLINT DEFAULT 0 CHECK (hints_used BETWEEN 0 AND 3),
  skipped        BOOLEAN DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- SKILL PROFILE
CREATE TABLE IF NOT EXISTS skill_profile (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept          VARCHAR(255) NOT NULL,
  tac_type         CHAR(1) NOT NULL CHECK (tac_type IN ('K','A','T','C')),
  accuracy         NUMERIC(5,2) DEFAULT 0,
  difficulty_level SMALLINT DEFAULT 2,
  attempt_count    INTEGER DEFAULT 0,
  last_updated     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, concept, tac_type)
);

-- TICKETS
CREATE TABLE IF NOT EXISTS tickets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name   VARCHAR(100),
  user_email  VARCHAR(255),
  type        VARCHAR(20) NOT NULL DEFAULT 'feedback' CHECK (type IN ('feedback','complaint','bug','feature')),
  subject     VARCHAR(255) NOT NULL,
  message     TEXT NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tickets_user   ON tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);

-- LESSONS (AI-generated structured lessons)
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

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_documents_user   ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_concepts_doc     ON concepts(document_id);
CREATE INDEX IF NOT EXISTS idx_concepts_user    ON concepts(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_user   ON questions(user_id);
CREATE INDEX IF NOT EXISTS idx_attempts_user    ON attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_skill_user       ON skill_profile(user_id);
CREATE INDEX IF NOT EXISTS idx_lessons_user_concept ON lessons(user_id, concept_name);
CREATE INDEX IF NOT EXISTS idx_questions_bookmarked ON questions(user_id) WHERE bookmarked;

-- TEST ATTEMPTS (Custom Test Builder — V2 #2)
CREATE TABLE IF NOT EXISTS test_attempts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  config      JSONB NOT NULL,
  total       SMALLINT NOT NULL,
  correct     SMALLINT NOT NULL,
  score       SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
  by_type     JSONB,
  by_tac      JSONB,
  time_taken  INTEGER,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_test_attempts_user ON test_attempts(user_id);

-- CHAT MESSAGES (persistent tutor chat — V3 #6)
CREATE TABLE IF NOT EXISTS chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON chat_messages(user_id, created_at);

-- PASSWORD RESETS (hashed token, 1h expiry, single-use)
CREATE TABLE IF NOT EXISTS password_resets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used        BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_resets_token ON password_resets(token_hash);
