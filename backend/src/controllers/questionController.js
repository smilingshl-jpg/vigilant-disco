const questionService = require('../services/questionService');
const gradingService = require('../services/gradingService');
const adaptiveService = require('../services/adaptiveService');

async function generate(req, res, next) {
  try {
    const { concept, difficulty, tac_type, question_type } = req.body;
    if (!concept) return res.status(400).json({ error: 'concept is required' });

    let diff = difficulty;
    let tac = tac_type;

    // If not specified, let the adaptive engine decide
    if (!diff || !tac) {
      const params = await adaptiveService.getNextParams(req.user.id, concept);
      diff = diff || params.difficulty;
      tac = tac || params.tacType;
    }

    const question = await questionService.generate(concept, diff, tac, req.user.id, question_type);
    res.json({ question });
  } catch (err) { next(err); }
}

async function submit(req, res, next) {
  try {
    const { question_id, answer, time_taken, concept, confidence, hints_used } = req.body;
    if (!question_id || !answer) return res.status(400).json({ error: 'question_id and answer are required' });

    const conf = ['low', 'medium', 'high'].includes(confidence) ? confidence : null;
    const hints = Number.isInteger(hints_used) && hints_used >= 0 && hints_used <= 3 ? hints_used : 0;
    const result = await gradingService.grade(question_id, answer, req.user.id, conf, hints);

    // Update adaptive skill profile
    let adaptive = {};
    if (concept) {
      adaptive = await adaptiveService.updateSkillProfile(
        req.user.id,
        concept,
        result.tac_type || 'A',
        result.score,
        time_taken || 0
      );
    }

    res.json({ ...result, ...adaptive });
  } catch (err) { next(err); }
}

async function diagnostic(req, res, next) {
  try {
    const { concepts } = req.body;
    if (!concepts || !Array.isArray(concepts) || concepts.length === 0)
      return res.status(400).json({ error: 'concepts array is required' });

    const questions = await questionService.getDiagnostic(concepts, req.user.id);
    res.json({ questions });
  } catch (err) { next(err); }
}

// V2 #8 — bookmark toggle + list. Requires the 006_v2_features.sql migration.
const supabase = require('../config/supabase');

async function setBookmark(req, res, next) {
  try {
    const bookmarked = req.method === 'POST';
    const { data, error } = await supabase
      .from('questions')
      .update({ bookmarked })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select('id')
      .single();
    if (error || !data) return res.status(404).json({ error: 'Question not found' });
    res.json({ bookmarked });
  } catch (err) { next(err); }
}

// Issue #19 — persist skips as zero-score attempt rows flagged skipped
async function skip(req, res, next) {
  try {
    const { error } = await supabase.from('attempts').insert({
      user_id: req.user.id,
      question_id: req.params.id,
      student_answer: '',
      correct: false,
      score: 0,
      skipped: true,
    });
    if (error) {
      // skipped column arrives with 006 — don't record ambiguous rows before then
      console.error('skip save failed:', error.message);
      return res.json({ saved: false });
    }
    res.json({ saved: true });
  } catch (err) { next(err); }
}

async function getBookmarked(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('questions')
      .select('id, concept_name, question_text, answer, explanation, hint, difficulty, tac_type, question_type, options, correct_option, created_at')
      .eq('user_id', req.user.id)
      .eq('bookmarked', true)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    res.json({ questions: data || [] });
  } catch (err) { next(err); }
}

// V2 #5/#6 — review + practice questions extracted from the user's notes
async function getExtracted(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('questions')
      .select('id, concept_name, question_text, answer, explanation, hint, difficulty, tac_type, question_type, options, correct_option, created_at')
      .eq('user_id', req.user.id)
      .eq('source', 'extracted')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    res.json({ questions: data || [] });
  } catch (err) { next(err); }
}

// Discard an extracted question (review UI) — generated questions are kept for history
async function removeExtracted(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('questions')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .eq('source', 'extracted')
      .select('id');
    if (error) throw error;
    if (!data?.length) return res.status(404).json({ error: 'Extracted question not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
}

module.exports = { generate, submit, diagnostic, setBookmark, getBookmarked, skip, getExtracted, removeExtracted };
