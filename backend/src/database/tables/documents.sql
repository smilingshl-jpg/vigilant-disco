-- documents.sql — Documents table
CREATE TABLE IF NOT EXISTS documents (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(255) NOT NULL,
  file_path  TEXT NOT NULL,
  status     VARCHAR(50) DEFAULT 'pending', -- pending | processing | done | error
  created_at TIMESTAMP DEFAULT NOW()
);
