const supabase = require('../config/supabase');
const { keyManager } = require('../config/gemini');

// V3 #1 — RAG vector layer. Everything here degrades to a no-op until the
// 009_rag.sql migration (pgvector + document_chunks + match_chunks) is applied.

const EMBED_MODEL = 'gemini-embedding-001'; // text-embedding-004 was retired
const MAX_CHUNKS_PER_DOC = 50;
const CHUNK_TARGET = 800; // chars — roughly a dense paragraph

// Paragraph-aware chunking: packs paragraphs up to ~CHUNK_TARGET chars
function chunkText(text) {
  const paras = text.split(/\n\s*\n|\r\n\s*\r\n/).map((p) => p.trim()).filter((p) => p.length > 40);
  const chunks = [];
  let current = '';
  for (const p of paras) {
    if (current && current.length + p.length > CHUNK_TARGET) {
      chunks.push(current);
      current = p;
    } else {
      current = current ? `${current}\n${p}` : p;
    }
    if (chunks.length >= MAX_CHUNKS_PER_DOC) break;
  }
  if (current && chunks.length < MAX_CHUNKS_PER_DOC) chunks.push(current);
  return chunks;
}

// REST call — the SDK's embedContent doesn't expose outputDimensionality,
// which we need so vectors match the 768-dim column in 009_rag.sql.
// (Cosine distance is norm-invariant, so truncated dims need no re-normalising.)
// Uses keyManager for rotation; retries once on quota/503 with key rotation (E5).
async function embed(text) {
  for (let attempt = 0; attempt < 2; attempt++) {
    // Pull the active key through the same rotation pool as the rest of the AI layer
    const key = process.env[`GEMINI_API_KEY${attempt === 0 ? '' : '_' + (attempt + 1)}`]
      || process.env.GEMINI_API_KEY;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: `models/${EMBED_MODEL}`,
          content: { parts: [{ text: text.slice(0, 8000) }] },
          outputDimensionality: 768,
        }),
      }
    );
    if (res.ok) return (await res.json()).embedding.values;
    const body = await res.text();
    if ((res.status === 429 || res.status === 503) && attempt === 0) {
      keyManager.rotate();
      await new Promise(r => setTimeout(r, 500));
      continue;
    }
    throw new Error(`embedding failed: ${res.status} ${body.slice(0, 200)}`);
  }
}

// Fire-and-forget from the upload pipeline — never blocks or fails an upload
async function indexDocument(documentId, userId, text) {
  try {
    const chunks = chunkText(text);
    if (chunks.length === 0) return { indexed: 0 };

    const rows = [];
    for (let i = 0; i < chunks.length; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 150)); // spread quota
      const embedding = await embed(chunks[i]);
      rows.push({ document_id: documentId, user_id: userId, content: chunks[i], embedding });
    }

    const { error } = await supabase.from('document_chunks').insert(rows);
    if (error) {
      // Table arrives with 009 — quietly skip until then
      console.warn('[RAG] chunk insert failed (run 009_rag.sql?):', error.message);
      return { indexed: 0 };
    }
    console.log(`[RAG] indexed ${rows.length} chunks for document ${documentId}`);
    return { indexed: rows.length };
  } catch (err) {
    console.warn('[RAG] indexing failed (non-fatal):', err.message);
    return { indexed: 0 };
  }
}

// Semantic search over the user's notes; [] until 009 is applied or nothing indexed
async function search(userId, query, topK = 3) {
  try {
    const queryEmbedding = await embed(query);
    const { data, error } = await supabase.rpc('match_chunks', {
      query_embedding: queryEmbedding,
      match_user_id: userId,
      match_count: topK,
    });
    if (error) return [];
    // Similarity floor keeps unrelated notes from polluting grounded answers
    return (data || []).filter((c) => c.similarity > 0.4);
  } catch {
    return [];
  }
}

module.exports = { indexDocument, search, chunkText };
