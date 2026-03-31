-- performance.sql — Aggregated performance table
CREATE TABLE IF NOT EXISTS performance (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES users(id) ON DELETE CASCADE,
  concept       VARCHAR(255) NOT NULL,
  tac_type      CHAR(1) CHECK (tac_type IN ('T', 'A', 'C')),
  avg_score     NUMERIC(5,2) DEFAULT 0,
  attempt_count INTEGER DEFAULT 0,
  last_updated  TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, concept, tac_type)
);
