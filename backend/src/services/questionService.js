const supabase = require('../config/supabase');
const aiService = require('./aiService');

// ── GENERATE ONE QUESTION ─────────────────────────────────────────────────────
// Looks up document context for the concept, calls AI, saves to DB
async function generate(conceptName, difficulty, tacType, userId, questionType = 'short_answer') {
  // Fetch any document context for this concept to ground the question
  const { data: conceptRow } = await supabase
    .from('concepts')
    .select('id, document_id')
    .eq('name', conceptName)
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  let context = '';
  if (conceptRow?.document_id) {
    const { data: doc } = await supabase
      .from('documents')
      .select('text_content')
      .eq('id', conceptRow.document_id)
      .single();
    context = doc?.text_content || '';
  }

  const generated = await aiService.generateQuestion(conceptName, difficulty, tacType, context, questionType);

  const { data: question, error } = await supabase
    .from('questions')
    .insert({
      user_id: userId,
      concept_id: conceptRow?.id || null,
      concept_name: conceptName,
      question_text: generated.text,
      answer: generated.answer,
      explanation: generated.explanation,
      hint: generated.hint,
      difficulty,
      tac_type: generated.tacType || tacType,
      question_type: generated.questionType || questionType,
      options: generated.options || null,
      correct_option: generated.correct_option || null,
    })
    .select()
    .single();

  if (error) throw error;
  return question;
}

// ── DIAGNOSTIC QUIZ ───────────────────────────────────────────────────────────
// Generates 4 questions at session start to calibrate difficulty
// Pattern: Easy-K, Medium-A, Medium-T, Hard-A
async function getDiagnostic(conceptNames, userId) {
  const diagnosticPlan = [
    { difficulty: 1, tacType: 'K' },
    { difficulty: 2, tacType: 'A' },
    { difficulty: 3, tacType: 'T' },
    { difficulty: 4, tacType: 'A' },
  ];

  const questions = [];
  for (let i = 0; i < Math.min(diagnosticPlan.length, conceptNames.length); i++) {
    const { difficulty, tacType } = diagnosticPlan[i];
    const concept = conceptNames[i % conceptNames.length];
    const q = await generate(concept, difficulty, tacType, userId, 'short_answer');
    questions.push(q);
  }

  return questions;
}

async function getById(questionId) {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('id', questionId)
    .single();

  if (error || !data) throw Object.assign(new Error('Question not found'), { status: 404 });
  return data;
}

module.exports = { generate, getDiagnostic, getById };
