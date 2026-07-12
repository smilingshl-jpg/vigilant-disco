const supabase = require('../config/supabase');
const questionService = require('../services/questionService');

const TYPES = ['mcq', 'short_answer', 'written', 'multi_step'];
const MAX_QUESTIONS = 12; // one Gemini call each — keep tests bounded

// V2 #2 — batch-generate a custom test from a config.
// Reuses questionService.generate (extracted-first, AI fallback), so extracted
// note questions appear in tests automatically and everything lands in the
// questions table for normal grading via /questions/submit.
async function generateTest(req, res, next) {
  try {
    const { concepts, counts, tac, difficulty, time_limit } = req.body;

    if (!Array.isArray(concepts) || concepts.length === 0)
      return res.status(400).json({ error: 'concepts array is required' });
    if (!counts || typeof counts !== 'object')
      return res.status(400).json({ error: 'counts object is required' });

    const plan = [];
    for (const type of TYPES) {
      const n = parseInt(counts[type]) || 0;
      for (let i = 0; i < n; i++) plan.push(type);
    }
    if (plan.length === 0) return res.status(400).json({ error: 'Request at least one question' });
    if (plan.length > MAX_QUESTIONS)
      return res.status(400).json({ error: `Maximum ${MAX_QUESTIONS} questions per test` });

    const diff = Math.max(1, Math.min(5, parseInt(difficulty) || 3));
    const TACS = ['K', 'A', 'T', 'C'];
    const questions = [];
    const errors = [];

    for (let i = 0; i < plan.length; i++) {
      const concept = concepts[i % concepts.length];
      const qTac = TACS.includes(tac) ? tac : TACS[i % TACS.length]; // mixed rotates
      try {
        if (i > 0) await new Promise((r) => setTimeout(r, 250)); // spread across key rotation
        const q = await questionService.generate(concept, diff, qTac, req.user.id, plan[i]);
        questions.push(q);
      } catch (err) {
        errors.push(`${concept}/${plan[i]}: ${err.message}`);
      }
    }

    if (questions.length === 0)
      return res.status(502).json({ error: 'Test generation failed', details: errors.slice(0, 3) });

    res.json({
      questions,
      config: { concepts, counts, tac: TACS.includes(tac) ? tac : 'mixed', difficulty: diff, time_limit: time_limit || null },
      generated: questions.length,
      requested: plan.length,
    });
  } catch (err) { next(err); }
}

// Persist a finished test's summary (needs 007 migration; honest fallback before)
async function saveResult(req, res, next) {
  try {
    const { config, total, correct, score, by_type, by_tac, time_taken } = req.body;
    if (!config || !Number.isInteger(total) || !Number.isInteger(correct) || !Number.isInteger(score))
      return res.status(400).json({ error: 'config, total, correct and score are required' });
    if (score < 0 || score > 100 || total < 1 || correct < 0 || correct > total)
      return res.status(400).json({ error: 'Invalid result values' });

    const { data, error } = await supabase
      .from('test_attempts')
      .insert({
        user_id: req.user.id,
        config,
        total,
        correct,
        score,
        by_type: by_type || null,
        by_tac: by_tac || null,
        time_taken: Number.isInteger(time_taken) ? time_taken : null,
      })
      .select('id')
      .single();
    if (error) {
      console.error('test result save failed:', error.message);
      return res.json({ saved: false }); // table arrives with 007
    }
    res.json({ saved: true, id: data.id });
  } catch (err) { next(err); }
}

async function listResults(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('test_attempts')
      .select('id, config, total, correct, score, by_type, by_tac, time_taken, created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) return res.json({ tests: [] }); // table arrives with 007
    res.json({ tests: data || [] });
  } catch (err) { next(err); }
}

module.exports = { generateTest, saveResult, listResults };
