// AdaptiveEngine.js — Client-side adaptive difficulty logic
// Analyses recent attempt history to compute next question difficulty (1-5).
// Algorithm: if last 3 scores > 80, increase difficulty; if < 50, decrease.
// Export: getNextDifficulty(attempts: Attempt[]) => number
