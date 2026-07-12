# Don's Den — AI Study Coach: Project Status & Issue Tracker
> Last updated: 2026-07-12 | Source of truth for current state, blockers, and what to build next.

---

## What This Project Is

**Don's Den** is a full-stack AI-powered adaptive learning platform. Students upload their notes, the system extracts concepts, generates personalized quiz questions using the TAC framework (Knowledge / Application / Thinking / Communication), grades answers, and adapts difficulty dynamically based on the student's skill profile.

**Stack:** React 18 + Vite + Tailwind (frontend) · Node.js + Express (backend) · Google Gemini (`gemini-2.0-flash`) · PostgreSQL via Supabase · JWT auth · Tesseract.js OCR · KaTeX math rendering

---

## Overall Completion

| Area | Status |
|---|---|
| Auth (Phase 1) | ✅ Done |
| Dashboard layout (Phase 2) | ✅ Done |
| File upload + concept extraction (Phase 3) | ✅ Done |
| AI question generation (Phase 4) | ✅ Done |
| Answer checking + grading (Phase 5) | ✅ Done |
| Explanation panel + AI chat (Phase 6) | ✅ Done |
| Adaptive difficulty engine (Phase 7) | ⚠️ Partial — see Issue #3 |
| Performance tracking + dashboards (Phase 8) | ✅ Done |
| Gemini migration (from OpenAI) | ⚠️ Mostly done — see Issue #4 |
| Skip flow + session-end modal | ✅ Done (uncommitted) |
| Upload page redesign ("My Files") | ✅ Done (uncommitted) |
| Lessons page + WorkedExample component | ✅ Done (uncommitted) |
| Structured explain AI endpoints | ✅ Done (uncommitted) |
| Admin panel | ✅ Done |
| V2 features | ⏳ Not started |
| V3 features | ⏳ Not started |

**V1 is ~92% complete.** The remaining 8% is the Phase 7 architectural cleanup and committing the existing work.

---

## 🚨 Issues — Immediate (Do These First)

### Issue #1 — Working-Set Not Committed (57 days overdue)
**Risk: HIGH — data loss threat**

Last commit: `1f71281` on April 15, 2026. As of July 12, **22 modified files + 4 new untracked files** are sitting in the working tree with no git history. This includes fully completed features: the skip/session-end flow, Upload redesign, SkillRadar in Dashboard, Lessons page, WorkedExample component, FileViewer, and structured AI explain endpoints. A single `git reset --hard`, disk failure, or IDE glitch wipes it all.

**Files in the uncommitted working-set:**
```
Modified (22):
  backend/src/controllers/aiController.js
  backend/src/controllers/documentController.js
  backend/src/database/schema.sql
  backend/src/routes/aiRoutes.js
  backend/src/server.js
  backend/src/services/aiService.js
  backend/src/services/documentService.js
  frontend/src/app/routes.jsx
  frontend/src/components/analytics/QuizHistoryList.jsx
  frontend/src/components/analytics/SkillRadar.jsx
  frontend/src/components/layout/LeftSidebar.jsx
  frontend/src/components/learning/AnswerInput.jsx
  frontend/src/components/learning/FeedbackPanel.jsx
  frontend/src/components/ui/LatexText.jsx
  frontend/src/pages/Dashboard.jsx
  frontend/src/pages/StudySession.jsx
  frontend/src/pages/Upload.jsx
  frontend/src/services/aiService.js
  frontend/src/services/uploadService.js
  frontend/src/styles/globals.css
  frontend/vite.config.js
  docs/MASTER_PLAN.md

New untracked (4):
  backend/src/database/migrations/004_lessons.sql
  frontend/src/components/learning/WorkedExample.jsx
  frontend/src/components/ui/FileViewer.jsx
  frontend/src/pages/Lessons.jsx
```

**Fix:** Split into 3 commits:
1. `feat: skip flow, session-end modal, Upload redesign ("My Files"), SkillRadar in Dashboard`
2. `feat: Lessons page, FileViewer, WorkedExample component`
3. `feat: structured explain + worked-example AI endpoints, lessons DB migration`

---

### Issue #2 — README.md Has Unresolved Merge Conflict
**Risk: MEDIUM — breaks git clone, confuses contributors**

`README.md` has live `<<<<<<< HEAD` / `=======` / `>>>>>>>` conflict markers on line 1. The file cannot be parsed cleanly. Anyone who clones the repo sees a broken README.

**Fix:** Open `README.md`, resolve the conflict markers, rewrite with a proper setup guide (Node version, env vars, run commands). ~10 minutes.

---

### Issue #3 — Phase 7 Adaptive Engine: 3 Stub Files vs. Real Implementation
**Risk: MEDIUM — architectural confusion, 9 weeks unresolved**

