# System Architecture

## Tech Stack (v2 — Final Decision)

### Frontend
- Next.js (App Router) + TypeScript
- Tailwind CSS + ShadCN UI
- Recharts (charts)

### Backend
- Node.js + Express + TypeScript
- Prisma ORM

### AI Layer
- OpenAI API (gpt-4o + text-embedding-3-small)
- Document embeddings
- Vector search

### Storage
- PostgreSQL (relational data)
- Vector DB: Pinecone or Supabase pgvector (embeddings)

---

## Processing Flow

```
User Upload
    ↓
File Processor
    ↓
Text Extraction
    ↓
Embedding Generator
    ↓
Knowledge Storage
    ↓
Question Generator
    ↓
Adaptive Engine
    ↓
User Quiz Interface
```

---

## Architecture Style

Modular AI pipeline. Each stage is independent and testable.

## Major Modules

| Module | Responsibility |
|---|---|
| Frontend | UI, state management, API calls |
| API | Request routing, auth, validation |
| AI Engine | Prompt building, OpenAI calls, response parsing |
| Question Engine | Question generation, TAC classification, difficulty |
| Adaptive Engine | Skill scoring, difficulty adjustment, concept selection |
| File Processor | Upload handling, OCR, text extraction, chunking |
| Database | Persistence for users, documents, questions, attempts |

---

## Deployment (future)

- Frontend: Vercel
- Backend: Railway or Render
- DB: Supabase
- Vector DB: Pinecone or Supabase pgvector
- File Storage: Supabase Storage or AWS S3
