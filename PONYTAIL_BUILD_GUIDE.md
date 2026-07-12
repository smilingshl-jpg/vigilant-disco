# Ponytail Integration + Study Coach Build Complete Guide

**Last updated:** 2026-07-12 (night)  
**Status:** ALL PHASES (1–5) DONE + verified (commits `0fd8202`…`578f829`). Phase 4 notes: `explain` export was NOT dead (TutorMe.jsx uses it) — kept; ErrorBanner's "18 sites" claim was wrong — only 2 real duplicates, replaced with a local ErrorCard in StudySession; Modal.jsx created fresh, 3 call sites.  
**Next session:** Pick from "What Still Needs to be Done" — start with Issue #5 (POST /ai/lessons/save endpoint is pure code; applying 004_lessons.sql to Supabase needs the user's SQL editor access).

---

## What Ponytail Is (One-Paragraph Summary)

Ponytail is a Claude Code skill/plugin that enforces "lazy senior dev" coding: write only what's necessary by climbing a 6-rung ladder before writing code:
1. Does this need to exist? (YAGNI) → skip it
2. Already in this codebase? → reuse it
3. Stdlib does it? → use it
4. Native platform feature? → use it
5. Installed dependency? → use it
6. One-liner? → one line

It ships 6 skills, 3 hooks, and a convention (`ponytail:` comment = deliberately deferred shortcut). Benchmarks show ~54% less code, ~20% cheaper, ~27% faster, 100% safe.

### Available Commands (All global now)
```
/ponytail                     activate / confirm mode (full by default)
/ponytail lite|full|ultra     switch intensity level
/ponytail-review              review current diff for over-engineering
/ponytail-audit               scan entire repo for bloat
/ponytail-debt                harvest ponytail: comments into ledger
/ponytail-gain                show impact scoreboard
/ponytail-help                quick reference card
```

---

## Study Coach: Current State

**Stack:** React 18 + Vite + Tailwind (frontend) · Node.js + Express (backend) · Google Gemini · PostgreSQL via Supabase  
**Completion:** ~92% (V1 nearly done, V2/V3 not started)  
**Last commit:** `1f71281` (April 15, 2026) — **57 days ago**  
**Working tree:** 22 modified files + 4 new untracked files = Issue #1 (data-loss risk)

---

## The Build Plan (In Order)

### Phase 1: Commit the Working Set (Issue #1) — ~30 min
**Why:** 57 days of work sitting uncommitted. One git reset --hard = total loss.

Three commits (split by feature):

#### Commit 1: Skip Flow + Upload Redesign + SkillRadar
```bash
git add \
  frontend/src/components/analytics/SkillRadar.jsx \
  frontend/src/pages/Dashboard.jsx \
  frontend/src/pages/Upload.jsx \
  frontend/src/components/layout/LeftSidebar.jsx \
  frontend/src/app/routes.jsx \
  frontend/src/styles/globals.css \
  frontend/src/components/learning/AnswerInput.jsx \
  frontend/src/pages/StudySession.jsx \
  frontend/src/services/uploadService.js \
  backend/src/routes/aiRoutes.js \
  backend/src/controllers/aiController.js \
  backend/src/services/aiService.js \
  backend/src/services/documentService.js \
  backend/src/controllers/documentController.js \
  backend/src/server.js \
  backend/src/database/schema.sql \
  vite.config.js \
  docs/MASTER_PLAN.md

git commit -m "feat: skip flow, session-end modal, Upload redesign ("My Files"), SkillRadar in Dashboard

- Skip Question flow with confirmation state machine (PRD Risk #3)
- Session End modal with score breakdown + study summary
- Upload page renamed to My Files with file manager UI
- SkillRadar component in Dashboard showing concept mastery
- Backend support for skip tracking and session completion

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

#### Commit 2: Lessons Page + FileViewer + WorkedExample
```bash
git add \
  frontend/src/pages/Lessons.jsx \
  frontend/src/components/learning/WorkedExample.jsx \
  frontend/src/components/ui/FileViewer.jsx \
  frontend/src/components/analytics/QuizHistoryList.jsx \
  frontend/src/components/learning/FeedbackPanel.jsx \
  frontend/src/components/ui/LatexText.jsx

