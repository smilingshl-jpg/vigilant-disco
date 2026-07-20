# Don's Den — AI Study Coach

An adaptive AI-powered study tool that generates TAC-categorised questions
from uploaded documents, grades answers, and tracks performance over time.

## Features
- Document upload & AI concept extraction (PDF, images via OCR)
- Adaptive question generation (TAC framework: Knowledge / Application / Thinking / Communication)
- Real-time answer grading & structured explanations
- Worked examples & lessons library
- Performance analytics dashboard (skill radar, quiz history)

## Tech Stack
- Frontend: React 18 + Vite + Tailwind + KaTeX
- Backend: Node.js + Express
- AI: Google Gemini (`gemini-2.0-flash`)
- Database: Supabase (PostgreSQL)

## Setup
Requires Node.js 18+.

1. `cp backend/.env.example backend/.env` and fill in keys (Gemini API keys, JWT secret, Supabase credentials)
2. Apply the SQL in `backend/src/database/schema.sql` and `backend/src/database/migrations/` to your Supabase project
3. `cd backend && npm install && npm run dev` (port 5000)
4. `cd frontend && npm install && npm run dev` (Vite dev server)

## Docs
- [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md) — full roadmap & architecture
- [PROJECT_STATUS.md](PROJECT_STATUS.md) — current state, issues, build order
1212
