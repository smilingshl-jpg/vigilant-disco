# AI Study Coach — Master Plan
> Last updated: April 13, 2026 | Auto-reviewed weekly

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
| V1 Overall | ~82% Complete |
| Phases 1–6 | ✅ Done |
| Phase 7 (Adaptive Difficulty) | 🔄 In Progress (stubs exist, logic not yet implemented) |
| Phase 8 (Performance Tracking) | 🔄 In Progress (PerformanceChart ✅ SkillRadar ✅, API backend exists) |
| Gemini Migration | 🔄 Mostly Done (config + aiService complete; rename openai.js + .env.example remain) |
| Admin Panel | 🆕 New — Admin.jsx + adminRoutes.js added |
| Model Routing | 🆕 ROLE_MODELS + fallback chain implemented in aiService.js |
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

### Phase 7 — Adaptive Difficulty 🔄 In Progress
- [ ] difficultyEngine integration
- [ ] tacEngine integration
- [ ] AdaptiveEngine on frontend

### Phase 8 — Performance Tracking 🔄 In Progress
- [x] PerformanceChart (fully implemented with Recharts bar chart)
- [x] SkillRadar (fully implemented with Recharts radar chart)
- [ ] Performance API endpoints (performanceController.js + performanceRoutes.js exist — integration testing needed)

### Gemini Migration 🔄 Mostly Done
- [x] Uninstall `openai`, install `@google/generative-ai` (config/openai.js now uses `@google/generative-ai`)
- [ ] Rename `config/openai.js` → `gemini.js` (content is Gemini, filename still openai.js)
- [x] Rewrite all AI functions in `aiService.js` (extractConcepts, extractQuestions, generateQuestion, gradeAnswer, explainConcept, chat, generateStudyPlan — all fully on Gemini)
- [x] Multi-key rotation implemented (GEMINI_API_KEY through GEMINI_API_KEY_6)
- [x] Model fallback chain implemented (Gemini 3.x → 2.5 → 2.0 fallback per role)
- [ ] Update `server.js` env alias (verify GEMINI_API_KEY usage)
- [ ] Update `.env.example`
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

Synced from Any.do — Personal list (11 tasks) as of April 7, 2026.

| # | Task | Category | Priority |
|---|------|----------|----------|
| 1 | Clean my room | Personal | Medium |
| 2 | Learn how to ship Automations | Study | High |
| 3 | 3D Model Charger | Personal | Low |
| 4 | Finish Chess Bot | Dev | High |
| 5 | Finish Euclid Question Automation | Dev | High |
| 6 | Work on Website — Create UI / Get Running | Dev | High |
| 7 | Upgrade Claude Code | Dev | Medium |
| 8 | Study For Quiz | Study | High |
| 9 | Start the Claude courses | Study | Medium |
| 10 | Review Math Notes | Study | Medium |
| 11 | Fix Openclaw | Dev | High |

> **Any.do Lists:** Personal (11), Work (0), Grocery List

---

## Weekly Review Checklist

This checklist runs automatically every week. Review and update this file accordingly.

- [x] Check current status of Phases 7 & 8 *(done — see findings Apr 13)*
- [x] Check Gemini migration progress *(done — see findings Apr 13)*
- [x] Review any new code commits against improvement tasks *(done — see log Apr 13)*
- [ ] Update task statuses in STUDIO.html *(manual — Vivek to action)*
- [ ] Sync Personal tasks from Any.do *(manual — Any.do requires interactive login; carried over from Apr 7)*
- [ ] Identify the top 3 priority items for the next week *(see log below)*
- [ ] Note any new bugs, blockers, or architecture decisions *(see log below)*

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
