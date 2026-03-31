// answerEvaluator.ts — AI answer evaluation module
//
// evaluateAnswer(params: EvalParams): Promise<EvaluationResult>
//   → Fills evaluation.txt prompt template, calls OpenAI,
//     parses structured response.
//
// EvalParams: { question: string, correctAnswer: string, studentAnswer: string }
//
// EvaluationResult: {
//   score: number (0–100),
//   correct: boolean,
//   feedback: string,
//   mistakes: string[],
//   hint: string,
//   better_approach: string,
//   encouragement: string
// }
//
// detectMistakePattern(userId: string, concept: string): Promise<string[]>
//   → Fetches last 10 attempts for this user + concept.
//   → Sends to AI with mistakeAnalysis.txt prompt.
//   → Returns array of identified mistake patterns.
//
// Prompt templates: backend/src/ai/prompts/evaluation.txt