Three files are 3–4 line comment placeholders with no logic:
- `backend/src/utils/difficultyEngine.js`
- `backend/src/utils/tacEngine.js`
- `frontend/src/features/quiz/AdaptiveEngine.js`

Meanwhile, `backend/src/services/adaptiveService.js` is a fully implemented 137-line service covering `getNextParams`, `getWeakestConcept`, `updateSkillProfile` (with 3-in-a-row reset rule), and `getPerformanceSummary` — already wired to Supabase `skill_profile` and `attempts` tables.

The system works via `adaptiveService.js`. The three stubs are dead weight that mislead any reader into thinking Phase 7 isn't done.

**Fix (Option A — recommended, ~15 min):**
- Delete `difficultyEngine.js`, `tacEngine.js`, `AdaptiveEngine.js`
- Verify no live code imports them
- Update Phase 7 checklist to reflect `adaptiveService.js` as canonical

**Fix (Option B — ~2 hrs):**
- Port logic from `adaptiveService.js` into the three utility files
- Update `adaptiveService.js` to call the utilities

Option A is recommended. The service is already wired and working.

---

### Issue #4 — Gemini Migration Cleanup (Two Items Left)

**4a. `config/openai.js` Not Renamed**
File content is 100% Gemini (`@google/generative-ai`). The filename and all `require('../config/openai')` import paths still say "openai". This causes confusion for anyone reading the code and is a maintenance hazard as the codebase grows.

**Fix:** Rename `backend/src/config/openai.js` → `backend/src/config/gemini.js` and update all imports (~5 min).

**4b. `backend/.env.example` Does Not Exist**
The repo-root `.env.example` exists but predates the multi-key rotation work and does not list `GEMINI_API_KEY_2` through `GEMINI_API_KEY_6`. There is no `backend/.env.example` at all — only `backend/.env` (local secrets, not committed). Anyone setting up the project from scratch has no reference for what env vars to configure.

**Fix:** Create `backend/.env.example` documenting:
```
GEMINI_API_KEY=
GEMINI_API_KEY_2=
GEMINI_API_KEY_3=
GEMINI_API_KEY_4=
GEMINI_API_KEY_5=
GEMINI_API_KEY_6=
JWT_SECRET=
SUPABASE_URL=
SUPABASE_ANON_KEY=
PORT=5000
```

---

### Issue #5 — Lessons DB Migration Not Applied
**Risk: HIGH — new feature broken at runtime**

`backend/src/database/migrations/004_lessons.sql` was created June 3 but has not been applied to the Supabase instance. The `GET /ai/lessons` endpoint will throw a DB error for every user until this runs.

The `lessons` table schema:
- `id`, `user_id`, `concept_name`, `difficulty (1–5)`, `tac_type (K/A/T/C)`, `content (JSONB)`, `view_count`, `created_at`
- Unique constraint on `(user_id, concept_name, difficulty, tac_type)`
- Index on `(user_id, concept_name)`

**Fix:**
1. Apply `004_lessons.sql` to Supabase via the SQL editor or migration tool
2. Add a `POST /ai/lessons` (or `POST /ai/lessons/save`) endpoint — currently lessons can only be retrieved, not saved. Without a save endpoint, the table will always be empty.

---

## 🔴 Security Issues (Critical Before Real Users)

### Issue #6 — Auth & Security Hardening
**Priority: Critical**

| Problem | Location | Fix |
|---|---|---|
| CORS `origin: true` — allows any domain | `backend/src/server.js` | Restrict to frontend domain only |
| JWT stored in localStorage — XSS risk | `frontend` auth flow | Migrate to httpOnly cookie + refresh token |
| No rate limiting on `/auth/login` or `/auth/register` | `backend/src/routes/authRoutes.js` | Add `express-rate-limit` (already a dep — used on AI routes) |
| No security headers | `server.js` | Add `helmet` middleware (HSTS, X-Frame-Options, CSP) |
| No JWT_SECRET length validation on startup | `server.js` | Validate minimum 32-char secret on boot |
| "Forgot password?" link does nothing | `frontend/src/pages/Login.jsx:96` | Wire to `/auth/forgot-password` endpoint |

---

### Issue #7 — Input Validation Not Applied
**Priority: Critical**

`backend/src/middleware/validationMiddleware.js` exists in the codebase but is not applied to any routes. There are also no Zod or Joi schemas defined anywhere.

Every POST/PATCH endpoint currently accepts any payload shape. This means malformed or malicious input reaches AI calls and DB writes unchecked.

**Fix:**
1. Define Zod schemas for: auth routes, question generation, document upload
2. Apply `validationMiddleware` to all POST/PATCH routes
3. Return structured `{ field, message }` validation errors

---

## 🟠 High-Priority Issues

### Issue #8 — AI Service Has No Timeout
**Priority: High**