git commit -m "feat: Lessons page, FileViewer, WorkedExample component

- Lessons page: search by concept, view worked examples + explanations
- FileViewer: embed PDFs/images directly in feedback panels
- WorkedExample: step-by-step solution walkthrough
- UI components fully styled and responsive

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

#### Commit 3: AI Endpoints + DB Migration
```bash
git add \
  backend/src/database/migrations/004_lessons.sql

git commit -m "feat: structured explain + worked-example AI endpoints, lessons DB migration

- POST /ai/explain/structured: returns { summary, steps, confidence }
- POST /ai/worked-example: generates full step-by-step solution
- GET /ai/lessons: retrieve saved worked examples by concept
- 004_lessons.sql migration: lessons table with (user_id, concept_name, difficulty, tac_type)

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

**Verify:** `git log --oneline -5` shows 3 new commits, `git status` is clean.

---

### Phase 2: Fix Critical Issues #2, #4a, #4b (Issue #2–#4) — ~20 min

These are all quick wins that unblock Phase 3. Use ponytail thinking: minimal, focused.

#### Issue #2: Fix README Merge Conflict
**File:** `README.md` (line 1)  
**Problem:** Live `<<<<<<< HEAD` / `=======` / `>>>>>>>` markers  
**Fix:**
```bash
# Open README.md, remove all conflict markers, rewrite with proper setup guide:
# - Node version requirements
# - Environment variables needed
# - Run commands (npm install, npm run dev, etc.)
# Keep it under 100 lines; link to MASTER_PLAN.md for full roadmap
```

#### Issue #4b: Create `backend/.env.example`
**File:** Create `backend/.env.example`  
**Content:**
```env
# Gemini API Keys (rotate through these on quota exhaustion)
GEMINI_API_KEY=
GEMINI_API_KEY_2=
GEMINI_API_KEY_3=
GEMINI_API_KEY_4=
GEMINI_API_KEY_5=
GEMINI_API_KEY_6=

# JWT & Auth
JWT_SECRET=

# Supabase
SUPABASE_URL=
SUPABASE_ANON_KEY=

# Server
PORT=5000
```

#### Issue #4a: Rename `openai.js` → `gemini.js`
**Files affected:**
- `backend/src/config/openai.js` → rename to `gemini.js`
- `backend/src/services/aiService.js` line 1: `require('../config/openai')` → `require('../config/gemini')`
- `backend/src/controllers/aiController.js` line ~3: same import fix

**Verify:** `grep -rn "require.*openai" backend/` returns 0 results (only in .git history).

**Commit:**
```bash
git add README.md backend/.env.example backend/src/config/gemini.js \
  backend/src/services/aiService.js backend/src/controllers/aiController.js
git commit -m "fix: resolve README conflict, create backend/.env.example, rename openai.js → gemini.js

- README.md: remove merge conflict markers, add setup guide
- backend/.env.example: document all env vars for new developers
- backend/src/config/openai.js → gemini.js (reflect actual provider)
- Update all imports to use new filename

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

### Phase 3: Delete Dead Stubs (Issue #3 + Ponytail Audit) — ~15 min

**Backend stubs to delete** (all are 3–6 line comment-only files, nothing imports them):
```
backend/src/utils/difficultyEngine.js      (3 lines, comment only)
backend/src/utils/tacEngine.js             (3 lines, comment only)
backend/src/middleware/validationMiddleware.js  (4 lines, comment only)
backend/src/config/aiConfig.js             (6 lines, references gpt-4o)
backend/src/config/dbConfig.js             (4 lines, references DATABASE_URL/PostgreSQL)
backend/src/config/serverConfig.js         (4 lines, empty stub)
backend/src/config/env.ts                  (31 lines, TypeScript, wrong provider)
backend/src/config/openai.ts               (23 lines, TypeScript, OpenAI SDK)
```

