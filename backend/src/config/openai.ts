// openai.ts — OpenAI client configuration
//
// Exports a pre-configured OpenAI client instance using the official SDK.
// Reads OPENAI_API_KEY from process.env (validated by env.ts).
//
// Models used:
//   - Question generation:  gpt-4o           (best reasoning)
//   - Answer evaluation:    gpt-4o           (nuanced grading)
//   - Concept extraction:   gpt-4o-mini      (fast + cheap)
//   - Embeddings:           text-embedding-3-small
//
// Usage: import { openai } from '../config/openai'

import OpenAI from 'openai'

export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export const MODELS = {
  generation:  'gpt-4o',
  evaluation:  'gpt-4o',
  extraction:  'gpt-4o-mini',
  embeddings:  'text-embedding-3-small',
}