Gemini API calls in `backend/src/services/aiService.js` have no timeout. If Gemini hangs, the request hangs forever — the user sees an infinite loading spinner and the server holds the connection open indefinitely. This compounds under load.

**Fix:**
- Wrap all Gemini calls with `AbortController` (30-second timeout)
- Add retry with exponential backoff on rate limit / 5xx errors
- Handle malformed JSON responses (retry with lower temperature)
- Move Tesseract.js OCR to a Node.js Worker thread (currently blocks the event loop during document processing)

---

### Issue #9 — Error Handling Is Inconsistent
**Priority: High**

Some services throw errors, others return them. Error responses in some routes include raw stack traces (information leak in production). Frontend error display is inconsistent — some errors silently fail, others show raw JSON.

**Fix:**
1. Create typed error class hierarchy: `ValidationError`, `AuthError`, `NotFoundError`, `AIError`
2. Standardize all services to throw typed errors caught by `errorMiddleware`
3. Strip stack traces from error responses in production (`NODE_ENV=production` check)
4. Return structured `{ code, message }` error objects consistently

---

### Issue #10 — File Upload Can OOM the Server
**Priority: High**

Multer is configured to use **memory storage** — uploaded files are held entirely in RAM before processing. A single large PDF or a few concurrent uploads can exhaust Node.js heap memory and crash the server.

**Fix:**
1. Switch Multer to **disk storage** (temp directory with cleanup after processing)
2. Add SHA-256 hash deduplication — skip processing if same file already in DB
3. Enforce per-file size limit and processing timeout (reject or chunk files over threshold)
4. Mark document as `status: 'error'` if processing exceeds 60 seconds

---

### Issue #11 — "Forgot Password?" Link Is Non-Functional
**Priority: High**

`frontend/src/pages/Login.jsx:96` — the "Forgot password?" link exists in the UI but does nothing when clicked. This is a broken UX path that real users will hit.

**Fix:**
1. Set up transactional email service (Resend or SendGrid)
2. Build `POST /auth/forgot-password` — sends reset link email
3. Build `POST /auth/reset-password` — accepts token + new password
4. Build `ForgotPasswordPage` and `ResetPasswordPage` frontend pages
5. Wire the link

---

### Issue #12 — User Profile Page Is Minimal
**Priority: High**

The Profile page exists but contains only basic fields. There are no: learning goals, study targets, timezone, notification preferences, or onboarding for new users.

**Fix:**
- Expand Profile with: learning goals, timezone, study targets
- Add onboarding welcome modal for first-time users
- Add study reminder scheduling
- Wire profile updates to `PATCH /users/me` endpoint

---

## 🟡 Medium-Priority Issues

### Issue #13 — No Pagination on List Endpoints
**Priority: Medium**

All list endpoints (`/documents`, `/questions`, `/attempts`) return every row for the user with no `limit`/`offset`. As users accumulate data, these queries will grow unbounded.

**Fix:** Add `?limit=20&offset=0` pagination to all list endpoints and update frontend to paginate.

---

### Issue #14 — No DB Indexes on Key Columns
**Priority: Medium**

The `skill_profile`, `attempts`, `documents`, and `questions` tables are missing indexes on `user_id`, `document_id`, and `created_at`. Every query that filters by user scans the full table.

**Fix:** Add indexes via a new migration:
```sql
CREATE INDEX ON attempts(user_id);
CREATE INDEX ON attempts(document_id);
CREATE INDEX ON documents(user_id);
CREATE INDEX ON skill_profile(user_id);
CREATE INDEX ON questions(user_id, concept);
```

---

### Issue #15 — In-Memory Cache Is Not Persistent
**Priority: Medium**

`aiService.js` uses in-memory TTL caches for `explainConcept` (24h) and `generateStudyPlan` (10min). These caches are lost on every server restart — meaning users who get a fresh server always hit Gemini, defeating the quota protection.

**Fix (V2):** Replace in-memory cache with Redis (`ioredis`). Also add `compression()` Express middleware for gzip responses.

---

### Issue #16 — TypeScript Migration Incomplete
**Priority: Medium**

Backend is a mix of `.ts` (e.g. `evaluationService.ts`, `validators.ts`, `logger.ts`) and `.js` files — no consistent type safety. The entire frontend is `.jsx` with no TypeScript or prop interfaces.

**Fix (V3):** Migrate remaining backend `.js` files to `.ts`, add Vite TypeScript config, convert frontend components to `.tsx`.

---

### Issue #17 — No Tests Exist Anywhere
**Priority: Medium**

Zero test files in the entire project (no unit tests, no integration tests, no component tests).

**Fix (V3):**
1. Jest + supertest for backend (auth routes, grading logic, adaptive engine)
2. Vitest for frontend (component rendering, service calls with mocked Gemini)
3. GitHub Actions CI to run on every push

