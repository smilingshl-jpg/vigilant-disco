-- 009_rag.sql — RAG vector system (V3 #1/#2)
-- Run in Supabase SQL editor. Requires the pgvector extension (first line).
-- NOTE: only documents uploaded AFTER this migration get embedded; re-upload
-- older documents to index them.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS document_chunks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  embedding   vector(768),          -- Gemini text-embedding-004
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chunks_user ON document_chunks(user_id);

-- Cosine-similarity search scoped to one user
CREATE OR REPLACE FUNCTION match_chunks(
  query_embedding vector(768),
  match_user_id   uuid,
  match_count     int DEFAULT 3
)
RETURNS TABLE (id uuid, document_id uuid, content text, similarity float)
LANGUAGE sql STABLE AS $$
  SELECT id, document_id, content, 1 - (embedding <=> query_embedding) AS similarity
  FROM document_chunks
  WHERE user_id = match_user_id AND embedding IS NOT NULL
  ORDER BY embedding <=> query_embedding
  LIMIT match_count;
$$;
