// ai.test.ts — AI layer unit tests
//
// Tests:
//   questionGenerator.generateQuestion() — mock OpenAI, verify output shape
//   answerEvaluator.evaluateAnswer()     — mock OpenAI, verify score/feedback shape
//   ragPipeline.retrieveContext()        — mock vector DB, verify chunk retrieval
//   embeddings.cosineSimilarity()        — pure function, no mock needed
//
// Run with: jest tests/backend/ai.test.ts
