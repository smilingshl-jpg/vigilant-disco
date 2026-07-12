const supabase = require('../config/supabase');
const aiService = require('./aiService');

// ── GRADE AN ANSWER ───────────────────────────────────────────────────────────
// 1. Fetch question from DB
// 2. Send question + correct answer + student answer to GPT-4o
// 3. Save attempt record
// 4. Return grading result
async function grade(questionId, studentAnswer, userId, confidence = null) {
  const { data: question, error } = await supabase
    .from('questions')
    .select('*')
    .eq('id', questionId)
    .single();

  if (error || !question) {
    throw Object.assign(new Error('Question not found'), { status: 404 });
  }

  const result = await aiService.gradeAnswer(
    question.question_text,
    question.answer,
    studentAnswer,
    question.question_type || 'short_answer',
    question.correct_option || null
  );

  // Save attempt to DB
  const { error: attemptErr } = await supabase.from('attempts').insert({
    user_id: userId,
    question_id: questionId,
    student_answer: studentAnswer,
    correct: result.correct,
    score: result.score,
    feedback: result.feedback,
    ...(confidence ? { confidence } : {}),
  });

  if (attemptErr) console.error('Failed to save attempt:', attemptErr.message);

  return {
    score: result.score,
    correct: result.correct,
    verdict: result.verdict,
    gap: result.gap,
    source_note: result.source_note,
    hint: result.hint,
    correct_answer: question.answer,
    explanation: question.explanation,
    tac_type: question.tac_type,
  };
}

module.exports = { grade };
