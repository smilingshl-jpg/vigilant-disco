# AI Study Coach — Master Plan
> Last updated: June 8, 2026 | Auto-reviewed weekly

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Current Status](#3-current-status)
4. [Phase Completion (V1 Build)](#4-phase-completion-v1-build)
5. [Version Roadmap V1–V4](#5-version-roadmap-v1v4)
6. [TAC Framework](#6-tac-framework)
7. [Question Intelligence Engine (QIE)](#7-question-intelligence-engine-qie)
8. [8 Planned Features](#8-8-planned-features)
9. [Improvement & Upgrade Tasks](#9-improvement--upgrade-tasks)
10. [Feature Build Order](#10-feature-build-order)
11. [Personal Tasks (from Any.do)](#11-personal-tasks-from-anydo)

---

## 1. Project Overview

**AI Study Coach** is a full-stack AI-powered adaptive learning platform. Students upload study notes, and the system generates personalized quiz questions using an adaptive engine that continuously adjusts difficulty, question type, and concept focus based on the student's performance.

**Core Concept:** Upload notes → AI extracts concepts → Generates adaptive questions (4 types, 6 difficulty levels) → Grades answers → Tracks skill profile → Adjusts next question

**Design Name:** Don's Den

---

## 2. Tech Stack

### Actual (Current Codebase)
| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| State | React Context + hooks |
| Charts | Recharts |
| Math rendering | KaTeX |
| Backend | Node.js + Express |
| AI | Google Gemini (`gemini-2.0-flash`) via `@google/generative-ai` |
| Database | PostgreSQL via Supabase |
| File Storage | Supabase Storage |
| Auth | JWT (stored in localStorage — **needs migration to httpOnly cookie**) |
| OCR | Tesseract.js |
| File parsing | OfficeParser, pdf-parse |

### Target Architecture (from SYSTEM_ARCHITECTURE.md)
- Frontend → Next.js (App Router) + TypeScript + ShadCN UI
- Backend → Node.js + Express + TypeScript + Prisma ORM
- Vector DB → Supabase pgvector or Pinecone
- Deployment → Vercel (frontend), Railway/Render (backend), Supabase (DB)

### AI Migration Status
- **From:** OpenAI (`openai` npm package, `gpt-4o`)
- **To:** Google Gemini (`@google/generative-ai`, `gemini-2.0-flash`)
- **Status:** In Progress (v1c task)

---

## 3. Current Status

| Area | Status |
|------|--------|
| V1 Overall | ~90% Complete |
| Phases 1–6 | ✅ Done |
| Phase 7 (Adaptive Difficulty) | 🔄 Partial — `adaptiveService.js` fully implemented (137 lines, wired to `skill_profile` table); util/frontend engine stubs still empty (9th week) |
| Phase 8 (Performance Tracking) | ✅ Done — Grade Dashboard shipped; SkillRadar now added to Progress tab (Dashboard.jsx wired to TAC data) |
| Skip / Session-End Flow | 🆕 Complete (unstaged) — full skip queue, session-end modal (stats + Practice Skipped), progress bar (SESSION_TARGET=8), FeedbackPanel dual-button at target; all end-to-end wired |
| Upload Page Redesign | 🆕 Complete (unstaged) — renamed "My Files", cloud_upload icon, "Choose Files" button, filter/sort controls, wider layout |
| Gemini Migration | 🔄 Mostly Done — aiService complete, TTL cache + rate limiting added; `openai.js` rename + `.env.example` still outstanding |
| AI Service Hardening | ✅ In progress — express-rate-limit on AI routes, in-memory TTL cache for explanations + study plans |
| Grading Pipeline | ✅ Structured output format shipped (df93616), condensed explanations (aea7f1c) |
| Admin Panel | ✅ Shipped — Admin.jsx + adminRoutes.js committed |
| Model Routing | ✅ ROLE_MODELS + fallback chain live in aiService.js |
| Unstaged Working-Set | ⚠️ 22 code files modified + 4 new untracked source files (~952 insertions, 258 deletions incl. MASTER_PLAN.md) — uncommitted since April 15 (54 days / ~7.7 weeks). Working-set grew significantly: Lessons feature + WorkedExample + FileViewer added June 3. |
| README.md | ⚠️ Unresolved merge conflict markers present |
| V2 Features | ⏳ Planned |
| V3 Features | ⏳ Planned |
| V4 Features | ⏳ Planned |

---

## 4. Phase Completion (V1 Build)

### Phase 1 — Auth ✅
- [x] User registration and login
- [x] JWT middleware
- [x] Protected routes

### Phase 2 — Dashboard Layout ✅
- [x] 3-panel layout (LeftSidebar, MainPanel, RightSidebar)
- [x] TopBar with navigation
- [x] Responsive skeleton

### Phase 3 — Upload ✅
- [x] File upload to backend
- [x] AI concept extraction pipeline
- [x] ConceptViewer display

### Phase 4 — AI Question Generation ✅
- [x] Question generation from concept + difficulty
- [x] QuestionCard with KaTeX rendering
- [x] TAC type selection

### Phase 5 — Answer Checking ✅
- [x] AnswerInput submission
- [x] AI grading pipeline
- [x] FeedbackPanel with score + hint

### Phase 6 — Explanation Panel ✅
- [x] AI explanation on demand
- [x] AIChat tutor

### Phase 7 — Adaptive Difficulty 🔄 Partial
- [x] `adaptiveService.js` full implementation — `getNextParams`, `getWeakestConcept`, `updateSkillProfile`, `getPerformanceSummary` (137 lines, wired to Supabase `skill_profile` + `attempts` tables, includes difficulty-adjustment formula + 3-in-a-row reset)
- [ ] `backend/src/utils/difficultyEngine.js` — still a 3-line comment stub
- [ ] `backend/src/utils/tacEngine.js` — still a 3-line comment stub
- [ ] `frontend/src/features/quiz/AdaptiveEngine.js` — still a 4-line comment stub
- [ ] Decide: delete the stubs and route callers to `adaptiveService`, or port logic from the service into the engine utilities

### Phase 8 — Performance Tracking ✅ Done
- [x] PerformanceChart (Recharts bar chart)
- [x] SkillRadar (Recharts radar chart)
- [x] Performance API endpoints — `performanceController.js` (111 lines) + `performanceRoutes.js` shipped in commit ec8648d
- [x] Grade Dashboard — Progress + History tabs (commit ec8648d)
- [x] ConceptProgressBar, QuizHistoryList, TACBreakdownBars components shipped

### Gemini Migration 🔄 Mostly Done
- [x] Uninstall `openai`, install `@google/generative-ai` (config/openai.js now uses `@google/generative-ai`)
- [ ] Rename `config/openai.js` → `gemini.js` (content is Gemini, filename still openai.js)
- [x] Rewrite all AI functions in `aiService.js` (extractConcepts, extractQuestions, generateQuestion, gradeAnswer, explainConcept, chat, generateStudyPlan — all fully on Gemini)
- [x] Multi-key rotation implemented (GEMINI_API_KEY through GEMINI_API_KEY_6)
- [x] Model fallback chain implemented (Gemini 3.x → 2.5 → 2.0 fallback per role)
- [x] `server.js` env alias confirmed — `GEMINI_KEY` → `GEMINI_API_KEY` fallback present (line 5)
- [x] Quota exhaustion mitigation — commit a7beb29 reduced upstream call rate
- [x] Rate limiting — `express-rate-limit` added to AI + question routes (commit 1f71281)
- [x] Response caching — in-memory TTL cache for explainConcept (24h) + generateStudyPlan (10min) (commit 1f71281)
- [x] Structured grading output format (commit df93616)
- [x] Condensed AI explanations (commit aea7f1c)
- [ ] Update `.env.example` (file does not exist — needs creation)
- [ ] Test all AI endpoints end-to-end

---

## 5. Version Roadmap V1–V4

### V1 — Foundation (Core AI Learning Platform) ~75% done
Auth, Dashboard, Upload, AI Question Generation, Answer Checking, Explanation Panel, Adaptive Difficulty (Phase 7), Performance Tracking (Phase 8)

### V2 — Intelligent (Next Target)
- [ ] Full adaptive engine (Phase 7 completion)
- [ ] Skill profile with TAC breakdown
- [ ] Custom Test Builder *(Feature #2)*
- [ ] Agent & Model Routing Control *(Feature #3)*
- [ ] Per-Model Context Injection *(Feature #4)*
- [ ] Question Saver from notes *(Feature #7)*
- [ ] Direct Note-Question Testing *(Feature #8)*
- [ ] Hint Ladder (3-level hints)
- [ ] Question bookmarking
- [ ] Confidence tracking
- [ ] Skill heatmap
- [ ] Auth & Security Hardening *(Improvement #1)*
- [ ] Input Validation Pipeline *(Improvement #2)*
- [ ] Account Management (email verify + password reset) *(Improvement #3)*
- [ ] File Upload Pipeline Hardening *(Improvement #4)*
- [ ] AI Service Hardening (timeouts, batching) *(Improvement #6)*
- [ ] Error Handling Standardization *(Improvement #9)*
- [ ] User Profile & Settings *(Improvement #12)*
- [ ] Documentation Overhaul *(Improvement #15)*

### V3 — AI Tutor Platform
- [ ] External Question Sourcing *(Feature #1)*
- [ ] Graphing Calculator *(Feature #5)*
- [ ] Math Tools: Quadratic Solver + Simplifier *(Feature #6)*
- [ ] RAG-Locked Explanations *(Feature #6)*
- [ ] Full RAG Vector System *(Improvement #5 + #7)*
- [ ] Redis Caching Layer *(Improvement #5)*
- [ ] Database Optimization *(Improvement #7)*
- [ ] TypeScript Full Migration *(Improvement #8)*
- [ ] Testing Suite *(Improvement #10)*
- [ ] Observability Stack *(Improvement #11)*
- [ ] Export & Analytics Dashboard *(Improvement #13)*
- [ ] AI Tutor Chat (upgraded)
- [ ] Concept Relationship Mapping
- [ ] Learning Path Generator
- [ ] Exam Mode

### V4 — Advanced Learning Platform
- [ ] Spaced Repetition Engine
- [ ] Mistake Pattern Clustering
- [ ] Performance Prediction
- [ ] Study Planner AI
- [ ] Gamification (XP, streaks, achievements)
- [ ] Interactive Step-by-Step Solutions
- [ ] Offline / PWA Support *(Improvement #14)*
- [ ] Concept Dependency Graph

---

## 6. TAC Framework

TAC is the question classification system used by the adaptive engine. It ensures students practice all cognitive levels rather than just memorisation. Based on the Canadian education curriculum.

| Category | Focus | Tests |
|----------|-------|-------|
| **K — Knowledge** | Definitions, formulas, facts | Recall and recognition |
| **A — Application** | Apply concepts to concrete problems | Procedural fluency |
| **T — Thinking** | Multi-step, novel scenarios | Higher-order reasoning |
| **C — Communication** | Explain and justify reasoning | Conceptual depth and articulation |

### When to Use Each Type
- **K:** When student is new to a concept, or repeatedly failing A/T questions
- **A:** After K understanding is shown; most common type in regular practice
- **T:** When student has strong A scores; for exam prep; challenge mode
- **C:** For deepening understanding; writing-based assessment

### TAC Balancing Target
The adaptive engine should maintain balance across K/A/T/C while prioritising based on detected weaknesses.

---

## 7. Question Intelligence Engine (QIE)

### Adaptive Pipeline
```
User answers question
    → Evaluation AI analyzes answer
    → Skill profile updated
    → Weakness detected
    → Next question decided (selection priority)
    → Question generated + hints prepared
    → Delivered to user
```

### Question Selection Priority
1. Fix active weaknesses (TAC imbalance or concept failure)
2. Reinforce recently studied topics (short-term retention)
3. Introduce next concept in learning path
4. Maintain TAC balance
5. Apply spaced repetition for older concepts

### Difficulty Scale (6 Levels)
| Level | Name | Description |
|-------|------|-------------|
| L1 | Recall | Basic definition or fact |
| L2 | Basic Apply | Single-step application |
| L3 | Multi-Step | Multiple steps required |
| L4 | Complex Reasoning | Non-obvious path to answer |
| L5 | Transfer Learning | Apply concept in novel context |
| L6 | Challenge / Proof | Proof or open-ended challenge |

### Full Question Object Schema
```json
{
  "id": "uuid",
  "question_text": "...",
  "question_type": "multiple_choice | short_answer | written | multi_step | graph",
  "TAC_type": "K | T | A | C",
  "difficulty_level": 1,
  "concept": "Derivatives",
  "subconcept": "Chain Rule",
  "prerequisites": ["limits", "basic_derivatives"],
  "learning_objective": "Apply chain rule to composite functions",
  "options": ["a", "b", "c", "d"],
  "correct_answer": "b",
  "alternate_answers": [],
  "solution_steps": ["step 1...", "step 2..."],
  "explanation": "...",
  "common_mistakes": ["forgetting to multiply by inner derivative"],
  "hint_level_1": "Think about what the outer function is",
  "hint_level_2": "What rule applies to f(g(x))?",
  "hint_level_3": "Multiply derivative of outer × derivative of inner",
  "estimated_time": 120,
  "cognitive_load_score": 3,
  "generated_from": "AI | Document | Manual",
  "adaptation_reason": "Weakness reinforcement | Difficulty increase | Concept review | Diagnostic"
}
```

---

## 8. 8 Planned Features

### Feature #1 — External Question Sourcing
**Version:** V3 | **Difficulty:** Medium

**Goal:** When a user uploads notes on a topic, search the web for additional practice questions on those concepts (questions only, not extra information).

**Subtasks:**
- [ ] Build `TopicExtractor` that pulls main concepts from uploaded notes
- [ ] Create `WebQuestionSearchService` — queries Khan Academy, OpenStax, Google/Bing Custom Search API
- [ ] Build scraper/parser to extract question text from retrieved pages
- [ ] AI filtering pass — classify scraped content as question vs. not-a-question
- [ ] Deduplication check against existing question bank
- [ ] Store approved external questions with source URL + topic tag
- [ ] Add "Include web questions" toggle in study session UI
- [ ] Show source attribution badge on external questions

---

### Feature #2 — Custom Test Builder
**Version:** V2 | **Difficulty:** Medium

**Goal:** A dedicated Test Mode where the user picks exactly how many of each question type, sets a time limit, and gets a full score report with per-type and per-TAC breakdown.

**Subtasks:**
- [ ] Build `TestBuilderPage` — number inputs per question type, topic filter, TAC toggles, time limit
- [ ] Create `TestConfigSchema` — the config object that defines a test
- [ ] Build `TestGenerationService` — batch-generate all questions from config
- [ ] Build `TestSession` component — timer, progress indicator, locked answers
- [ ] Build `TestResultsPage` — per-type scores, missed questions, retry missed
- [ ] Store test attempts in `test_attempts` table
- [ ] Link test results to skill profile (adaptive engine)

---

### Feature #3 — Agent & Model Routing Control
**Version:** V2 | **Difficulty:** Hard

**Goal:** Lock specific AI models to specific tasks. Settings panel with per-task model dropdowns and a hard lock toggle.

**Model Registry Target:**
```
questionGeneration  → gemini-2.0-flash
answerGrading       → gemini-2.0-flash
explanationGen      → gemini-2.0-pro (more detailed)
tutorChat           → gemini-2.0-flash
conceptExtraction   → gemini-2.0-flash
```

**Subtasks:**
- [ ] Define `ModelRegistry` — config file mapping task types to model names
- [ ] Build `ModelRouter` service — all AI calls go through router
- [ ] Add task-level logging — which model handled which task
- [ ] Build `ModelControlPanel` in settings UI — dropdown + lock toggle per task
- [ ] Persist model config in DB across sessions
- [ ] Write unit tests confirming each task routes to correct model

---

### Feature #4 — Per-Model Skills & Context Injection
**Version:** V2 | **Difficulty:** Hard

**Goal:** Each model/agent gets a custom system prompt with curriculum rules, student context, and format constraints. A `ContextInjector` appends live user data at runtime.

**Subtasks:**
- [ ] Define `SystemPromptLibrary` — base prompts per role (generator, grader, explainer, tutor)
- [ ] Build `ContextInjector` — appends skill level, recent mistakes, curriculum at runtime
- [ ] Create `PromptBuilder` utility: `basePrompt + context + taskPrompt`
- [ ] Version-control system prompts in DB with rollback
- [ ] Build `PromptTestingPanel` in dev/admin UI
- [ ] Document each system prompt in `docs/PROMPT_LIBRARY.md`

---

### Feature #5 — Graphing Calculator
**Version:** V3 | **Difficulty:** Medium

**Goal:** Embedded interactive graphing calculator during study sessions. AI questions can auto-load function expressions. Collapses into a sidebar; full-screen on mobile.

**Subtasks:**
- [ ] Evaluate libraries: Desmos API (recommended), Function Plot, Mathbox
- [ ] Build `GraphingCalculator` React component wrapping chosen library
- [ ] Add collapsible side panel / modal in StudySession
- [ ] Allow AI questions to pre-load a function expression into the calc
- [ ] Add "snap to question" button — loads function from active question
- [ ] Mobile-friendly: full-screen calculator on small screens

---

### Feature #6 — Math Tools + RAG-Locked Explanations
**Version:** V3 | **Difficulty:** Hard

**Goal:** Quadratic solver, algebraic simplifier, and a "no hallucination" explanation mode that pulls only from the student's uploaded notes via vector retrieval.

**Subtasks:**
- [ ] Build `QuadraticSolverComponent` — a/b/c inputs, full KaTeX step-by-step working
- [ ] Handle all discriminant cases (real, complex, repeated roots)
- [ ] Integrate `math.js` for `SimplifierComponent` — expand, factor, combine like terms
- [ ] Add `sourceOnly: true` flag to explanation AI prompt
- [ ] Run RAG retrieval before explanation — pull top-3 note chunks
- [ ] Inject retrieved chunks as `[SOURCE CONTEXT]` in prompt
- [ ] Add "Sourced from your notes" badge in UI for RAG explanations
- [ ] Lock explanation output to strict JSON schema: `steps + source_quote + confidence`

---

### Feature #7 — Question Saver from Notes
**Version:** V2 | **Difficulty:** Medium

**Goal:** AI automatically detects existing questions in uploaded notes (exercises, review problems, chapter questions) and saves them to the question bank after student review.

**Subtasks:**
- [ ] Build `QuestionDetectorAI` — classify lines as `is_question`, `question_type`, `concept_tags`, `difficulty`
- [ ] Run detector over all document chunks post-upload
- [ ] Build `QuestionExtractionPipeline` — chunk → detect → dedup → tag → store
- [ ] Build `ExtractedQuestionsReviewUI` — approve/discard per question, edit text + tags
- [ ] Save approved questions to `saved_questions` with `source: "notes"` flag
- [ ] Show "Found X questions in your notes" count on Upload page
- [ ] Add bulk approve / bulk discard actions

---

### Feature #8 — Direct Note-Question Testing
**Version:** V2 | **Difficulty:** Easy (depends on #7)

**Goal:** Option to be tested specifically on questions extracted from your own notes rather than AI-generated ones. Supports mix mode and separate skill tracking.

**Subtasks:**
- [ ] Add "Test from my notes" toggle to StudySession start screen
- [ ] Filter question pool to `source: "notes"` when enabled
- [ ] Show "No note questions found" fallback message
- [ ] Add Mix mode: notes questions + AI questions blended
- [ ] Track note-question performance separately in skill profile
- [ ] Dashboard widget: "X questions from your notes ready to practice"

---

## 9. Improvement & Upgrade Tasks

These 15 groups were identified from a full codebase review (April 2026). Overlapping issues have been consolidated — each group addresses a connected set of problems.

> **Note:** Raw scan found 50+ individual issues. Deduplicated and connected into 15 actionable groups below.

---

### Improvement #1 — Auth & Security Hardening
**Version:** V2 | **Priority:** 🔴 Critical

Connected issues: CORS allow-all, JWT in localStorage, no security headers, no rate limiting on auth, no bcrypt config validation.

- [ ] Fix CORS `origin: true` → restrict to frontend domain only
- [ ] Move JWT storage from localStorage to httpOnly cookie + refresh token pattern
- [ ] Add `helmet` middleware for security headers (HSTS, X-Frame-Options, CSP)
- [ ] Add `express-rate-limit` on `/auth/login` and `/auth/register`
- [ ] Add minimum JWT_SECRET length validation on startup

---

### Improvement #2 — Input Validation Pipeline
**Version:** V2 | **Priority:** 🔴 Critical

Connected issues: validationMiddleware.js exists but not applied to any routes; no Zod/Joi schemas defined.

- [ ] Define Zod schemas for all POST/PATCH route bodies
- [ ] Apply validation middleware to all auth routes
- [ ] Apply validation middleware to question generation routes
- [ ] Apply validation middleware to document upload routes
- [ ] Return structured `{ field, message }` validation errors to frontend

---

### Improvement #3 — Account Management
**Version:** V2 | **Priority:** 🔴 Critical

Connected issues: "Forgot password?" link does nothing (Login.jsx line 96); no email verification on register.

- [ ] Set up transactional email service (Resend or SendGrid)
- [ ] Add email verification step on register
- [ ] Build `/auth/forgot-password` and `/auth/reset-password` endpoints
- [ ] Build `ForgotPasswordPage` and `ResetPasswordPage` in frontend
- [ ] Wire up the non-functional "Forgot password?" link

---

### Improvement #4 — File Upload Pipeline Hardening
**Version:** V2 | **Priority:** 🟠 High

Connected issues: Multer uses memory storage (OOM risk), no duplicate detection, no size enforcement, no processing timeout.

- [ ] Switch Multer to disk storage (temp dir with cleanup)
- [ ] Add SHA-256 hash deduplication — skip processing if hash already in DB
- [ ] Enforce per-file processing limits; reject or chunk files over threshold
- [ ] Add processing timeout → mark document as `status: 'error'` after 60s
- [ ] Handle "no concepts found" case gracefully with user-friendly message

---

### Improvement #5 — Redis Caching Layer
**Version:** V3 | **Priority:** 🟡 Medium

Connected issues: No DB query caching, no response compression, repeated concept lookups hit DB every time.

- [ ] Add Redis to backend (`ioredis` or `redis` npm package)
- [ ] Cache concept lookups per user (TTL: 1 hour)
- [ ] Cache AI-generated questions per concept+difficulty+type (TTL: 24 hours)
- [ ] Add gzip `compression()` middleware to Express
- [ ] Cache document metadata for repeated access

---

### Improvement #6 — AI Service Hardening
**Version:** V2 | **Priority:** 🟠 High

Connected issues: No timeout on Gemini calls (infinite loading), OCR blocks event loop, no retry logic, no request batching.

- [ ] Add `AbortController` timeout (30 seconds) to all Gemini API calls
- [ ] Move Tesseract.js OCR to Node.js Worker thread
- [ ] Batch question generation (5–10 per Gemini request)
- [ ] Add retry with exponential backoff on API rate limit / 5xx errors
- [ ] Handle AI returning malformed JSON — retry with lower temperature

---

### Improvement #7 — Database Optimization
**Version:** V3 | **Priority:** 🟡 Medium

Connected issues: No pagination on list endpoints, linear concept search in memory, no connection pool config, no migration system.

- [ ] Add `limit`/`offset` pagination to all list endpoints (documents, questions, attempts)
- [ ] Add Postgres full-text search (`tsvector` index) for concept search
- [ ] Configure Supabase connection pool size and idle timeout
- [ ] Set up Supabase Migrations for schema version control
- [ ] Add DB indexes on `user_id`, `document_id`, `created_at` columns

---

### Improvement #8 — TypeScript Full Migration
**Version:** V3 | **Priority:** 🟡 Medium

Connected issues: Backend mix of `.ts` and `.js` files; entire frontend in JSX with no type safety; no prop interfaces.

- [ ] Migrate remaining `.js` backend files to `.ts`
- [ ] Add TypeScript + Vite config to frontend
- [ ] Convert all frontend components from `.jsx` to `.tsx`
- [ ] Add TypeScript interfaces for all API response shapes
- [ ] Add component prop interfaces for all major components

---

### Improvement #9 — Error Handling Standardization
**Version:** V2 | **Priority:** 🟠 High

Connected issues: Some services throw, others return errors; no error class hierarchy; stack traces may leak; inconsistent frontend error display.

- [ ] Create error class hierarchy: `ValidationError`, `AuthError`, `NotFoundError`, `AIError`
- [ ] Standardize all services to throw typed errors caught by `errorMiddleware`
- [ ] Strip stack traces from error responses in production
- [ ] Add request ID header for tracing errors across logs
- [ ] Return structured `{ code, message }` error objects to frontend consistently

---

### Improvement #10 — Testing Suite
**Version:** V3 | **Priority:** 🟡 Medium

Connected issues: No test files exist anywhere in the project.

- [ ] Set up Jest + supertest for backend integration tests
- [ ] Set up Vitest for frontend unit/component tests
- [ ] Write tests for `aiService.js` (mock Gemini responses)
- [ ] Write tests for auth routes (register, login, JWT verify)
- [ ] Write tests for `gradingService` and `adaptiveEngine` logic
- [ ] Add GitHub Actions CI pipeline to run tests on push

---

### Improvement #11 — Observability Stack
**Version:** V3 | **Priority:** 🟡 Medium

Connected issues: No structured logging, no /health endpoint, no error tracking service, no metrics.

- [ ] Replace all `console.log/error` with Winston structured logger
- [ ] Add `/health` endpoint returning DB + AI service status
- [ ] Integrate Sentry (or similar) for error tracking
- [ ] Add Prometheus metrics endpoint (request counts, latency, AI cost)
- [ ] Set up uptime monitoring (Betterstack / UptimeRobot)

---

### Improvement #12 — User Profile & Settings
**Version:** V2 | **Priority:** 🟠 High

Connected issues: Profile page exists but minimal; no notification preferences; no onboarding for new users.

- [ ] Expand Profile page with: learning goals, timezone, study targets
- [ ] Add notification preferences (email reminders, study alerts)
- [ ] Add study reminder scheduling
- [ ] Wire profile updates to backend `PATCH /me` endpoint
- [ ] Add onboarding welcome modal / tour for first-time users

---

### Improvement #13 — Export & Analytics Dashboard
**Version:** V3 | **Priority:** 🟡 Medium

Connected issues: No export functionality; Dashboard shows basic stats only; no usage analytics.

- [ ] Add export to PDF for performance reports
- [ ] Add CSV export for full study history
- [ ] Build detailed analytics dashboard (time per concept, learning curve, retention)
- [ ] Add analytics event tracking (Mixpanel or Segment)

---

### Improvement #14 — Offline / PWA Support
**Version:** V4 | **Priority:** 🟢 Low

Connected issues: No service worker; no offline support; no install-to-device.

- [ ] Add `vite-plugin-pwa` to Vite config
- [ ] Add service worker for static asset caching
- [ ] Cache previous questions locally for offline review
- [ ] Add install-to-home-screen prompt on mobile

---

### Improvement #15 — Documentation Overhaul
**Version:** V2 | **Priority:** 🟠 High

Connected issues: README is 796 bytes; no Swagger/OpenAPI; no setup guide; no schema docs.

- [ ] Rewrite README with full setup guide (Node version, env vars, run commands)
- [ ] Add Swagger/OpenAPI annotations to all backend routes
- [ ] Create `schema.sql` with table descriptions and column comments
- [ ] Write Architecture Decision Records (ADRs) for key tech choices
- [ ] Add JSDoc comments to all service functions

---

## 10. Feature Build Order

Build in this order — each tier unlocks the next. Never start AI features before the DB and quiz engine are solid.

```
TIER 1 — Foundation (everything depends on this)
  Step 1:  Question Schema + DB Models
  Step 2:  Quiz Engine (render, submit, check)
  Step 3:  Results Tracking

TIER 2 — AI Core
  Step 4:  AI Question Generation (basic)
  Step 5:  Note Question Detection (Feature #7) — no AI dependency

TIER 3 — Smart Features
  Step 6:  Note-Question Testing (Feature #8) — depends on Step 5
  Step 7:  Custom Test Builder (Feature #2) — depends on Steps 2 + 4
  Step 8:  Model Routing + Context Injection (Features #3 & #4)

TIER 4 — Independent (add any time)
  Step 9:  Graphing Calculator (Feature #5)
  Step 10: Math Tools (Feature #6 partial)

TIER 5 — Needs RAG Infrastructure
  Step 11: RAG Vector System (Supabase pgvector)
  Step 12: RAG-Locked Explanations (Feature #6)
  Step 13: External Question Sourcing (Feature #1)

TIER 6 — Advanced Intelligence
  Step 14: Full Adaptive Engine
  Step 15: Skill Intelligence + Analytics
```

---

## 11. Personal Tasks (from Any.do)

Synced from Any.do — Personal list (10 active tasks) as of May 25, 2026.

| # | Task | Category | Priority | Subtasks |
|---|------|----------|----------|----------|
| 1 | Clean my room | Personal | Medium | — |
| 2 | Learn How to ship Automations | Study | High | — |
| 3 | 3D Model Charger | Personal | Low | 0/4 |
| 4 | Finish Chess Bot | Dev | High | 0/6 |
| 5 | Finish Euclid Question Automation | Dev | High | 0/4 |
| 6 | Upgrade Claude Code | Dev | Medium | 0/3 |
| 7 | Study For Quiz | Study | High | 0/3 |
| 8 | Start the Claude courses | Study | Medium | — |
| 9 | Review Math Notes | Study | Medium | — |
| 10 | Fix Openclaw | Dev | High | 0/2 |

**Changes since May 25, 2026 sync:**
- No tasks completed, added, or removed.
- All subtask counts unchanged: 3D Model Charger (0/4), Finish Chess Bot (0/6), Finish Euclid Question Automation (0/4), Upgrade Claude Code (0/3), Study For Quiz (0/3), Fix Openclaw (0/2). None of the 6 broken-down tasks has had a single subtask ticked off.
- Categories, priorities, and the rest of the list are unchanged. "Work on Website – Create UI / Get Running" still the only completed visible item.

> **Any.do Lists:** Personal (10), Work (0), Grocery List

---

## Weekly Review Checklist

This checklist runs automatically every week. Review and update this file accordingly.

- [x] Check current status of Phases 7 & 8 *(done — Phase 7 stubs still empty (9th week); Phase 8 unchanged; Lessons/WorkedExample/StructuredExplain new this week)*
- [x] Check Gemini migration progress *(done — no new commits; openai.js rename + backend/.env.example still outstanding; aiService.js gained workedExample + explainStructured + getLessons)*
- [x] Review any new code commits against improvement tasks *(done — no new commits since Apr 15; working-set now 22 modified + 4 new untracked; significant new development June 3 — see June 8 log)*
- [ ] Update task statuses in STUDIO.html *(manual — Vivek to action)*
- [x] Sync Personal tasks from Any.do *(skipped — Chrome extension not connected; carrying over May 25 / June 1 sync data)*
- [x] Identify the top 3 priority items for the next week *(see June 8 log below)*
- [x] Note any new bugs, blockers, or architecture decisions *(see June 8 log below)*

---

*Generated from: session analysis, codebase review (Apr 2026), FEATURE_PLAN.md, roadmap.md, SYSTEM_ARCHITECTURE.md, TAC_FRAMEWORK.md, Any.do sync*

---

## Weekly Review Log

### April 13, 2026

**Codebase changes detected since April 7:**
- **aiService.js** fully rewritten on Gemini — 7 functions implemented: `extractConcepts`, `extractQuestions`, `generateQuestion`, `gradeAnswer`, `explainConcept`, `chat`, `generateStudyPlan`. Includes per-role model assignments (`ROLE_MODELS`), 6-key rotation, and automatic model fallback chain (Gemini 3.x → 2.5 → 2.0).
- **config/openai.js** now fully Gemini-powered (uses `@google/generative-ai`). File rename to `gemini.js` is the only outstanding step.
- **PerformanceChart.jsx** and **SkillRadar.jsx** are fully implemented and renderable — marking Phase 8 frontend tasks complete.
- **New files added:** `Admin.jsx`, `adminRoutes.js`, `STUDIO.html`, `KANBAN.html`, `ROADMAP.html`, `GUIDE.md`, `PageTransition.jsx`, `AnimatedCounter.jsx`, `GEMINI_MIGRATION_PLAN.md` — significant UI and tooling investment this week.
- **Phase 7 stubs exist** but are empty: `difficultyEngine.js`, `tacEngine.js` (backend) and `AdaptiveEngine.js` (frontend) are all comment-only placeholders. Logic not yet written.
- **26 files modified** across frontend and backend (unstaged) — large working-set in progress, not yet committed.

**Any.do sync:** Skipped — requires interactive browser login. Personal task list carried over from April 7 (11 tasks unchanged).

**Session review:** No AI Study Coach-specific sessions found in recent session list. Prior relevant session was `adoring-pensive-wright` which created this MASTER_PLAN.md.

**Top 3 priorities for next week:**
1. 🔴 **Implement Phase 7 logic** — flesh out `difficultyEngine.js`, `tacEngine.js`, and `AdaptiveEngine.js` (currently all stubs). This is the key remaining blocker for V1 completion.
2. 🔴 **Rename `config/openai.js` → `gemini.js`** and update all imports + `.env.example`. Clean finish on the Gemini migration.
3. 🟠 **Commit the large working-set** — 26 modified files and 12 untracked files are unstaged. Commit to preserve the work on Admin panel, UI components, and aiService upgrades.

### April 20, 2026

**Codebase changes detected since April 13 (8 commits pushed Apr 14–15):**
- `96afe24` (Apr 14) — **UI Overhaul: Modern Design System & Typography (Phase 1–3)** — the massive unstaged working-set from last week is now committed. Includes Admin panel, STUDIO/KANBAN/ROADMAP HTML tools, GUIDE.md, and the MASTER_PLAN.md itself. 70+ files.
- `ec8648d` (Apr 14) — **Grade Dashboard with Progress & History tabs** — Phase 8 essentially complete. Adds `ConceptProgressBar.jsx`, `QuizHistoryList.jsx`, `TACBreakdownBars.jsx`; extends `performanceController.js` + `Dashboard.jsx`.
- `b2c9275` (Apr 14) — fix: Register boolean error, grading UI feedback, slow animations (authController + StudySession + Tailwind config).
- `df93616` (Apr 14) — **Structured grading output format** — applies to `gradingService.js` + `FeedbackPanel.jsx`. Partial progress on Improvement #9 (Error Handling Standardization).
- `f603ac3` (Apr 14) — Fix JSON parse for LaTeX, slow animations, LaTeX hover lag.
- `aea7f1c` (Apr 14) — Condensed AI-generated explanations.
- `a7beb29` (Apr 14) — Reduce Gemini API quota exhaustion.
- `1f71281` (Apr 15) — **Optimize Gemini API usage with caching and rate limiting** — adds `express-rate-limit` to `/ai` and `/questions`, and in-memory TTL cache (24h explain, 10min study-plan) in `aiService.js`. Partial progress on Improvement #5 (Redis Caching Layer) and #6 (AI Service Hardening).

**Phase 7 discovery:** The three engine stubs (`difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js`) are *still* 3-4 line comment placeholders — but `backend/src/services/adaptiveService.js` is a fully-implemented 137-line service covering `getNextParams`, `getWeakestConcept`, `updateSkillProfile` (with the 3-in-a-row reset rule), and `getPerformanceSummary`. Wired to Supabase `skill_profile` + `attempts`. **Open architectural question:** delete the stubs and route callers to `adaptiveService`, or port the logic into the engine utilities to match the plan.

**Remaining unstaged work (11 files):** README.md, server.js, QuizHistoryList.jsx, SkillRadar.jsx, LeftSidebar.jsx, AnswerInput.jsx, FeedbackPanel.jsx, Dashboard.jsx, StudySession.jsx, Upload.jsx, globals.css — smaller delta than last week but still material (~360 lines changed). Untracked: `.claude-memory.md`.

**Any.do sync:** Skipped again — scheduled run has no user present for interactive login. Personal list unchanged since April 7 (11 tasks).

**Session review:** No new AI-Study-Coach-specific sessions between Apr 13 and Apr 20. The previous weekly-review session (`quirky-focused-mendel`) ran on Apr 13 and produced the Apr 13 log above.

**New bugs / decisions observed:**
- Decision: quota pressure on Gemini is being managed at two layers (client-side rate limit + server-side caching) rather than switching to Redis — keeps the current V2 plan for Redis intact but unblocks immediate cost/reliability issues.
- Bug hints from commit messages: LaTeX parsing/hover, register boolean error, slow animations — all shipped fixes, none open.
- Gap: rate limiting is on AI routes only — `/auth/login` and `/auth/register` remain unlimited (Improvement #1 unchanged).

**Top 3 priorities for next week:**
1. 🔴 **Resolve the Phase 7 duplication** — either delete the three engine stubs and update docs to reflect `adaptiveService.js` as the real home, or migrate logic from the service into the engine utilities. Whichever path, update Phase 7 in this doc and close the tracking loop.
2. 🔴 **Finish the Gemini migration cleanup** — rename `config/openai.js` → `gemini.js`, update all `require('../config/openai')` imports, and create a `backend/.env.example` documenting `GEMINI_API_KEY`, `GEMINI_API_KEY_2..6`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
3. 🟠 **Commit the current 11-file working-set** and start Improvement #1 auth-route rate limiting (trivial given `express-rate-limit` is already a dep).

### April 29, 2026

**No new commits since April 15 (`1f71281`).** The same 11-file working-set that was unstaged at the April 20 review remains uncommitted. However, the diff shows that significant new work has been done *within* those files since last week's review — so the set has grown, not stalled.

**Key changes detected in the unstaged working-set (new since Apr 20):**

- **StudySession.jsx** (+149 lines net) — Major new UX features added:
  - Skip question system: `handleSkip()` appends skipped question to a `skippedQuestions` list and fetches the next question without grading.
  - Session-end flow: `handleEndSession()` / `handleFinishSession()` / `handlePracticeSkipped()` — user can end a session early, see a summary, and optionally loop back through skipped questions.
  - Progress bar UI: `Q X / Y` counter with animated fill bar; targets 8 questions per session (`SESSION_TARGET = 8`); End Session button inline in the header.

- **AnswerInput.jsx** — Added `onSkip` prop; Skip button now appears alongside the Submit button when the prop is provided. Supports the new skip flow in StudySession.

- **Upload.jsx** (+150 lines net) — Full page redesign:
  - Page header changed from "Study material" → **"My Files"** (aligns with Don's Den branding).
  - Drop zone updated: icon changed to `cloud_upload` (filled), added explicit **"Choose Files"** button inside the drop zone.
  - Document list gets "All Files (N)" label with placeholder filter/sort buttons (Subject, Newest).
  - Layout widened (`max-w-3xl`) with more padding.

- **server.js** — Added graceful shutdown handlers (`SIGTERM` / `SIGINT`) so the port is freed cleanly on nodemon restarts or process exits. Small but eliminates the "port already in use" annoyance during dev.

- **FeedbackPanel.jsx, QuizHistoryList.jsx, SkillRadar.jsx, Dashboard.jsx, LeftSidebar.jsx, globals.css, README.md** — Smaller refinements; exact scope not fully diffed but consistent with the ongoing UI polish pass.

**Phase 7 stubs:** Still empty (`difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js` — all 3-4 line comment placeholders). `adaptiveService.js` remains the real implementation. No change.

**Any.do sync:** Skipped again — interactive login required. Personal task list unchanged since April 7 (11 tasks).

**Session review:** No new AI Study Coach-specific sessions between Apr 20 and Apr 29. The previous weekly-review session (`focused-pensive-meitner`) ran on Apr 20 and produced the Apr 20 log above.

**Architecture note:** The skip-question + session-end flow is a meaningful UX addition that partially addresses the learning experience for students who get stuck. No DB changes yet for tracking skips — skipped questions are currently held in `useState` (ephemeral). A `skipped_questions` column or separate tracking in the `attempts` table would be needed for analytics.

**Top 3 priorities for next week:**
1. 🔴 **Commit the 11-file working-set** — the skip/session-end/Upload redesign work is substantial and should be versioned. The working-set has been growing for 2+ weeks without a commit.
2. 🔴 **Resolve Phase 7 stub vs. `adaptiveService.js` duplication** — this is the third week this has been the top priority. Needs a decision and a single afternoon to close.
3. 🟠 **Wire `onSkip` prop in StudySession → AnswerInput** and confirm the skip flow works end-to-end, then consider whether skipped questions should be persisted to the DB for analytics.



---

### May 4, 2026

**No new commits since April 15 (`1f71281`).** Working-set still 11 files — now 3 consecutive weeks without a commit. This week's review performed a **full diff of the entire working-set** (previously only partially diffed in Apr 29 log), revealing more complete and further-wired work than last week captured.

**Full working-set diff confirmed (new details vs. Apr 29 log):**

- **StudySession.jsx** — Skip/session-end flow is **fully implemented and end-to-end wired** (Apr 29 log listed these as new additions; this review confirms they are complete):
  - `SESSION_TARGET = 8` constant controls session length.
  - `handleSkip()` queues to `skippedQuestions` state; `handlePracticeSkipped()` loops them back after session end.
  - `handleEndSession()` / `handleFinishSession()` — graceful session-end with summary modal.
  - Progress bar: `Q X / Y` counter with animated fill bar + inline "End" button.
  - MCQ-specific skip button in the question area (separate from AnswerInput skip — shown for MCQ type only).
  - Session-end modal: questions answered, avg score, skipped count; "Practice Skipped", "Finish Session", "Continue Session" actions.
  - `isSessionEnd` prop passed to FeedbackPanel when `sessionLog.length >= SESSION_TARGET`.
  - `onSkip` prop wired to AnswerInput (**priority #3 from Apr 29 log — confirmed done**).

- **FeedbackPanel.jsx** (+35 lines — previously logged as "smaller refinements"; now fully diffed):
  - `isSessionEnd` + `onFinish` props added.
  - When at session target: renders "Next Question" (outline) + "Finish Session" (primary) side-by-side.

- **Dashboard.jsx** (+12 lines — previously "smaller refinements"):
  - `SkillRadar` now imported and rendered in the Progress tab under "Skill Radar" heading, pulling from `stats.by_tac`.
  - Extends Phase 8 scope beyond original spec.

- **SkillRadar.jsx** (+10 lines — previously "smaller refinements"):
  - Full CSS variable theming: all hardcoded hex colors replaced with `var(--border)`, `var(--text-muted)`, `var(--primary)`, `var(--surface-top)`, `var(--text)`. Proper light/dark mode support.

- **QuizHistoryList.jsx** (+5 lines — minor): animation key changed from `idx` to `session.date` (fixes React key warning); animation moved from inline style to CSS class.

- **LeftSidebar.jsx** (+4 lines — minor): hardcoded `rgba()` folder/drag-indicator colors replaced with CSS variables.

- **globals.css** (+8 lines): animation durations increased — `fade-up` 0.2s to 0.45s, `fade-in` 0.2s to 0.4s, `scale-in` 0.18s to 0.4s, `slide-down` 0.18s to 0.35s. Deliberate shift to slower, more polished feel.

- **AnswerInput.jsx**, **Upload.jsx**, **server.js** — confirmed as described in Apr 29 log; no new changes since.

**New bug found — README.md merge conflict:** README.md has unresolved `<<<<<<< HEAD` / `=======` / `>>>>>>>` markers from an old merge. Not a blocker but will cause issues if someone clones the repo. Trivial 5-minute fix.

**Phase 7 stubs:** Still empty for the **4th consecutive week**. `difficultyEngine.js`, `tacEngine.js` (backend), `AdaptiveEngine.js` (frontend) remain 3-4 line comment placeholders. `adaptiveService.js` is the real 137-line implementation. No decision made.

**Any.do sync:** Skipped again — requires interactive browser login. Personal task list unchanged since April 7 (11 tasks). Now 4 weeks stale.

**Session review:** Previous weekly-review session (`local_3fc27c68`) ran Apr 29 and produced the Apr 29 log. No AI Study Coach-specific development sessions found between Apr 29 and May 4.

**Architecture note:** The skip/session-end flow is now functionally complete in the working-set, but skipped questions remain ephemeral (`useState` only). A DB-side `skipped: true` flag on the `attempts` row — or a separate `skipped_questions` table — is needed for analytics (e.g. which concepts do students skip most). Decide before committing so schema + UI land together.

**Top 3 priorities for next week:**
1. **Commit the 11-file working-set** — now 3 weeks overdue. Skip/session-end flow is functionally complete; Upload redesign is done. This work needs to be in version history.
2. **Resolve Phase 7 stubs** (4th week at top priority) — delete the three stub files and update Phase 7 checklist to point to `adaptiveService.js`, OR implement the stubs and deprecate the service. Either path takes under 2 hours; just needs a decision.
3. **Fix README.md merge conflict** — trivial 5-minute fix; unresolved conflict markers will confuse new contributors and CI tools.

---

### May 17, 2026

**No new commits since April 15 (`1f71281`).** Now 32 days (4.5 weeks) without a commit. The 11-file working-set hasn't been touched since April 19 — meaning no new development activity at all in the AI Study Coach repo for almost 4 weeks. Project appears to be paused while Vivek's attention is elsewhere.

**Codebase state vs. May 4 review — unchanged:**
- `git status` shows the same 11 modified files + 1 untracked (`.claude-memory.md`). Most recent code edit is still `StudySession.jsx` from April 19 19:16 UTC.
- Working-set totals: 12 files / +519 / −140 (181 of those insertions are the prior weekly-review log entries in MASTER_PLAN.md itself).
- Phase 7 stubs (`difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js`) — still 3–4 line comment placeholders. 5th consecutive week. `adaptiveService.js` remains the real 137-line implementation.
- `config/openai.js` still not renamed to `gemini.js`. File content is fully Gemini-powered (matches commit `1f71281`); only the filename + imports are stale.
- `backend/.env.example` still missing. (The repo-root `.env.example` does exist and documents `GEMINI_API_KEY`, `GEMINI_VISION_KEY`, `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PORT` — but it predates the multi-key rotation work and does not list `GEMINI_API_KEY_2..6`. Worth refreshing alongside the rename.)
- README.md still has the unresolved `<<<<<<< HEAD` / `=======` / `>>>>>>>` merge conflict markers (5-minute fix; carried over from May 4 log).

**Any.do sync — FIRST SUCCESSFUL AUTOMATED SYNC.** The scheduled run was able to load `app.any.do/tasks/all` directly into a logged-in session (Vivek must have stayed logged in on the configured browser). Personal list synced in full. Section 11 of this doc updated to reflect:
- **1 task completed since April 7:** *Work on Website — Create UI / Get Running* (Dev / High). This is a meaningful chunk of work shipped on a *separate* project from AI Study Coach.
- **No new tasks added.** List shrank from 11 → 10.
- **Subtasks observed:** 5 tasks now have subtask scaffolding (3D Model Charger 0/4, Finish Chess Bot 0/6, Finish Euclid Question Automation 0/4, Upgrade Claude Code 0/3, Study For Quiz 0/3). All currently at 0/N — Vivek broke tasks down but hasn't started ticking subtasks off. Worth a nudge: dev tasks with explicit breakdowns are far more likely to actually move forward.
- **Work list still empty; Grocery List unchanged.**

**Session review:** 27 sibling sessions in the local Claude history; no AI-Study-Coach-specific development sessions appear between May 4 and May 17. The previous weekly-review session (`local_3f24e8c1`) ran on May 4 and produced the May 4 log. The recurring sessions visible in the list are "Daily scholarship scout", "Weekly gym checkin", and "Week at a glance" — all unrelated to this project.

**New observation — multi-project stall pattern:** AI Study Coach has had no commits in 4.5 weeks and no working-set edits in nearly 4 weeks. Meanwhile, the Any.do list shows 10 active personal tasks, none of which advanced visibly between Apr 7 and May 17 except "Work on Website" (which is a *different* dev project). The pattern suggests context-switching across too many unfinished side projects rather than this project being abandoned. AI Study Coach is closer to V1 completion than any of the other dev items on the list — a small focused push (commit + Phase 7 decision + README fix) would compound.

**Top 3 priorities for next week:**
1. **🔴 Commit the 11-file working-set — 4.5 weeks overdue.** The skip/session-end flow, Upload redesign, Dashboard SkillRadar, and CSS-variable theming are all functionally complete in the working tree. Every week this sits uncommitted is a week of work that could be lost to an `git reset --hard` accident, a disk failure, or simply confusion about what was in flight. `git add -A && git commit -m "feat: skip flow, session-end modal, Upload redesign, SkillRadar in Dashboard"` is the smallest possible step. **If only one thing happens this week, this is the one.**
2. **🔴 Make the Phase 7 decision (5th week).** Two options, pick one in under 30 minutes:
   - Option A — delete `difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js`, update Phase 7 checklist in this doc to point to `adaptiveService.js` as the canonical implementation. Total time: ~15 min.
   - Option B — keep the three files, copy the relevant logic out of `adaptiveService.js` into the engine utilities. Total time: ~2 hours.
   The doc has tracked this as "top priority" for 5 weeks because it requires a single judgement call. Either option closes the loop. (Recommendation: Option A — the service is already wired to Supabase and works.)
3. **🟠 Fix the README.md merge conflict markers + create `backend/.env.example`.** 10 minutes combined. Required before anyone (including future-Vivek on a new machine) can `git clone` and run the project cleanly.

**Bonus (only if the above three are done):** Tick off 1–2 subtasks on the Any.do *Finish Euclid Question Automation* or *Upgrade Claude Code* dev tasks — Vivek already wrote the breakdowns; the friction to start is now low.

---

### May 18, 2026

**Short cycle — only one day since the May 17 review.** This run was triggered on the standard weekly cadence; very little has changed in 24 hours but the checks are logged for continuity.

**Codebase — fully unchanged vs. May 17:**
- `git log` HEAD is still `1f71281` (April 15). Now **33 days** without a commit.
- `git status` is byte-identical to the May 17 snapshot: same 11 modified source files + `docs/MASTER_PLAN.md`, plus untracked `.claude-memory.md`.
- Newest source-file mtime is still `frontend/src/pages/StudySession.jsx` at **Apr 19 19:16 UTC** — 29 days ago, no further edits in the working tree.
- Phase 7 stubs (`backend/src/utils/difficultyEngine.js`, `backend/src/utils/tacEngine.js`, `frontend/src/features/quiz/AdaptiveEngine.js`) — still the same 3–4 line comment placeholders. **6th consecutive week.**
- `backend/src/config/openai.js` still not renamed to `gemini.js` (file content is fully Gemini; only filename + imports lag).
- `backend/.env.example` still does not exist (only `backend/.env` is present — local secrets, not committed).
- `README.md` still has the unresolved `<<<<<<< HEAD` / `=======` / `>>>>>>>` merge markers on lines 1, 23, 26.

**Any.do sync — successful (2nd consecutive auto-sync).** The browser session is still authenticated; scheduled run loaded `app.any.do/tasks/all` directly. Personal list count is unchanged at 10.
- **No tasks completed, added, or removed since May 17.**
- **One micro-change:** *Fix Openclaw* now shows subtask scaffolding `0/2`. Last week it had no subtasks listed. The other 9 entries — including the 5 dev/study items already at 0/N — are unchanged.
- Section 11 in this doc has been updated to reflect the new subtask count and a fresh "Changes since May 17" delta.
- Work list still empty; Grocery List unchanged.

**Session review:** Of the 27 sibling sessions in the local Claude history, no AI Study Coach development sessions appeared between May 4 and May 18. Recurring sessions visible (Daily scholarship scout, Weekly gym checkin, Week at a glance) are all unrelated to this project. The previous weekly-review session (`local_3e165eac`) ran on May 17 and produced the May 17 log above; this run (`local_662d071a`) is its successor.

**Stall pattern continues.** Last week's log called the multi-project context-switching pattern explicitly; one week later, the three "🔴 highest priority" items from May 17 are all still untouched:
1. Working-set still uncommitted.
2. Phase 7 decision still unmade.
3. README merge conflict still present.
The same recommendation stands — `git add -A && git commit -m "feat: skip flow, session-end modal, Upload redesign, SkillRadar in Dashboard"` is still the cheapest, most valuable single action available on this project.

**Top 3 priorities for next week** *(unchanged from May 17 — none were actioned)*:
1. **🔴 Commit the 12-file working-set (now 33 days overdue).** Even a single `git add -A && git commit -m "..."` materially de-risks the project. This was the #1 ask last week. It remains the #1 ask.
2. **🔴 Make the Phase 7 decision (6th week at top priority).** Recommendation continues to stand: delete the three stub files and point Phase 7 at `adaptiveService.js` as the canonical implementation — ~15 minutes of work.
3. **🟠 Fix the README.md merge conflict markers and create `backend/.env.example`.** Combined ~10 minutes. Required for any clean `git clone` setup.

**Bonus (still relevant):** Now that *Fix Openclaw* has a 0/2 breakdown, that's another Any.do dev task with sub-friction-low first steps. Ticking off any single subtask on Fix Openclaw, Finish Euclid Question Automation, or Upgrade Claude Code would create the first visible Any.do progress since *Work on Website* was completed in early May.

**Notes from this run:**
- This review was triggered automatically with no user present. Where the master plan said "the user is not present to answer questions; make reasonable choices and note them" — the only choice made was to leave the previously-recommended Phase 7 decision (Option A vs. Option B) unmade on Vivek's behalf, since picking a code direction is the kind of decision the doc has explicitly been reserving for him.
- No write actions were taken outside this file. The scheduled task only asked for a report and a MASTER_PLAN.md update; no commits, no file moves, no destructive operations.

---

### May 25, 2026

**No new commits since April 15 (`1f71281`).** Now **40 days** (5.7 weeks) without a commit. The 11-file working-set is byte-identical to the May 18 snapshot — no source file edits at all in the past week. Most recent code edit remains `frontend/src/pages/StudySession.jsx` from April 19 19:16 UTC, now **36 days ago**.

**Codebase state — fully unchanged vs. May 18:**
- `git status` shows identical 11 modified source files + untracked `.claude-memory.md`. Same as every week since April 20.
- Working-set diff summary: 10 source files, +335 / −91 lines (per `git diff --stat HEAD`), plus `docs/MASTER_PLAN.md`.
- Phase 7 stubs (`backend/src/utils/difficultyEngine.js`, `backend/src/utils/tacEngine.js`, `frontend/src/features/quiz/AdaptiveEngine.js`) — still 3–4 line comment placeholders. **7th consecutive week.** `adaptiveService.js` remains the real 137-line implementation.
- `backend/src/config/openai.js` still not renamed to `gemini.js`. Content is fully Gemini-powered; filename and imports remain stale.
- `backend/.env.example` still does not exist.
- `README.md` still has unresolved `<<<<<<< HEAD` / `=======` / `>>>>>>>` merge conflict markers on line 1.

**Any.do sync — successful (3rd consecutive auto-sync).** Browser session still authenticated. Task list loaded directly from `app.any.do/tasks/all`.
- **No tasks completed, added, or removed since May 18.** Personal list remains at 10 active tasks.
- **All subtask counts unchanged**: 3D Model Charger (0/4), Finish Chess Bot (0/6), Finish Euclid Question Automation (0/4), Upgrade Claude Code (0/3), Study For Quiz (0/3), Fix Openclaw (0/2). Zero subtasks ticked off across all 6 broken-down items. The task breakdowns continue to exist purely as intent, with no execution progress.
- *Work on Website – Create UI / Get Running* remains the only completed task visible (struck through); last completed in early May.
- Work list still empty; Grocery List unchanged.

**Session review:** No AI Study Coach-specific development sessions found between May 18 and May 25. Visible recurring sessions are "Daily scholarship scout" (runs daily), "Weekly gym checkin", and "Week at a glance" — all unrelated to this project. The previous AI Study Coach review session (`local_662d071a`) ran on May 18 and produced the May 18 log above; this run (`local_cd81617b`) is its successor.

**Pattern observation — week 7 of no new code:** The project has now been frozen for over 5 weeks at the code level and over 4 weeks at the uncommitted-working-set level. The three high-priority items from May 17, 18 continue to sit untouched. The Any.do list shows no forward movement on any dev task either. If this continues into June, the working-set will be approaching 2 months uncommitted, significantly increasing risk of accidental loss or context confusion.

**Escalation note:** This is now the 7th consecutive review flagging the same three blockers. Logging them again for the record, but at this point the pattern is clear — the friction is not in knowing what to do, it's in returning to the project at all. The most effective unlock would be a short, focused session (30–60 min) with a single goal: **just commit the working-set**. Everything else can follow.

**Top 3 priorities for next week** *(unchanged from May 18 — none were actioned)*:
1. **🔴 Commit the 11-file working-set — now 40 days / 5.7 weeks overdue.** `git add -A && git commit -m "feat: skip flow, session-end modal, Upload redesign, SkillRadar in Dashboard"` — still the single highest-leverage action available on this project.
2. **🔴 Make the Phase 7 decision (7th week at top priority).** Delete the three stub files and update Phase 7 to point to `adaptiveService.js` (Option A, ~15 min), OR implement the stubs (Option B, ~2 hrs). Either closes the loop. Recommendation unchanged: Option A.
3. **🟠 Fix README.md merge conflict markers + create `backend/.env.example`.** ~10 minutes combined. Required before a clean `git clone` is possible.

**Notes from this run:**
- No write actions were taken outside this file. No commits, no file moves, no destructive operations.
- Any.do sync successful for the third consecutive automated run — the browser session appears to stay authenticated between weekly runs.

---

### June 1, 2026

**No new commits since April 15 (`1f71281`).** Now **47 days** (6.7 weeks) without a commit. The working-set is byte-identical to the May 25 snapshot — no source file edits at all. Most recent code edit remains `frontend/src/pages/StudySession.jsx` from **April 19 19:16 UTC**, now **43 days ago**.

**Codebase state — fully unchanged vs. May 25:**
- `git status` shows the same 11 modified source files + untracked `.claude-memory.md`.
- Working-set diff: 12 files total, +647 / −155 lines (per `git diff --stat HEAD`), including `docs/MASTER_PLAN.md`.
- Phase 7 stubs (`backend/src/utils/difficultyEngine.js`, `backend/src/utils/tacEngine.js`, `frontend/src/features/quiz/AdaptiveEngine.js`) — still 3–4 line comment placeholders. **8th consecutive week.** `adaptiveService.js` remains the real 137-line implementation.
- `backend/src/config/openai.js` still not renamed to `gemini.js`. Content is fully Gemini-powered; filename and imports remain stale.
- `backend/.env.example` still does not exist.
- `README.md` still has unresolved `<<<<<<< HEAD` / `=======` / `>>>>>>>` merge conflict markers.

**Any.do sync — successful (4th consecutive auto-sync).** Browser session still authenticated. Personal list confirmed at 10 active tasks.
- **No tasks completed, added, or removed since May 25.** List is unchanged.
- **All subtask counts still at zero:** 3D Model Charger (0/4), Finish Chess Bot (0/6), Finish Euclid Question Automation (0/4), Upgrade Claude Code (0/3), Study For Quiz (0/3), Fix Openclaw (0/2). Eight weeks of subtask breakdowns existing with zero execution.
- *Work on Website – Create UI / Get Running* remains the only completed task visible. Still the last completed item in the list.
- Work list still empty; Grocery List unchanged.

**Session review:** No AI Study Coach-specific development sessions found between May 25 and June 1. Visible sessions are recurring automated tasks: "Daily scholarship scout", "Weekly gym checkin", "Week at a glance". Previous AI Study Coach review session (`local_cd81617b`) ran May 25 and produced the May 25 log above.

**Pattern — week 8 of no new code, week 7 of unchanged Any.do:** The project has been fully frozen for 6.7 weeks at the commit level and over 6 weeks at the working-set level. The Any.do personal task list has been static for all 7 syncs (aside from the "Work on Website" completion in early May). This is the longest stretch of inactivity since the project began. No new decisions, no new code, no completed tasks anywhere.

**Top 3 priorities for next week** *(unchanged from May 25 — none actioned)*:
1. **🔴 Commit the 11-file working-set — now 47 days / 6.7 weeks overdue.** `git add -A && git commit -m "feat: skip flow, session-end modal, Upload redesign, SkillRadar in Dashboard"` — the single highest-leverage action available. This has now been the #1 recommendation for 8 consecutive weeks.
2. **🔴 Make the Phase 7 decision (8th week).** Delete the three stub files + update Phase 7 to point to `adaptiveService.js` (Option A, ~15 min), OR implement the stubs (Option B, ~2 hrs). Recommendation unchanged: Option A.
3. **🟠 Fix README.md merge conflict markers + create `backend/.env.example`.** ~10 minutes combined.

**Notes from this run:**
- No write actions were taken outside this file. No commits, no file moves, no destructive operations.
- Any.do sync successful for the fourth consecutive automated run — browser session remains authenticated.
- This run (`local_3ddeab9b`) is the successor to `local_cd81617b` (May 25).

---

### June 8, 2026

**🆕 Active development resumed — significant new features added June 3.** After 7 weeks of a frozen working-set, Vivek made substantial new additions on June 3, 2026. No new git commits (HEAD still `1f71281`, April 15), but the unstaged working-set has grown from 11 modified files to **22 modified + 4 new untracked source files** (952 insertions / 258 deletions vs HEAD, including MASTER_PLAN.md).

**New files created (all dated June 3, 2026):**
- **`frontend/src/pages/Lessons.jsx`** — Full new "Lessons & Notes" page with two-tab UI (Notes tab + Lessons tab). Notes tab shows all uploaded documents with open/text-preview actions via a `FileViewer`. Lessons tab loads AI-generated lessons from `GET /ai/lessons`. Page has its own navigation header with Home link. Routed at `/lessons`.
- **`frontend/src/components/learning/WorkedExample.jsx`** — New component showing a worked example card: problem statement + numbered solution steps (each with an annotation explaining *why*), plus a takeaway insight. Loading skeleton included; full CSS variable theming; step-reveal animation.
- **`frontend/src/components/ui/FileViewer.jsx`** — General-purpose file viewer component (used by Lessons page to open uploaded documents).
- **`backend/src/database/migrations/004_lessons.sql`** — New `lessons` table: `id`, `user_id`, `concept_name`, `difficulty (1–5)`, `tac_type (K/A/T/C)`, `content (JSONB)`, `view_count`, `created_at`. Unique constraint on `(user_id, concept_name, difficulty, tac_type)`. Index on `(user_id, concept_name)`.

**New AI service functions (backend `aiService.js`):**
- **`workedExample(concept, difficulty, tacType)`** — Generates a worked example distinct from test questions. Returns `{problem, steps: [{step, annotation}], takeaway}`. Uses `ROLE_MODELS.explanation` model with temperature 0.6.
- **`explainStructured(concept, context)`** — Generates a 5-section structured explanation: `{what, why, how, example: {problem, solution}, pitfall}`. Cached in `explainCache` by concept key. LaTeX-aware, student-friendly tone.
- **`getLessons(userId)`** — Fetches all saved lessons from Supabase `lessons` table ordered by `created_at DESC`.

**New API endpoints (`aiController.js` + `aiRoutes.js`):**
- `POST /ai/worked-example` → `{ concept, difficulty, tacType }` → `{ example }`
- `POST /ai/explain-structured` → `{ concept, context }` → `{ explanation }`
- `GET /ai/lessons` → `{ lessons }`

**StudySession.jsx changes (June 3):**
- `WorkedExample` component integrated — "Show me an example first" button appears before answering; triggers `handleShowExample()` which calls `aiService.workedExample()`.
- Explanation on feedback switched from old `explainConcept` to new `aiService.explainStructured()` — returns structured `{what, why, how, example, pitfall}` object.
- New state: `showExample`, `example`, `loadingExample`.

**FeedbackPanel.jsx changes (June 3):**
- Structured explanation now rendered inline with color-coded section headers: **What It Is** (emerald), **Why It Matters** (amber), **How It Works** (blue), **Common Pitfall** (red). Full LaTeX rendering per section.

**Navigation update:**
- `/lessons` route added to `routes.jsx`.
- "Lessons" nav item added to `LeftSidebar` with `psychology` Material icon.

**`schema.sql`:** `lessons` table definition added inline.

**Phase 7 stubs — still empty (9th consecutive week).** `difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js` remain 3–4 line comment placeholders. `adaptiveService.js` is still the real implementation. No architectural decision made.

**Any.do sync — skipped.** Chrome extension not connected during this automated run. Personal task list carried over from June 1 sync (10 tasks, unchanged since May 25). Section 11 unchanged.

**Session review:** No AI Study Coach-specific development sessions found between June 1 and June 8. Session list shows "Daily scholarship scout" (daily automated runs), "Weekly gym checkin", and a new "Google Calendar schedule revamp" session — indicating some separate personal organisation work. June 3 code development was done directly in the editor without a Claude session.

**Architecture note — Lessons feature:** The new `lessons` table and `Lessons.jsx` page suggest Vivek is building a dedicated study-notes browser distinct from the quiz flow. The `explainStructured` endpoint and `WorkedExample` component together form a richer teaching mode: instead of just grading answers and showing a plain explanation, the student can now see "show me an example first" before attempting a question, and get a structured breakdown (What/Why/How/Pitfall) in the feedback panel. This is a meaningful V2 capability landing before Phase 7 is even resolved — interesting prioritisation.

**Top 3 priorities for next week:**
1. **🔴 Commit the working-set — now 54 days / 7.7 weeks overdue.** The set has grown again with the Lessons feature. This is now the largest uncommitted working-set in the project's history. Suggested commit split: (a) `feat: lessons page, file viewer, worked example component` (b) `feat: structured explain + worked example AI endpoints + lessons DB` (c) `feat: skip flow, session-end modal, Upload redesign` (oldest work). Even a single `git add -A && git commit` would de-risk everything.
2. **🔴 Make the Phase 7 decision (9th week).** The stubs have now been sitting empty for over 2 months. Recommendation: Option A — delete `difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js` and update Phase 7 docs to point to `adaptiveService.js`. ~15 minutes.
3. **🟠 Wire the `lessons` table migration into the Supabase schema.** `004_lessons.sql` was created but must be applied to the Supabase instance for `GET /ai/lessons` to work. Also consider adding a `savelesson` endpoint so AI-generated lessons are persisted, not just retrieved.

**Notes from this run:**
- No write actions were taken outside this file. No commits, no file moves, no destructive operations.
- Any.do sync skipped — Chrome extension was not connected. This breaks the consecutive-sync streak (4 prior successful runs). 
- This run (`local_e6226e56`) is the successor to `local_3ddeab9b` (June 1).
