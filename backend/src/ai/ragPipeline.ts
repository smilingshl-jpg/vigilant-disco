// ragPipeline.ts — Retrieval Augmented Generation pipeline
//
// This is the core intelligence layer. Instead of sending the whole document
// to the AI, RAG retrieves only the most relevant chunks before generating.
//
// Flow:
//   1. User requests a question about concept X
//   2. generateEmbedding(concept) → query vector
//   3. vectorSearch(queryVector, documentId) → top 3–5 relevant text chunks
//   4. Build context: join chunks as "Reference material: ..."
//   5. Pass context + concept + difficulty to questionGenerator
//
// retrieveContext(concept: string, documentId: string): Promise<string>
//   → Returns the most relevant document chunks as a single context string.
//
// vectorSearch(queryVector: number[], documentId: string, topK: number): Promise<Chunk[]>
//   → Queries vector DB for nearest neighbours filtered by documentId.
