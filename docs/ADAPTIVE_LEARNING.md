# Adaptive Learning Model

The adaptive system makes this platform different from a static quiz app.
It continuously adjusts what question to ask next based on student performance.

---

## What It Tracks

| Metric | How |
|---|---|
| Accuracy | score field in attempts table |
| Speed | time_taken field in attempts table |
| Consistency | variance of last N scores per concept |
| Mistake patterns | repeated wrong concept + TAC combinations |

---

## Skill Score Formula

```
Skill Score = (accuracy × 0.6) + (speed_score × 0.2) + (consistency_score × 0.2)
```

Where:
- `accuracy` = avg score (0–100) for this concept
- `speed_score` = 100 − clamp((avg_time − target_time) / target_time × 100, 0, 100)
- `consistency_score` = 100 − standard_deviation(last 5 scores)

---

## Difficulty Adjustment Formula (v2)

```
Next Difficulty = Current Difficulty + (Accuracy − 0.7) × 2
```

Examples:
- 90% accuracy → +0.4 → rounds up → increase by 1
- 40% accuracy → −0.6 → rounds down → decrease by 1
- 70% accuracy → ±0 → no change

Result is clamped between 1 and 5.

| Condition | Action |
|---|---|
| Formula pushes up | Increase difficulty by 1 |
| Formula pushes down | Decrease difficulty by 1 |
| Formula stays flat | Maintain current difficulty |
| Same mistake 3× in a row | Reset to difficulty 1 + switch to K type |
| Difficulty hits max (5) | Introduce a harder concept |
| Difficulty hits min (1) | Stay at 1, generate K reinforcement questions |

---

## Concept Selection Priority

At the start of each question, the system selects which concept to ask about:

1. Find the concept with the **lowest skill score** from skill_profile
2. If tied, pick the concept **least recently practised**
3. If user manually selected a topic, use that instead

---

## TAC Type Selection Priority

1. Find the TAC type with the **lowest avg score** for the selected concept
2. If tied, rotate: K → A → T → C → K
3. If user manually selected a TAC type, use that instead

---

## Session Summary Logic

At the end of a session (10 questions or user stops):

1. Calculate session accuracy per concept
2. Update skill_profile with new avg_score (rolling average)
3. Update difficulty_level in skill_profile
4. Save all attempts
5. Return session summary: { questionsAnswered, avgScore, conceptsImproved, conceptsWeakened }

---

## Future: IRT / ELO Model

For v2, replace the simple skill score with:
- **IRT (Item Response Theory)** — models student ability vs question difficulty statistically
- **ELO rating** — treats each question-answer as a match, updates ratings for both student and question

Implementation reference: `backend/src/utils/skillEstimator.js`
