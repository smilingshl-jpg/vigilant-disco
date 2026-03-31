# Adaptive Algorithm

## Difficulty Selection
- Track last N attempts per concept
- If avg(last 3 scores) > 80 → increase difficulty by 1
- If avg(last 3 scores) < 50 → decrease difficulty by 1
- Otherwise → maintain current difficulty
- Clamp result between 1 and 5

## TAC Type Selection
- Calculate avg score per TAC type (T, A, C)
- Select the TAC type with the lowest average score
- This forces the student to practice their weakest question type

## Concept Selection
- Sort concepts by avg_score ascending
- Prioritise the weakest concept in each session
