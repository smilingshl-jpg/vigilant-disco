// adaptive.test.ts — Adaptive engine unit tests
//
// Tests:
//   difficultyEngine.getNextDifficulty()
//     - accuracy > 80 → difficulty increases
//     - accuracy < 50 → difficulty decreases
//     - clamp at 1 and 5
//
//   tacEngine.getNextTacType()
//     - returns TAC type with lowest avg score
//     - handles ties correctly
//
//   Adaptive difficulty formula:
//     Next = Current + (accuracy - 0.7) × 2
//
// Run with: jest tests/backend/adaptive.test.ts
