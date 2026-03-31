-- questions.sql — Questions table
CREATE TABLE IF NOT EXISTS questions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  text        TEXT NOT NULL,
  answer      TEXT NOT NULL,
  explanation TEXT,
  difficulty  SMALLINT CHECK (difficulty BETWEEN 1 AND 5),
  tac_type    CHAR(1) CHECK (tac_type IN ('T', 'A', 'C')),
  concept     VARCHAR(255),
  created_at  TIMESTAMP DEFAULT NOW()
);
