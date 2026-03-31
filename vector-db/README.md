# Vector Database

This folder contains configuration and setup scripts for the vector database used in the RAG pipeline.

## v1 (MVP): Supabase pgvector
Use the built-in `vector` extension in PostgreSQL (already enabled in schema.sql).
No extra service needed — vectors stored alongside relational data.

### Setup
```sql
CREATE EXTENSION IF NOT EXISTS "vector";
ALTER TABLE concepts ADD COLUMN embedding vector(1536);
ALTER TABLE documents ADD COLUMN embedding vector(1536);
```

## v2 (Advanced): Pinecone
Switch to Pinecone for dedicated vector search at scale.

### Config
- `pinecone.config.ts` — index name, dimension (1536), metric (cosine)
- `pinecone.client.ts` — Pinecone SDK client singleton

### Index Structure
- Index name: `ai-study-coach`
- Dimension: 1536 (OpenAI text-embedding-3-small)
- Metric: cosine
- Metadata: `{ documentId, userId, concept, chunkIndex }`
