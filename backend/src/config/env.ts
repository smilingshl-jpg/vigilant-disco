// env.ts — Environment variable validation and export
//
// Reads all required env vars at startup.
// Throws a clear error on missing values so the app fails fast.
//
// Required variables:
//   OPENAI_API_KEY     — OpenAI API key
//   DATABASE_URL       — PostgreSQL connection string
//   JWT_SECRET         — Secret for signing JWTs (min 32 chars)
//   PORT               — Server port (default: 5000)
//
// Optional:
//   SUPABASE_URL       — Supabase project URL (for pgvector)
//   SUPABASE_ANON_KEY  — Supabase anon key
//   PINECONE_API_KEY   — Pinecone key (v2 vector DB)

export const env = {
  OPENAI_API_KEY:    requireEnv('OPENAI_API_KEY'),
  DATABASE_URL:      requireEnv('DATABASE_URL'),
  JWT_SECRET:        requireEnv('JWT_SECRET'),
  PORT:              process.env.PORT ?? '5000',
  SUPABASE_URL:      process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  PINECONE_API_KEY:  process.env.PINECONE_API_KEY,
}

function requireEnv(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(`Missing required environment variable: ${key}`)
  return value
}