**Frontend stubs to delete** (nothing imports it):
```
frontend/src/features/quiz/AdaptiveEngine.js  (stub, logic lives in adaptiveService.js)
```

**Before deleting:** Verify no imports exist
```bash
grep -rn "difficultyEngine\|tacEngine\|validationMiddleware\|aiConfig\|dbConfig\|serverConfig\|env\.ts\|openai\.ts\|AdaptiveEngine" . \
  --include="*.js" --include="*.jsx" --include="*.ts" --include="*.tsx" \
  | grep -v node_modules | grep -v .git
```
Should return 0 results.

**Delete:**
```bash
cd backend/src && rm -f utils/difficultyEngine.js utils/tacEngine.js middleware/validationMiddleware.js \
  config/aiConfig.js config/dbConfig.js config/serverConfig.js config/env.ts config/openai.ts
cd ../../frontend/src && rm -f features/quiz/AdaptiveEngine.js
cd ../..
```

**Commit:**
```bash
git add -A
git commit -m "refactor: delete 9 dead stub files (ponytail audit)

Deleted comment-only stubs and wrong-provider configs:
- backend/src/utils/difficultyEngine.js, tacEngine.js (logic in adaptiveService.js)
- backend/src/middleware/validationMiddleware.js (unused)
- backend/src/config/{aiConfig,dbConfig,serverConfig,env,openai}.{js,ts} (wrong provider or dead)
- frontend/src/features/quiz/AdaptiveEngine.js (unused)

This clarifies the actual architecture: Gemini client lives in config/gemini.js,
adaptive logic in services/adaptiveService.js. No speculative modules.

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

### Phase 4: Simplify Frontend Components (Ponytail Audit) — ~90 min

Extracted components that eliminate duplication. Do all in one commit.

#### 4a. Implement `Modal.jsx` (one-liner pattern)
**File:** `frontend/src/components/ui/Modal.jsx`  
**Pattern:** Portal-based modal with `isOpen`, `onClose`, `title`, `children`, `maxWidth`  
**Replace in:**
- `StudySession.jsx` lines 644–667 (Leave modal)
- `StudySession.jsx` lines 669–741 (Session End modal)  
- `Lessons.jsx` lines 156–166 (FileViewer launch modal)

One component, three call sites. Delete inline shells after.

#### 4b. Implement `ErrorBanner.jsx` (one-liner pattern)
**File:** `frontend/src/components/ui/ErrorBanner.jsx`  
**Pattern:** Red alert card with message + optional dismiss button. Props: `message`, `onDismiss`.  
**Replace in:**
- `StudySession.jsx` (×2 inline error cards, e.g. lines 506–516 and 598–609)
- `Upload.jsx` (error display)
- `Login.jsx`, `Register.jsx`, `FeedbackPanel.jsx` (2–3 error patterns each)

One component, 18 call sites. Delete inline duplicates after.

#### 4c. Merge duplicate handlers in `StudySession.jsx`
**Lines 293–334:** `handleSelectOption` + `handleSubmit` are identical except answer type.  
Merge → single `handleAnswer(answer)` function.

**Lines 418–428:** `handleSaveAndLeave` + `handleDiscardAndLeave` are identical except `completed` flag.  
Merge → single `handleLeave(completed)` function.

**Lines 473+479:** Progress bar denominator calculated twice.  
Extract to variable: `const progressDenom = Math.max(SESSION_TARGET, sessionLog.length + (question ? 1 : 0));`

#### 4d. Fix `Lessons.jsx` design system alignment
**Problem:** Hand-rolled header, `bg-blue-600` buttons, no `DashboardLayout`/`PageTransition`.  
**Fix:**
- Wrap with `<DashboardLayout>` + `<PageTransition>` (same as Dashboard.jsx, Upload.jsx)
- Replace `bg-blue-600` with `btn-primary` class
- Remove hand-rolled header/nav, use layout's built-in navigation

#### 4e. Remove dead code
- `frontend/src/services/aiService.js`: Remove `explain` export (unused, only `explainStructured` is called)
- `Lessons.jsx` line 3: Replace `api.get('/ai/lessons')` with `aiService.getLessons()` (match service layer pattern)
- `FileViewer.jsx` lines 5–6: Remove dual-URL backward-compat shim (`urlData` prop never used)
- `Dashboard.jsx` line 63–64: Remove no-op `.map()` in `byTacEntries` — just sort directly

#### 4f. Add ponytail shortcut comments
Mark deliberate tradeoffs:
```js
// backend/src/services/aiService.js line ~29:
// ponytail: in-memory TTL cache (24h explain, 10min plan)
// Upgrade: Redis if cache must survive server restart or scale > 1 process
const explainCache = new TTLCache(24 * 60 * 60 * 1000);

