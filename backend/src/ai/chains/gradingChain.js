// gradingChain.js — Answer grading chain
// Step 1: Question.findById(questionId) → fetch correct answer
// Step 2: aiService.callAI(answerEvaluation.txt, { question, correct_answer, student_answer }) → grade
// Step 3: Attempt.create({ userId, questionId, studentAnswer, score, feedback }) → save attempt
// Step 4: Performance.upsert(userId, concept, tacType, score) → update aggregates
// Export: runGradingChain(userId, questionId, studentAnswer) => { score, feedback, hint }
