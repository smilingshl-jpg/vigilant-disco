# AI Study Coach — Feature Plan & Subtask Breakdown

This document captures the full set of planned features, broken into actionable subtasks, organized by version and dependency order. It incorporates the Question Intelligence Engine architecture and all 8 newly scoped features.

---

## New Features — Overview

| # | Feature | Version Target | Difficulty |
|---|---------|---------------|------------|
| 1 | External Question Sourcing (search online for extra questions from notes) | V3 | Medium |
| 2 | Custom Test Builder (select X amount of each question type) | V2 | Medium |
| 3 | Agent & Model Routing Control (lock specific models to specific tasks) | V2 | Hard |
| 4 | Per-Model Skills & Context Injection (optimize each model with system context) | V2 | Hard |
| 5 | Graphing Calculator | V3 | Medium |
| 6 | Math Tools — Quadratic Solver, Simplifier, RAG-locked Explanations | V3 | Hard |
| 7 | Question Saver (detect + save questions from uploaded notes) | V2 | Medium |
| 8 | Direct Note-Question Testing (test on questions found in your notes) | V2 | Easy (depends on #7) |

---

## Feature 1 — External Question Sourcing

**Goal:** When a user uploads notes on a topic, the system searches the web for additional practice questions on those concepts (not for extra info — only for extra questions).

### Subtasks

- [ ] Build a `TopicExtractor` that pulls the main concepts from uploaded notes
- [ ] Create a `WebQuestionSearchService` that queries sources like Khan Academy, OpenStax, or other open-question banks via search API (e.g., Google Custom Search or Bing Search API)
- [ ] Build a scraper/parser that extracts question text from retrieved pages (strip non-question content)
- [ ] AI filtering pass: classify scraped content as "question" vs "not a question", discard non-questions
- [ ] Deduplication check against existing saved questions in the DB
- [ ] Store approved external questions in the `external_questions` table with source URL and topic tag
- [ ] Surface external questions inside study sessions as a toggle ("Include web questions")
- [ ] Show source attribution on external questions (e.g., "Source: Khan Academy")

---

## Feature 2 — Custom Test Builder

**Goal:** A dedicated Test Mode where the user selects exactly how many of each question type they want (e.g., 5 multiple choice, 3 short answer, 2 written), then gets a full test with a time limit and a final score report.

### Subtasks

- [ ] Build `TestBuilderPage` component with format selector UI
  - [ ] Number input per question type (MC, short answer, written, multi-step)
  - [ ] Concept/topic multi-select filter
  - [ ] TAC type toggle (K / T / A / C / Mixed)
  - [ ] Difficulty level selector (1–6 scale)
  - [ ] Optional time limit input
- [ ] Build `TestConfigSchema` — the object that defines a test before generation
- [ ] Create `TestGenerationService` on backend: takes config, calls AI to batch-generate all questions at once
- [ ] Build `TestSession` component — renders questions one at a time or all at once (user toggle)
  - [ ] Timer component if time limit set
  - [ ] Progress indicator (e.g., Question 3 of 10)
  - [ ] Lock answers once submitted (no editing)
- [ ] Build `TestResultsPage` — full score breakdown after submission
  - [ ] Score per question type
  - [ ] Score per TAC category
  - [ ] Which questions were missed (with correct answers shown)
  - [ ] Option to retry only missed questions
- [ ] Store test attempts in DB under `test_attempts` table
- [ ] Link test performance to skill profile (Phase 7 adaptive engine uses this)

---

## Feature 3 — Agent & Model Routing Control

**Goal:** A settings panel where you define which AI model handles which task (question generation, answer grading, explanation, tutoring, etc.) — and these assignments are locked so the system always uses the right model for the right job.

### Subtasks

- [ ] Define `ModelRegistry` — a config object/file that maps task types to model names
  ```
  questionGeneration → gemini-2.0-flash
  answerGrading → gemini-2.0-flash
  explanationGeneration → gemini-2.0-pro (more detailed)
  tutorChat → gemini-2.0-flash
  conceptExtraction → gemini-2.0-flash
  ```
- [ ] Create `ModelRouter` service on backend that all AI calls must pass through
  - [ ] `ModelRouter.call(taskType, prompt)` — looks up the correct model and routes the call
  - [ ] Hard-coded fallback if a model is unavailable
  - [ ] Logging: log which model handled which task
- [ ] Build `ModelControlPanel` in settings UI
  - [ ] Dropdown per task type to select model
  - [ ] "Lock" toggle per task — when locked, model cannot be changed at runtime
  - [ ] Visual indicator showing which models are currently active
- [ ] Admin-only: allow override of locked models via a separate admin key
- [ ] Store model config in DB (or config file) so settings persist across sessions
- [ ] Write unit tests: confirm each task type routes to the correct model

---

## Feature 4 — Per-Model Skills & Context Injection

**Goal:** Each model/agent gets a customized system prompt with domain-specific skills and context baked in, so for example the "explanation" model always knows the curriculum, the student's level, and the expected explanation format.

### Subtasks

- [ ] Define `SystemPromptLibrary` — a set of base system prompts per agent role:
  - [ ] `questionGeneratorPrompt` — includes curriculum rules, TAC definitions, difficulty scale, output JSON schema
  - [ ] `gradingPrompt` — includes rubric standards, partial credit rules, mistake categories
  - [ ] `explanationPrompt` — includes step-by-step format rules, "no hallucination" instruction (see Feature 6), curriculum style guide
  - [ ] `tutorPrompt` — includes Socratic method, hint ladder rules, tone settings
  - [ ] `conceptExtractorPrompt` — includes topic taxonomy, tagging rules
- [ ] Build `ContextInjector` — dynamically appends user-specific context to system prompts at runtime:
  - [ ] Student's current skill level per concept
  - [ ] Recent mistakes (top 3)
  - [ ] Preferred explanation style
  - [ ] Subject/curriculum being studied
- [ ] Create `PromptBuilder` utility: composes `baseSystemPrompt + injectedContext + taskPrompt`
- [ ] Version-control system prompts (store in DB with version number so you can roll back)
- [ ] Build a `PromptTestingPanel` in admin/dev UI to test any prompt with sample inputs
- [ ] Document each system prompt in `docs/PROMPT_LIBRARY.md`

---

## Feature 5 — Graphing Calculator

**Goal:** An embedded interactive graphing calculator available during study sessions so students can visualize math functions without leaving the app.

### Subtasks

- [ ] Evaluate and select graphing library:
  - Option A: **Desmos API** (easiest, most feature-rich, free for non-commercial)
  - Option B: **Function Plot** (lightweight, open source, d3-based)
  - Option C: **Mathbox** (advanced 3D, heavier)
  - Recommended: Desmos API
- [ ] Build `GraphingCalculator` React component wrapping chosen library
- [ ] Create a collapsible side panel or modal for the calculator in `StudySession` page
- [ ] Add a toolbar button to open/close the calculator during active sessions
- [ ] Allow AI-generated questions to optionally include a pre-loaded graph expression (e.g., for graph-reading questions, the question auto-loads the function)
- [ ] Add a "snap to question" feature: if a question is about `f(x) = x^2 - 4`, clicking a button loads that function into the calculator
- [ ] Mobile-friendly layout: calculator opens full-screen on small screens
- [ ] Optional: allow students to screenshot/export graphs to attach to written answers

---

## Feature 6 — Math Tools: Quadratic Solver, Simplifier & RAG-Locked Explanations

**Goal:** A math tools panel with a quadratic solver and algebraic simplifier. All explanations generated by the AI must be locked to the student's uploaded source material only — no hallucinations, no outside knowledge injected.

### Subtasks

#### Quadratic Formula Solver
- [ ] Build `QuadraticSolverComponent` — input `a`, `b`, `c` coefficients
- [ ] Compute roots (real, complex, repeated) using the quadratic formula
- [ ] Show full step-by-step working (rendered with KaTeX):
  1. Write the formula
  2. Substitute values
  3. Simplify the discriminant
  4. Compute roots
- [ ] Show discriminant analysis (positive → 2 real roots, zero → 1 root, negative → 2 complex)
- [ ] Handle edge cases: a=0, all zeros, non-numeric input

#### Algebraic Simplifier
- [ ] Integrate a symbolic math library — recommended: **math.js** (already available in frontend)
- [ ] Build `SimplifierComponent` — user types an expression, output is simplified form
- [ ] Support: expand, factor, simplify, combine like terms
- [ ] Render input and output with KaTeX
- [ ] Show step-by-step simplification if possible

#### RAG-Locked Explanations (No Hallucinations)
- [ ] Add a `sourceOnly: true` flag to the explanation AI prompt
- [ ] When `sourceOnly` is set, the system prompt instructs the model:
  - "Answer ONLY using information from the provided document context below."
  - "If the answer is not in the documents, say: 'This is not covered in your notes.'"
  - "Do not add any outside knowledge."
- [ ] Backend: before calling the explanation AI, run a RAG retrieval step — pull the top-3 relevant chunks from the user's uploaded notes (using vector search)
- [ ] Inject retrieved chunks into the prompt as `[SOURCE CONTEXT]`
- [ ] Add a visual indicator in the UI: "Answer sourced from your notes" badge on explanations that used RAG
- [ ] Add a "No source found" fallback message if vector search returns nothing relevant
- [ ] Lock the explanation output format with a strict JSON schema:
  ```json
  {
    "summary": "...",
    "steps": ["step 1...", "step 2..."],
    "source_quote": "Direct quote from notes...",
    "confidence": "high | medium | low"
  }
  ```

---

## Feature 7 — Question Saver (Detect & Extract Questions from Notes)

**Goal:** When a student uploads their notes, the AI automatically detects any questions already present in those notes (e.g., practice problems, exercises, review questions at the end of a chapter) and saves them to the question bank as tagged, reusable questions.

### Subtasks

- [ ] Build `QuestionDetectorAI` — a prompt that reads a document chunk and classifies lines/paragraphs as:
  - `is_question: true/false`
  - `question_type: multiple_choice | short_answer | written | problem`
  - `concept_tags: [...]`
  - `difficulty_estimate: 1-5`
- [ ] Run `QuestionDetectorAI` over all uploaded document chunks after processing
- [ ] Build `QuestionExtractionPipeline`:
  1. Chunk document
  2. Run detector on each chunk
  3. Collect all detected questions
  4. Dedup against existing question bank
  5. Auto-tag with concept, difficulty, source document
- [ ] Build `ExtractedQuestionsReviewUI` — show student all detected questions with:
  - [ ] Approve / discard toggle per question
  - [ ] Ability to edit question text before saving
  - [ ] Auto-suggested concept tag (editable)
- [ ] Save approved questions to `saved_questions` table with `source: "notes"` flag
- [ ] Show detected question count on the Upload page after processing ("Found 12 questions in your notes")
- [ ] Allow bulk approve / bulk discard

---

## Feature 8 — Direct Note-Question Testing

**Goal:** When the student starts a study session, they can opt to be tested specifically on the questions that were extracted from their own notes (Feature 7), not AI-generated ones.

### Subtasks

- [ ] Add a "Test from my notes" toggle to the `StudySession` start screen
- [ ] When enabled, question pool is filtered to only `source: "notes"` questions from the `saved_questions` table
- [ ] If no note-sourced questions exist for selected concept, show a message: "No questions saved from your notes for this topic. Upload notes or run question detection first."
- [ ] Mix mode: allow "Mix notes questions with AI questions" as a third option
- [ ] Track performance on note-sourced questions separately in the skill profile
- [ ] Show on the Dashboard: "You have X questions from your notes ready to practice"
- [ ] Prioritize note questions on topics the student is weakest in (same adaptive logic as generated questions)

---

## Question Intelligence Engine — Architecture Reference

This section captures the full architecture design for the advanced question generation system (the "brain" of the platform).

### Question Object Schema (Target Format)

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

### Adaptive Pipeline

```
User answers question
→ Evaluation AI analyzes answer
→ Skill profile updated
→ Weakness detection
→ Next question decided (selection AI)
→ Question generated (generation AI)
→ Hints + solution prepared
→ Delivered to user
```

### Difficulty Scale

| Level | Description |
|-------|-------------|
| 1 | Recall — basic definition/fact |
| 2 | Basic application — single step |
| 3 | Multi-step problem |
| 4 | Complex reasoning |
| 5 | Transfer learning — novel context |
| 6 | Challenge / proof level |

### Question Selection Priority Order

1. Fix active weaknesses (TAC imbalance or concept failure)
2. Reinforce recently studied topics (short-term retention)
3. Introduce next concept in learning path
4. Maintain TAC balance
5. Apply spaced repetition for older concepts

---

## Updated Roadmap — Version Targets

### V1 (Current — Existing MVP)
Auth, Dashboard, Upload, Question Generation, Answer Checking, Explanation Panel, Basic Adaptive Difficulty, Performance Tracking

### V2 (Next Target)
- [ ] Full adaptive engine (Phase 7 completion)
- [ ] Skill profile with TAC breakdown
- [ ] Custom Test Builder *(Feature 2)*
- [ ] Agent & Model Routing Control *(Feature 3)*
- [ ] Per-Model Context Injection *(Feature 4)*
- [ ] Question Saver — note question detection *(Feature 7)*
- [ ] Direct Note-Question Testing *(Feature 8)*
- [ ] Hint Ladder (3-level hints)
- [ ] Question bookmarking
- [ ] Confidence tracking
- [ ] Skill heatmap

### V3 (After V2 is stable)
- [ ] External Question Sourcing *(Feature 1)*
- [ ] Graphing Calculator *(Feature 5)*
- [ ] Math Tools: Quadratic Solver + Simplifier *(Feature 6)*
- [ ] RAG-Locked Explanations *(Feature 6)*
- [ ] Full RAG system (vector embeddings for documents)
- [ ] AI Tutor Chat (upgraded)
- [ ] Concept Relationship Mapping
- [ ] Learning Path Generator
- [ ] Exam Mode
- [ ] Multi-document support

### V4 (Advanced Platform)
- [ ] Spaced Repetition Engine
- [ ] Mistake Pattern Clustering
- [ ] Performance Prediction
- [ ] Study Planner AI
- [ ] Gamification (XP, streaks, achievements)
- [ ] Interactive Step-by-Step Solutions

---

## Feature Dependency Order (Build This Way)

```
1. Question schema + DB models        ← everything depends on this
2. Quiz engine (render, submit, check)
3. Results tracking
4. AI question generation (basic)
5. Note question detection (Feature 7) ← no AI dependency, uses doc pipeline
6. Note question testing (Feature 8)   ← depends on #5
7. Custom test builder (Feature 2)     ← depends on #2 + #3
8. Model routing + context injection (Features 3 & 4) ← before scaling AI calls
9. Graphing calculator (Feature 5)     ← independent, add anytime
10. Math tools (Feature 6)             ← independent, add anytime
11. RAG system for explanations (Feature 6 - RAG lock)
12. External question sourcing (Feature 1) ← depends on RAG + concept extraction
13. Full adaptive engine
14. Skill intelligence + analytics
```

---

*Last updated: 2026-04-06*
*Author: Vivek*
