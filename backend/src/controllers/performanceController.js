const adaptiveService = require('../services/adaptiveService');
const supabase = require('../config/supabase');

async function getStats(req, res, next) {
  try {
    const summary = await adaptiveService.getPerformanceSummary(req.user.id);
    res.json(summary);
  } catch (err) { next(err); }
}

async function getConcepts(req, res, next) {
  try {
    const { data: concepts, error } = await supabase
      .from('concepts')
      .select('id, name, difficulty, document_id, created_at')
      .eq('user_id', req.user.id)
      .order('name');
    if (error) throw error;
    res.json({ concepts });
  } catch (err) { next(err); }
}

async function updateAttempt(req, res, next) {
  try {
    const { question_id, score, time_taken } = req.body;
    if (question_id === undefined || score === undefined)
      return res.status(400).json({ error: 'question_id and score are required' });

    const { data: question } = await supabase
      .from('questions').select('concept_name, tac_type').eq('id', question_id).single();

    if (!question) return res.status(404).json({ error: 'Question not found' });

    const result = await adaptiveService.updateSkillProfile(
      req.user.id,
      question.concept_name,
      question.tac_type,
      score,
      time_taken || 0
    );

    res.json({ success: true, ...result });
  } catch (err) { next(err); }
}

module.exports = { getStats, getConcepts, updateAttempt };
