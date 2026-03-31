# Infrastructure

Deployment and infrastructure configuration.

## Services

| Service | Platform | Purpose |
|---|---|---|
| Frontend | Vercel | Next.js deployment |
| Backend | Railway or Render | Node.js API server |
| Database | Supabase | PostgreSQL + pgvector |
| File Storage | Supabase Storage | Uploaded documents |
| Vector DB | Pinecone (v2) | Embedding search |

## Environment Variables

Copy `.env.example` to `.env` and fill in all values before running locally.
For production: set vars in Vercel dashboard (frontend) and Railway (backend).

## Future Files
- `docker-compose.yml` — local development with Docker
- `railway.toml` — Railway deployment config
- `vercel.json` — Vercel routing config
