// quiz.test.tsx — Quiz component tests
//
// Tests:
//   QuestionCard — renders question text, shows KaTeX, displays TAC badge
//   AnswerInput  — submit disabled on empty, enabled on input, calls onSubmit
//   FeedbackPanel — shows score badge, feedback, correct answer after submission
//   DiagnosticQuiz — cycles through 4 questions, calls onComplete with results
//
// Run with: jest tests/frontend/quiz.test.tsx
// Uses: React Testing Library + jest-dom