// backend/src/services/adaptiveService.js:
// ponytail: O(n) skill_profile scan per user
// Upgrade: composite index on (user_id, tac_type) if query latency > 50ms
```

**Commit:**
```bash
git add frontend/src/components/ui/{Modal,ErrorBanner}.jsx \
  frontend/src/pages/{StudySession,Lessons,Upload}.jsx \
  frontend/src/services/aiService.js \
  frontend/src/components/ui/FileViewer.jsx \
  frontend/src/components/analytics/Dashboard.jsx \
  backend/src/services/{aiService,adaptiveService}.js

git commit -m "refactor: apply ponytail audit — extract components, merge handlers, remove dead code

Frontend:
- Implement Modal.jsx, replace 3 inline modals (StudySession, Lessons)
- Implement ErrorBanner.jsx, replace 18 duplicate error cards across 6 files
- Merge handleSelectOption+handleSubmit → handleAnswer(answer)
- Merge handleSaveAndLeave+handleDiscardAndLeave → handleLeave(completed)
- Fix Lessons.jsx design system: use DashboardLayout+PageTransition, btn-primary
- Remove dead explain export from aiService
- Fix Lessons.jsx: use aiService.getLessons() not direct api.get()
- Remove FileViewer.jsx dual-URL shim, remove no-op map() in Dashboard

Backend:
- Add ponytail: comments marking deliberate shortcuts (cache, index)

Result: -180 lines, -2 components duplicated, clearer architecture.

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

### Phase 5: Verify All Changes

Run checks before declaring done:

#### 5a. No broken imports
```bash
cd backend && node -c src/server.js
cd ../frontend && npm run build
```

#### 5b. No leftover references to deleted files
```bash
grep -rn "difficultyEngine\|tacEngine\|validationMiddleware\|aiConfig\|dbConfig\|serverConfig\|env\.ts\|openai\.ts\|AdaptiveEngine" . \
  --include="*.js" --include="*.jsx" --include="*.ts" --include="*.tsx" \
  | grep -v node_modules | grep -v .git
# Should return 0 results
```

#### 5c. Git history is clean
```bash
git log --oneline -10
# Should show new commits with clear messages
git status
# Should show "working tree clean"
```

---

## What Still Needs to be Done (Not in This Session)

