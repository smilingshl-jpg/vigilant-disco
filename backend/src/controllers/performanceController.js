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
    const [{ data: concepts, error }, { data: profile }] = await Promise.all([
      supabase
        .from('concepts')
        .select('id, name, difficulty, document_id, created_at')
        .eq('user_id', req.user.id)
        .order('name'),
      supabase
        .from('skill_profile')
        .select('concept, accuracy, difficulty_level, attempt_count')
        .eq('user_id', req.user.id),
    ]);
    if (error) throw error;

    // Aggregate skill_profile rows by concept name (one row per tac_type)
    const profileMap = {};
    for (const p of (profile || [])) {
      if (!profileMap[p.concept]) {
        profileMap[p.concept] = { total_accuracy: 0, count: 0, difficulty_level: 2, attempt_count: 0 };
      }
      profileMap[p.concept].total_accuracy += p.accuracy;
      profileMap[p.concept].count += 1;
      profileMap[p.concept].attempt_count += p.attempt_count;
      profileMap[p.concept].difficulty_level = Math.max(profileMap[p.concept].difficulty_level, p.difficulty_level);
    }

    const enriched = (concepts || []).map((c) => {
      const perf = profileMap[c.name];
      return {
        ...c,
        concept_id: c.id,
        avg_score: perf ? Math.round(perf.total_accuracy / perf.count) : null,
        difficulty_level: perf?.difficulty_level ?? c.difficulty ?? 2,
        attempt_count: perf?.attempt_count ?? 0,
      };
    });

    res.json({ concepts: enriched });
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
