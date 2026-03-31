// embeddings.ts — Document embedding generator
// Uses OpenAI text-embedding-3-small model.
//
// generateEmbedding(text: string): Promise<number[]>
//   → Sends text to OpenAI Embeddings API, returns 1536-dim vector.
//
// generateChunkEmbeddings(chunks: string[]): Promise<number[][]>
//   → Batch embeds multiple chunks (respects API rate limits with delay).
//
// cosineSimilarity(a: number[], b: number[]): number
//   → Computes similarity between two vectors (0–1). Used in RAG retrieval.
//
// Vectors are stored in Supabase pgvector or Pinecone (see vector-db/).
