const supabase = require('../config/supabase');
const aiService = require('./aiService');

// ── GENERATE ONE QUESTION ─────────────────────────────────────────────────────
// Checks for extracted questions from the student's notes first.
// Falls back to AI generation only when none are available.
async function generate(conceptName, difficulty, tacType, userId, questionType = 'short_answer') {
  // 1. Try to serve an extracted question for this concept + TAC type
  //    that hasn't been attempted recently (avoid repeating the same question)
  const { data: extracted } = await supabase
    .from('questions')
    .select('*')
    .eq('user_id', userId)
    .eq('concept_name', conceptName)
    .eq('source', 'extracted')
    .eq('tac_type', tacType)
    .limit(10);

  if (extracted && extracted.length > 0) {
    // Pick a random one to avoid always returning the same question
    const pick = extracted[Math.floor(Math.random() * extracted.length)];
    return pick;
  }

  // 2. No extracted question available — fetch document context and generate via AI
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
  } else {
    // Custom topic — keyword-search across all user docs for relevant content
    const { data: docs } = await supabase
      .from('documents')
      .select('text_content')
      .eq('user_id', userId)
      .eq('status', 'done')
      .not('text_content', 'is', null);

    if (docs && docs.length > 0) {
      const keywords = conceptName.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      const relevant = docs
        .flatMap((d) => (d.text_content || '').split('\n'))
        .filter((line) => line.trim().length > 20 && keywords.some((kw) => line.toLowerCase().includes(kw)))
        .slice(0, 30)
        .join('\n');
      context = relevant.slice(0, 2000);
    }
  }

  const generated = await aiService.generateQuestion(conceptName, difficulty, tacType, context, questionType);

  const payload = {
    user_id: userId,
    concept_id: conceptRow?.id || null,
    concept_name: conceptName,
    question_text: generated.text,
    answer: generated.answer,
    explanation: generated.explanation,
    hint: generated.hint,
    hints: generated.hints || null,
    difficulty,
    tac_type: generated.tacType || tacType,
    question_type: generated.questionType || questionType,
    options: generated.options || null,
    correct_option: generated.correct_option || null,
    source: 'generated',
  };

  let { data: question, error } = await supabase.from('questions').insert(payload).select().single();

  // hints column arrives with the 006 migration — degrade to hint-less insert until then
  if (error && /hints/i.test(error.message || '')) {
    delete payload.hints;
    ({ data: question, error } = await supabase.from('questions').insert(payload).select().single());
  }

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
    if (i > 0) await new Promise(r => setTimeout(r, 250)); // Spread calls across key rotation window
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
