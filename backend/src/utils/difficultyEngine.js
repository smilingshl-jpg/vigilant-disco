// difficultyEngine.js — Computes next difficulty from attempt history
// getNextDifficulty(attempts: Attempt[], currentDifficulty: number) => 1|2|3|4|5
// Rule: if last 3 avg score > 80 → increase; if < 50 → decrease; else → keep
