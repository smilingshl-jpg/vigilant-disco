-- attempts.sql — Attempts table
CREATE TABLE IF NOT EXISTS attempts (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID REFERENCES users(id) ON DELETE CASCADE,
  question_id    UUID REFERENCES questions(id) ON DELETE CASCADE,
  student_answer TEXT NOT NULL,
  score          SMALLINT CHECK (score BETWEEN 0 AND 100),
  feedback       TEXT,
  created_at     TIMESTAMP DEFAULT NOW()
);
