# AI System Design

## Overview

The AI layer has 4 core jobs:

1. **Understand content** — parse uploaded documents into structured knowledge
2. **Generate questions** — produce TAC-classified questions at the right difficulty
3. **Evaluate answers** — grade student responses and explain mistakes
4. **Adapt difficulty** — decide what question to ask next based on performance

---

## AI Components

### 1. Document AI

**Input:** PDF, image, or raw text
**Output:** Topics, concepts, formulas, definitions

**Prompt pattern:**
```
Extract all concepts and topics from this document.
Classify difficulty (Easy / Medium / Hard).
Identify key formulas and definitions.
Return as structured JSON.
```

---

### 2. Question AI

**Input:** Topic, difficulty level, TAC type
**Output:** Question object (text, answer, explanation)

**Prompt pattern:**
```
Generate a grade 11 level [TAC_TYPE] question about [CONCEPT].
Difficulty: [DIFFICULTY].
Return: { question, answer, explanation, hint }
```

---

### 3. Evaluation AI

**Input:** Question text, correct answer, student answer
**Output:** Score (0–100), feedback, mistake analysis, hint

**Prompt pattern:**
```
Evaluate this student answer and explain errors step by step.
Question: {{question}}
Correct Answer: {{answer}}
Student Answer: {{student_answer}}
Return: { score, correct: bool, feedback, mistakes, hint }
```

---

### 4. Adaptive AI

**Tracks:**
- Accuracy per concept
- Speed (time per question)
- Mistake patterns

**Decides:**
- Increase difficulty if score > 80%
- Decrease difficulty if score < 50%
- Repeat concept if same mistake made 3 times
- Switch TAC type if one type is consistently weak

---

## Prompt File Locations

All prompt templates live in:
```
backend/src/ai/prompts/
```

| File | Used By |
|---|---|
| conceptExtraction.txt | Document AI |
| questionGeneration.txt | Question AI |
| answerEvaluation.txt | Evaluation AI |
| adaptiveQuestion.txt | Adaptive AI |
| explanationGeneration.txt | Solution panel |
| diagnosticQuiz.txt | Session start |
| mistakeAnalysis.txt | Repeated error detection |
