const supabase = require('../config/supabase');
const aiService = require('./aiService');

// ── GRADE AN ANSWER ───────────────────────────────────────────────────────────
// 1. Fetch question from DB
// 2. Send question + correct answer + student answer to GPT-4o
// 3. Save attempt record
// 4. Return grading result
// Hint ladder (V2 #7): each revealed hint lowers the score ceiling
const HINT_MULTIPLIER = [1, 0.8, 0.7, 0.6];

async function grade(questionId, studentAnswer, userId, confidence = null, hintsUsed = 0) {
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

  const adjustedScore = Math.round(result.score * HINT_MULTIPLIER[hintsUsed]);

  // Save attempt to DB
  const { error: attemptErr } = await supabase.from('attempts').insert({
    user_id: userId,
    question_id: questionId,
    student_answer: studentAnswer,
    correct: result.correct,
    score: adjustedScore,
    feedback: result.feedback,
    ...(confidence ? { confidence } : {}),
    ...(hintsUsed ? { hints_used: hintsUsed } : {}),
  });

  if (attemptErr) console.error('Failed to save attempt:', attemptErr.message);

  return {
    score: adjustedScore,
    raw_score: result.score,
    hints_used: hintsUsed,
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