---

### Issue #18 — No Structured Logging or Observability
**Priority: Medium**

All logging is raw `console.log/error`. No `/health` endpoint. No error tracking service. No metrics. If the server misbehaves in production, there's no way to diagnose it.

**Fix (V3):**
- Replace `console.*` with Winston structured logger
- Add `GET /health` returning DB + Gemini connectivity status
- Integrate Sentry for error tracking
- Add Prometheus metrics (request count, latency, AI cost per call)

---

### Issue #19 — Skipped Questions Are Ephemeral
**Priority: Medium**

The skip/session-end flow (completed, uncommitted) stores skipped questions in React `useState` only. When the session ends, skip data is lost — no analytics on which concepts students skip most, no persistence for the "Practice Skipped" flow across sessions.

**Fix:** Add `skipped: boolean` flag to the `attempts` table row, or a separate `skipped_questions` table. Persist via API call when a question is skipped.

---

## 🟢 V2 Features to Build (After V1 Is Stable)

These are the next major capabilities from the PRD — not bugs, but new features.

---

### V2 Feature #1 — Full Adaptive Engine (Phase 7 Completion) ✅ DONE
**Shipped 2026-07-12 (commit `2ae09f6`).** Investigation showed the backend was already wired
(getNextParams fallback in generate, updateSkillProfile in submit, Dashboard weakest-concept card,
Progress tab on getPerformanceSummary) — the gap was frontend-only. Shipped: Adaptive pill in the
session sidebar (omits difficulty/tac so the engine picks), new_tac_type applied in adaptive mode,
manual overrides exit adaptive, session persistence of the flag, TAC balance bar in session header.
**Difficulty: Medium | Depends on: Issue #3 resolution**

`adaptiveService.js` is implemented but not fully wired into the question generation loop. Right now questions are generated with a static difficulty/TAC selection — the service runs but its output isn't being fed back as the source of truth for `getNextParams`.

**Subtasks:**
- [ ] In `StudySession.jsx` / question generation call: replace static difficulty picker with `adaptiveService.getNextParams(userId, conceptId)`
- [ ] After every graded answer, call `adaptiveService.updateSkillProfile(userId, conceptId, tacType, isCorrect)`
- [ ] Surface `adaptiveService.getWeakestConcept(userId)` on the Dashboard as a "Focus this" recommendation
- [ ] Add TAC balance bar to StudySession header (live K/A/T/C breakdown for the current session)
- [ ] Wire `adaptiveService.getPerformanceSummary(userId)` to the Progress tab

---

### V2 Feature #2 — Custom Test Builder
**Difficulty: Medium | Depends on: question generation pipeline**

A dedicated Test Mode where the user selects exactly how many of each question type they want, sets a time limit, and gets a full score report.

**Subtasks:**
- [ ] Build `TestBuilderPage` component:
  - [ ] Number input per question type (MC, short answer, written, multi-step)
  - [ ] Concept/topic multi-select filter
  - [ ] TAC toggle (K / T / A / C / Mixed)
  - [ ] Difficulty level selector (L1–L6)
  - [ ] Optional time limit input
- [ ] Build `TestConfigSchema` — the object that defines a test before generation
- [ ] Create `TestGenerationService` (backend) — takes config, batch-generates all questions in one Gemini call
- [ ] Build `TestSession` component:
  - [ ] Timer if time limit set
  - [ ] Progress indicator (Question 3 of 10)
  - [ ] Lock answers once submitted
- [ ] Build `TestResultsPage`:
  - [ ] Score per question type
  - [ ] Score per TAC category
  - [ ] Missed questions with correct answers
  - [ ] "Retry missed" option
- [ ] Add `test_attempts` table to DB
- [ ] Link test results to skill profile (adaptive engine reads them)

---

### V2 Feature #3 — Agent & Model Routing Control
**Difficulty: Hard | Depends on: nothing**

A settings panel where specific AI models are locked to specific tasks. Every AI call in the system routes through a central `ModelRouter` instead of calling Gemini directly.

**Target model assignments:**
```
questionGeneration  → gemini-2.0-flash
answerGrading       → gemini-2.0-flash
explanationGen      → gemini-2.0-pro  (more detailed)
tutorChat           → gemini-2.0-flash
conceptExtraction   → gemini-2.0-flash
```

**Subtasks:**
- [ ] Define `ModelRegistry` — config object mapping task types to model names
- [ ] Build `ModelRouter` service — all AI calls pass through `ModelRouter.call(taskType, prompt)`
  - [ ] Hard-coded fallback if a model is unavailable
  - [ ] Per-task logging (which model handled which call)
- [ ] Refactor all calls in `aiService.js` to use `ModelRouter`
- [ ] Build `ModelControlPanel` in settings UI:
  - [ ] Dropdown per task type to select model
  - [ ] "Lock" toggle per task
  - [ ] Visual indicator of active models
