# Architecture

## System Overview

```
Browser (React + Vite)
    ↕ REST API (JSON)
Express Server (Node.js)
    ↕
OpenAI / Claude API    Supabase / PostgreSQL
```

## Component Responsibilities

| Layer | Responsibility |
|---|---|
| Frontend pages | Route-level views, state composition |
| Frontend features | Business logic, API orchestration |
| Frontend components | Reusable UI elements |
| Backend controllers | HTTP request/response handling |
| Backend services | Business logic and DB operations |
| Backend AI chains | Multi-step AI pipeline orchestration |
| Database models | Data access layer |