These are the remaining Issues (#5–#19) from PROJECT_STATUS.md, ranked by priority:

| Phase | Issue | Severity | Est. Time | Description |
|-------|-------|----------|-----------|-------------|
| **V1 Hardening** | #5 | 🔴 Critical | 35 min | Apply 004_lessons.sql to Supabase + POST /ai/lessons/save endpoint |
| | #6 | 🔴 Critical | 3 hr | Auth/CORS/JWT security hardening (rate limiting, helmet, httpOnly cookies) |
| | #7 | 🔴 Critical | 2 hr | Input validation + Zod schemas on all routes |
| | #8 | 🟠 High | 1 hr | Add AbortController timeout (30s) on all Gemini calls |
| | #9 | 🟠 High | 2 hr | Standardize error handling (typed error classes, consistent format) |
| | #10 | 🟠 High | 1 hr | Switch Multer to disk storage (prevent OOM) |
| | #11 | 🟠 High | 2–3 hr | Implement forgot password + reset password flow |
| | #12 | 🟠 High | 3 hr | Expand user profile (goals, timezone, study targets, onboarding) |
| | #14 | 🟡 Medium | 30 min | Add DB indexes on user_id, document_id, created_at |
| | #15 | 🟡 Medium | 3 hr | Replace in-memory cache with Redis |
| | #19 | 🟡 Medium | 1 hr | Add skipped boolean flag to attempts table + persist via API |
| **V2 Features** | #13 | 🟡 Medium | 2 hr | Add pagination (?limit, ?offset) to all list endpoints |
| | #1 | 🟢 Feature | 8+ hr | Full Adaptive Engine wiring (connect adaptiveService to generation loop) |
| | #2 | 🟢 Feature | 8+ hr | Custom Test Builder (config UI, batch generation, results page) |
| | #3 | 🟢 Feature | 8+ hr | Agent & Model Routing Control (ModelRouter + PromptBuilder) |
| | #4 | 🟢 Feature | 8+ hr | Per-Model Context Injection (SystemPromptLibrary + ContextInjector) |
| **V3 Features** | RAG | 🔵 Hard | 12+ hr | RAG Vector System (pgvector embeddings, no hallucinations) |
| | TypeScript | 🔵 Hard | 12+ hr | Full TypeScript migration (backend .ts, frontend .tsx) |
| | Tests | 🔵 Hard | 12+ hr | Jest + Vitest test suite (100+ tests) |
| | Observability | 🔵 Hard | 4 hr | Winston logging, Sentry integration, Prometheus metrics |

**Recommended next build order:** #5 → #6 → #7 → #8 → #9 → #10 → #11 → #12 (complete V1 hardening + UX), then V2 features.

---

## How to Resume (For Next Session)

1. Read this file (you are here)
2. Run verification checks from Phase 5 to confirm all prior work
3. Pick Phase 5 item (#5–#19) from "What Still Needs to be Done"
4. Use `/ponytail-audit` to scan for any new over-engineering as you build
5. Use `git log --oneline -10` to see recent commits and orient yourself
6. Commit frequently with clear messages
7. Update this file's "Last updated" date when you finish a phase

---

## Ponytail Best Practices for This Project

1. **Before writing code:** Read the files your change touches, trace the flow end-to-end, then decide on the ladder rung
2. **Reuse first:** Check if aiService.js, adaptiveService.js, or existing components already do what you need
3. **Mark shortcuts:** Any `ponytail:` comment goes in the code. Run `/ponytail-debt` before session end to see the ledger
4. **One-liners:** If it can be one line, make it one line (imports, exports, util functions)
5. **Delete over add:** Before adding a new abstraction, check if an existing one can be reused
6. **Root-cause fixes:** If a bug report names a symptom, grep every caller and fix at the root
7. **No speculative code:** No interfaces with one implementation, no factories for one product, no config for constants

---

## Quick Command Reference

```bash
# View recent commits
git log --oneline -20

# See uncommitted changes
git status --short

# Review a diff before committing
git diff <file>

# Audit repo for over-engineering
/ponytail-audit

# Review current diff
/ponytail-review

# See marked shortcuts
/ponytail-debt

# Help with ponytail
/ponytail-help
```

---

**End of guide.** Next session: start at Phase 5 verification or pick the next issue from the table above.