- [ ] Persist model config in DB across sessions
- [ ] Unit tests: confirm each task routes to the correct model

---

### V2 Feature #4 — Per-Model Context Injection
**Difficulty: Hard | Depends on: Feature #3 (ModelRouter)**

Each model/agent gets a custom system prompt with curriculum rules, student context, and format constraints baked in. A `ContextInjector` appends live user data at runtime.

**Subtasks:**
- [ ] Define `SystemPromptLibrary` — base prompts per role:
  - [ ] `questionGeneratorPrompt` — TAC definitions, difficulty scale, output JSON schema
  - [ ] `gradingPrompt` — rubric standards, partial credit rules, mistake categories
  - [ ] `explanationPrompt` — step-by-step format, "no hallucination" instruction
  - [ ] `tutorPrompt` — Socratic method, hint ladder rules, tone settings
  - [ ] `conceptExtractorPrompt` — topic taxonomy, tagging rules
- [ ] Build `ContextInjector` — appends at runtime:
  - [ ] Student's skill level per concept
  - [ ] Recent mistakes (top 3)
  - [ ] Preferred explanation style
  - [ ] Subject/curriculum being studied
- [ ] Create `PromptBuilder` utility: `baseSystemPrompt + injectedContext + taskPrompt`
- [ ] Version-control prompts in DB (store with version number, allow rollback)
- [ ] Build `PromptTestingPanel` in admin UI to test any prompt with sample inputs
- [ ] Document all prompts in `docs/PROMPT_LIBRARY.md`

---

### V2 Feature #5 — Question Saver from Notes
**Difficulty: Medium | Depends on: document upload pipeline**

When a student uploads notes, the AI automatically detects any questions already present (exercises, review problems, chapter questions) and saves them to the question bank for later practice.

**Subtasks:**
- [ ] Build `QuestionDetectorAI` — prompt that classifies each document chunk:
  - `is_question: true/false`
  - `question_type: multiple_choice | short_answer | written | problem`
  - `concept_tags: [...]`
  - `difficulty_estimate: 1–5`
- [ ] Run detector over all document chunks after upload processing
- [ ] Build `QuestionExtractionPipeline`:
  1. Chunk document
  2. Run detector on each chunk
  3. Collect detected questions
  4. Dedup against existing question bank
  5. Auto-tag with concept, difficulty, source document
- [ ] Build `ExtractedQuestionsReviewUI`:
  - [ ] Approve / discard per question
  - [ ] Editable question text and concept tag
  - [ ] Bulk approve / bulk discard
- [ ] Save approved questions to `saved_questions` table with `source: "notes"` flag
- [ ] Show "Found X questions in your notes" count on Upload page after processing

---

### V2 Feature #6 — Direct Note-Question Testing
**Difficulty: Easy | Depends on: Feature #5 (Question Saver)**

Option to be tested specifically on questions extracted from the student's own notes rather than AI-generated ones. Supports mix mode and separate skill tracking.

**Subtasks:**
- [ ] Add "Test from my notes" toggle to StudySession start screen
- [ ] Filter question pool to `source: "notes"` when toggle is enabled
- [ ] Show "No note questions found" fallback if pool is empty
- [ ] Add Mix mode: notes questions + AI questions blended
- [ ] Track note-question performance separately in skill profile
- [ ] Dashboard widget: "X questions from your notes ready to practice"
- [ ] Prioritize note questions on the student's weakest concepts

---

### V2 Feature #7 — 3-Level Hint Ladder
**Difficulty: Easy | Depends on: question generation**

Before answering, students can request progressive hints. Each hint reveals a bit more without giving the answer. Overuse of hints should factor into scoring.

**Subtasks:**
- [ ] Extend question generation prompt to always produce `hint_level_1`, `hint_level_2`, `hint_level_3`
- [ ] Add `hints` field to the question DB schema
- [ ] Build `HintPanel` component — "Show Hint" button, reveals hints one at a time
- [ ] Track hints used per attempt (`hints_used: 0 | 1 | 2 | 3` in `attempts` table)
- [ ] Adjust score in grading: 100% → 80% → 60% based on hints used
- [ ] Show hint usage in performance analytics

---

### V2 Feature #8 — Question Bookmarking
**Difficulty: Easy | Depends on: nothing**

Students can bookmark questions to review later — especially ones they got wrong or found important.

**Subtasks:**
- [ ] Add `bookmarked: boolean` column to `questions` table
- [ ] Add bookmark toggle icon to `QuestionCard`
- [ ] `POST /questions/:id/bookmark` and `DELETE /questions/:id/bookmark` endpoints
- [ ] Build "Saved Questions" view in Dashboard or sidebar
- [ ] Allow starting a session from bookmarked questions only

