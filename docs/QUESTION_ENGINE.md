# Question Engine

The question engine is the core feature of the platform.
It selects, generates, and validates questions based on student context.

---

## Inputs

| Input | Source |
|---|---|
| Topic / Concept | Selected from uploaded document concepts |
| Difficulty | Computed by AdaptiveEngine from attempt history |
| TAC Type | Selected by user or computed from weak areas |
| Weakness Data | skill_profile table for this user + concept |

---

## Process

```
1. Select Concept
   (weakest concept from skill_profile, or user-selected)
        ↓
2. Select TAC Type
   (tacEngine: pick lowest avg score TAC type)
        ↓
3. Select Difficulty
   (difficultyEngine: based on last 3 attempt scores)
        ↓
4. Generate Question via AI
   (fill questionGeneration.txt prompt, call OpenAI)
        ↓
5. Verify + Format
   (questionFormatter: check required fields, parse LaTeX)
        ↓
6. Save to DB
   (questions table, linked to concept)
        ↓
7. Return Question Object
```

---

## Question Object Structure

```json
{
  "id": "uuid",
  "text": "Find the derivative of f(x) = 3x² + 2x ...",
  "answer": "f'(x) = 6x + 2",
  "explanation": "Using the power rule: d/dx(xⁿ) = nxⁿ⁻¹ ...",
  "hint": "Apply the power rule to each term separately.",
  "difficulty": 3,
  "tac_type": "A",
  "concept": "Derivatives"
}
```

---

## Difficulty Logic

| Condition | Action |
|---|---|
| Last 3 avg score > 80% | Increase difficulty by 1 |
| Last 3 avg score < 50% | Decrease difficulty by 1 |
| 50% ≤ avg score ≤ 80% | Keep current difficulty |
| Difficulty at max (5) | Stay at 5 |
| Difficulty at min (1) | Stay at 1 |

---

## Mistake Repetition Rule

If the same concept is answered incorrectly 3 times in a row:
1. Switch to **Knowledge (K)** TAC type — reinforce fundamentals
2. Reduce difficulty by 1
3. Trigger `mistakeAnalysis.txt` prompt — generate targeted explanation

---

## Diagnostic Quiz Logic

At session start, generate 4 questions:
- 1 Easy Knowledge
- 1 Medium Application
- 1 Medium Thinking
- 1 Hard Calculation (if applicable)

Use results to set initial difficulty and identify weak TAC types before the session begins.
