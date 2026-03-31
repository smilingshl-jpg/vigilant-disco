// evaluationService.ts — Answer evaluation orchestration (TypeScript)
//
// grade(params: GradeParams): Promise<EvaluationResult>
//   → Calls answerEvaluator.evaluateAnswer()
//   → Saves attempt to DB via Prisma
//   → Updates skill_profile via adaptiveService
//   → Returns full evaluation result to controller
//
// GradeParams: { userId: string, questionId: string, studentAnswer: string, timeTaken: number }
//
// getSummary(userId: string, concept: string): Promise<ConceptSummary>
//   → Returns avg score, attempt count, and top 3 mistake patterns for a concept.
//
// detectRepeatedMistakes(userId: string, concept: string): Promise<boolean>
//   → Returns true if same mistake pattern in last 3 attempts → triggers review mode.