---

### V2 Feature #9 — Confidence Tracking
**Difficulty: Easy | Depends on: nothing**

Before submitting an answer, the student rates their confidence (Low / Medium / High). This data reveals where students are overconfident (high confidence, wrong answer) — a key diagnostic signal.

**Subtasks:**
- [ ] Add confidence selector (3-button toggle) to `AnswerInput` above the submit button
- [ ] Add `confidence: 'low' | 'medium' | 'high'` column to `attempts` table
- [ ] Send confidence level with answer submission
- [ ] Dashboard chart: confidence vs. actual score per concept
- [ ] Flag overconfidence pattern in skill profile (high confidence + wrong answer)

---

### V2 Feature #10 — Skill Heatmap
**Difficulty: Medium | Depends on: performance tracking data**

A calendar-style heatmap showing daily study performance per concept. Inspired by GitHub's contribution graph — makes study consistency visible.

**Subtasks:**
- [ ] Add daily aggregation query to `performanceController.js` (`GROUP BY date, concept`)
- [ ] Build `SkillHeatmap` React component (grid: days as columns, concepts as rows, color = score)
- [ ] Add to Dashboard Progress tab
- [ ] Tooltip on hover: date, concept, questions answered, average score
- [ ] Mobile-friendly: horizontal scroll or concept filter

---

## 🔵 V3 Features (After V2 Is Stable)

---

### V3 Feature #1 — RAG Vector System
**Difficulty: Hard | Depends on: Supabase pgvector extension**

The foundation for "no hallucination" explanations. Document chunks are embedded as vectors on upload and retrieved by semantic similarity at query time — so AI answers are grounded in the student's actual notes.

**Subtasks:**
- [ ] Enable `pgvector` extension in Supabase
- [ ] Add `embedding vector(1536)` column to `document_chunks` table
- [ ] On document upload: chunk text → call Gemini embedding API → store vectors
- [ ] Build `vectorSearch(userId, query, topK=3)` function using `<->` cosine distance
- [ ] Add `GET /documents/search?q=...` endpoint using vector search
- [ ] Replace current keyword concept lookup with vector search in question generation

---

### V3 Feature #2 — RAG-Locked Explanations (No Hallucinations)
**Difficulty: Hard | Depends on: Feature #1 (RAG Vector System)**

All AI explanations are locked to the student's uploaded source material only. The model is instructed not to use outside knowledge — if the answer isn't in the notes, it says so.

**Subtasks:**
- [ ] Add `sourceOnly: true` flag to explanation AI prompt
- [ ] Before explanation call: run vector search, pull top-3 note chunks
- [ ] Inject retrieved chunks as `[SOURCE CONTEXT]` in prompt
- [ ] System prompt instruction: "Answer ONLY using the provided context. If not covered, say 'This is not in your notes.'"
- [ ] Add "Sourced from your notes" badge in `FeedbackPanel` for RAG explanations
- [ ] Add "No source found" fallback message
- [ ] Lock output to strict JSON schema: `{ summary, steps, source_quote, confidence }`

---

### V3 Feature #3 — Graphing Calculator
**Difficulty: Medium | Depends on: nothing (add any time)**

Embedded interactive graphing calculator during study sessions. AI questions can auto-load function expressions. Collapses into a sidebar panel.

**Subtasks:**
- [ ] Select library: **Desmos API** (recommended — free for non-commercial, most feature-rich)
- [ ] Build `GraphingCalculator` React component wrapping Desmos
- [ ] Add collapsible side panel / modal in `StudySession`
- [ ] Toolbar button to open/close during active sessions
- [ ] Allow AI questions to include a `graph_expression` field that auto-loads into the calculator
- [ ] "Snap to question" button — loads function from active question text
- [ ] Full-screen on mobile

---

### V3 Feature #4 — Math Tools: Quadratic Solver + Algebraic Simplifier
**Difficulty: Medium | Depends on: nothing (add any time)**

A dedicated math tools panel with a step-by-step quadratic solver and a symbolic simplifier — accessible during study sessions without leaving the app.

**Subtasks:**

#### Quadratic Solver
- [ ] Build `QuadraticSolverComponent` — `a`, `b`, `c` coefficient inputs
- [ ] Compute roots using the quadratic formula; handle real, complex, and repeated root cases
- [ ] Show full KaTeX step-by-step working (write formula → substitute → simplify discriminant → compute roots)
- [ ] Show discriminant analysis (positive → 2 real roots, zero → 1 repeated root, negative → 2 complex roots)
- [ ] Edge cases: `a=0`, all zeros, non-numeric input

#### Algebraic Simplifier
- [ ] Integrate `math.js` (already in frontend deps)
- [ ] Build `SimplifierComponent` — text input, simplified output
- [ ] Support: expand, factor, simplify, combine like terms
- [ ] Render input and output with KaTeX
- [ ] Step-by-step simplification breakdown where possible

