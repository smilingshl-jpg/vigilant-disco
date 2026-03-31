// questionGenerator.ts — AI question generation module
//
// generateQuestion(params: GenerateParams): Promise<Question>
//   → Retrieves RAG context, fills question.txt prompt template,
//     calls OpenAI, parses and validates the response.
//
// GenerateParams: { concept, difficulty, tac_type, documentId, userId }
//
// generateDiagnostic(concepts: string[]): Promise<Question[]>
//   → Generates 4 diagnostic questions at varied difficulty and TAC types.
//
// classifyTacType(questionText: string): Promise<TacType>
//   → Sends question to AI to auto-classify as K / A / T / C.
//   → Uses: "Classify this question: {text}. Return one of: K, A, T, C."
//
// Prompt templates: backend/src/ai/prompts/question.txt
