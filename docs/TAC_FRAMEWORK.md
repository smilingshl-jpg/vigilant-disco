# TAC Framework

TAC is a question classification system aligned with the Canadian education curriculum.
It ensures students practice all cognitive levels, not just memorisation.

---

## The 4 Categories

### K — Knowledge
Definition questions. Formulas. Facts.
Tests: recall and recognition.

**Example:**
> What is the definition of a derivative?

**When to use:**
- When student is new to a concept
- When student repeatedly fails Application/Thinking questions
- As reinforcement after 3 consecutive wrong answers

---

### A — Application
Apply a known concept to a concrete problem.
Tests: procedural fluency.

**Example:**
> Find the maximum profit given: P(x) = -2x² + 40x - 100

**When to use:**
- After student demonstrates Knowledge understanding
- Most common question type in regular practice

---

### T — Thinking
Multi-step problem solving. Novel scenarios.
Tests: higher-order reasoning.

**Example:**
> Design an equation to model a population that doubles every 3 years.
> At what point does it exceed 1 million?

**When to use:**
- When student has strong Application scores
- For exam preparation mode
- Challenge questions

---

### C — Communication
Explain reasoning. Justify steps. Describe mathematically.
Tests: conceptual depth and articulation.

**Example:**
> Explain why the derivative of a function equals the slope of its tangent line
> at any given point. Use a diagram if helpful.

**When to use:**
- Rotation with A and T types
- When student's accuracy is high but explanations are weak

---

## Implementation

### Tagging
Every question in the database has a `tac_type` field: `K`, `A`, `T`, or `C`.

### User Selection
Users can filter to a specific TAC type from the LeftSidebar.
If no filter is set, the `tacEngine` selects the type with the lowest avg score.

### Question Generator Mapping
| TAC | Prompt instruction |
|---|---|
| K | "Generate a definition/recall question about {{concept}}" |
| A | "Generate a step-by-step application question about {{concept}}" |
| T | "Generate a multi-step problem-solving question about {{concept}}" |
| C | "Generate a question asking the student to explain {{concept}} in their own words" |

---

## TAC Balance Target

In a full session of 10 questions, aim for:
- K: 1–2 (fundamentals reinforcement)
- A: 4–5 (core practice)
- T: 2–3 (challenge)
- C: 1–2 (communication)

Adjust based on student weakness data.