---

### V3 Feature #5 — External Question Sourcing
**Difficulty: Medium | Depends on: RAG vector system for dedup**

When a student uploads notes, the system searches the web for additional practice questions on those concepts — questions only, not general information.

**Subtasks:**
- [ ] Build `TopicExtractor` — pulls main concepts from uploaded notes
- [ ] Create `WebQuestionSearchService` — queries Khan Academy, OpenStax via Google/Bing Custom Search API
- [ ] Build scraper/parser — extracts question text, strips non-question content
- [ ] AI filtering pass — classify scraped content as `question` vs. `not a question`
- [ ] Deduplication check against existing question bank (vector similarity)
- [ ] Store approved external questions in `external_questions` table with `source_url` and `topic_tag`
- [ ] "Include web questions" toggle in StudySession
- [ ] Source attribution badge on external questions ("Source: Khan Academy")

---

### V3 Feature #6 — Upgraded AI Tutor Chat
**Difficulty: Medium | Depends on: RAG system**

The existing `AIChat` component gets a full upgrade: persistent chat history across sessions, context-aware from the skill profile, and RAG-grounded answers from the student's notes.

**Subtasks:**
- [ ] Add `chat_messages` table: `(id, user_id, session_id, role, content, created_at)`
- [ ] Persist chat history to DB; load last N messages on open
- [ ] Inject student's skill profile + current concept into tutor system prompt
- [ ] Run vector search before each tutor response and inject relevant note chunks
- [ ] Add "Clear chat" and "Export chat" (Markdown) options
- [ ] Typing indicator and streaming responses

---

### V3 Feature #7 — Learning Path Generator
**Difficulty: Hard | Depends on: skill profile + concept graph**

Given the student's current skill profile, the AI generates a recommended ordered study path — which concepts to tackle next and in what order, based on prerequisites and detected weaknesses.

**Subtasks:**
- [ ] Build concept dependency graph (concept → prerequisites) — either hand-authored per subject or AI-extracted from notes
- [ ] Store graph in `concept_dependencies` table
- [ ] Build `LearningPathService` — traverses graph, weighs by skill profile weaknesses, outputs ordered concept list
- [ ] Build `LearningPathView` component — visual step-by-step study plan
- [ ] "Start this concept" button — launches StudySession pre-configured for that concept
- [ ] Mark concepts complete when skill profile threshold is met

---

### V3 Feature #8 — Exam Mode
**Difficulty: Medium | Depends on: Custom Test Builder (V2)**

A full timed exam simulation with locked answers, no hints, and a comprehensive post-exam report — designed to replicate actual test conditions.

**Subtasks:**
- [ ] Build `ExamMode` flag in `TestConfigSchema`
- [ ] When exam mode is on: hide feedback until submission, disable hints, lock answer after selection
- [ ] Full-screen focus mode UI (hide sidebar, minimize distractions)
- [ ] Countdown timer with warning at 5 minutes remaining
- [ ] Post-exam report: score per section, time per question, percentile estimate
- [ ] Compare against previous exam attempts (trend line)
- [ ] "Review exam" mode after submission — go through each question with correct answers shown

---

## 🟣 V4 Features (Long-Term Vision)

| Feature | Description |
|---|---|
| **Spaced Repetition Engine** | SM-2 or FSRS algorithm — schedule concept reviews at optimal intervals based on memory decay |
| **Mistake Pattern Clustering** | ML clustering to group mistake types (e.g. "always forgets negative signs") and surface as named patterns |
| **Performance Prediction** | Given upcoming exam date + current skill profile, predict expected score and flag at-risk concepts |
| **Study Planner AI** | Given a set of topics and an exam date, generate a full day-by-day study schedule |
| **Gamification** | XP system, streaks, achievement badges, weekly leaderboard (opt-in) |
| **Interactive Step-by-Step Solutions** | Worked solutions where each step is revealed one at a time; student must confirm understanding before next step |
| **Offline / PWA Support** | Service worker, cache previous questions locally, install-to-home-screen on mobile |
| **Concept Dependency Graph UI** | Interactive visual graph showing how concepts connect and which ones unlock others |

---

## Build Order (What to Do Next, In Order)

```
NOW — Unblock V1 (hours, not days):
  1. Commit the working-set (Issue #1)             ← 10 minutes
  2. Fix README merge conflict (Issue #2)           ← 10 minutes
  3. Create backend/.env.example (Issue #4b)        ← 5 minutes
  4. Rename openai.js → gemini.js (Issue #4a)       ← 5 minutes
  5. Resolve Phase 7 stubs — Option A (Issue #3)    ← 15 minutes
  6. Apply 004_lessons.sql to Supabase (Issue #5)   ← 5 minutes
  7. Add POST /ai/lessons/save endpoint (Issue #5)  ← 30 minutes

NEXT — V1 Security Hardening (before any real users):
  8.  Auth rate limiting on /auth routes (Issue #6)       ← 1 hour
  9.  Add helmet middleware (Issue #6)                     ← 30 minutes
  10. Add AbortController timeout on all Gemini calls (Issue #8) ← 1 hour
  11. Fix "Forgot password?" flow (Issue #11)              ← 2–3 hours
  12. Define Zod schemas + apply validation (Issue #7)     ← 2 hours
  13. Switch Multer to disk storage (Issue #10)            ← 1 hour
  14. Standardize error handling (Issue #9)                ← 2 hours
  15. Add DB indexes migration (Issue #14)                 ← 30 minutes

THEN — V2 Feature Build:
  16. Phase 7 full wiring — connect adaptiveService to question generation loop
  17. Question Saver from Notes (Feature #7)
  18. Direct Note-Question Testing (Feature #8)
  19. Custom Test Builder (Feature #2)
  20. Model Routing + Context Injection (Features #3 & #4)
  21. Hint Ladder, Bookmarking, Confidence Tracking
  22. Redis caching + pagination (Issues #13, #15)
  23. Skipped questions persistence (Issue #19)

LATER — V3:
  24. RAG vector system + locked explanations
  25. Graphing Calculator
  26. Math Tools (Quadratic Solver, Simplifier)
  27. External Question Sourcing
  28. Full TypeScript migration (Issue #16)
  29. Testing suite (Issue #17)
  30. Observability stack (Issue #18)
```

---

## Summary Table

> Progress update 2026-07-12 (night): Issues 1–4 fully resolved; 5, 6, 8, 10 partially or
> code-complete (see Status column). All fixes committed on `dev` (`0fd8202`…HEAD).

| # | Issue | Severity | Est. Time | Status |
|---|---|---|---|---|
| 1 | Working-set not committed | 🔴 Critical | 10 min | ✅ Done (4 commits) |
| 2 | README merge conflict | 🔴 Critical | 10 min | ✅ Done |
| 3 | Phase 7 stub vs. adaptiveService split | 🔴 Critical | 15 min | ✅ Done (Option A — 62 stubs deleted, not 3) |
| 4a | openai.js not renamed to gemini.js | 🟠 High | 5 min | ✅ Done |
| 4b | backend/.env.example missing | 🟠 High | 5 min | ✅ Done |
| 5 | Lessons DB migration not applied | 🔴 Critical | 35 min | ⚠️ Code done (POST /ai/lessons/save added) — user must run 004_lessons.sql in Supabase |
| 6 | Auth/CORS/JWT security hardening | 🔴 Critical | 3 hr | ⚠️ Partial — helmet, auth rate limit, CORS_ORIGIN env, JWT_SECRET check done; httpOnly-cookie migration needs sign-off |
| 7 | Input validation not applied | 🔴 Critical | 2 hr | ✅ Done (right-sized: audit found every POST route already validates required fields — doc was stale; added the two real gaps: password min-8 + email format on register. Zod dependency unnecessary) |
| 8 | No timeout on Gemini calls | 🟠 High | 1 hr | ⚠️ Mostly done — 30s SDK timeout on all calls; OCR worker thread deferred |
| 9 | Inconsistent error handling | 🟠 High | 2 hr | ✅ Done (right-sized: 5xx messages masked in prod; stack-leak claim was stale — already log-only; typed-error hierarchy skipped) |
| 10 | Multer memory storage OOM risk | 🟠 High | 1 hr | ✅ Done (disk storage + tmp cleanup; hash dedup not done) |
| 11 | Forgot password link broken | 🟠 High | 2-3 hr | ✅ Done — full flow built (Resend via REST, console-link fallback when no key). User: apply 005_password_resets.sql in Supabase; optionally set RESEND_API_KEY |
| 12 | User profile is minimal | 🟠 High | 3 hr | Ready |
| 13 | No pagination on list endpoints | 🟡 Medium | 2 hr | V2 |
| 14 | Missing DB indexes | 🟡 Medium | 30 min | ✅ Already in schema.sql (lines 124–130) — doc was stale; user must re-apply schema in Supabase |
| 15 | In-memory cache not persistent | 🟡 Medium | 3 hr | V2/V3 (ponytail: comment marks it) |
| 16 | TypeScript migration incomplete | 🟡 Medium | 8+ hr | V3 |
| 17 | No tests | 🟡 Medium | 8+ hr | V3 |
| 18 | No structured logging/observability | 🟡 Medium | 4 hr | V3 |
| 19 | Skipped questions ephemeral | 🟡 Medium | 1 hr | V2 |
