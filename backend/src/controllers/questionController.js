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
    const { question_id, answer, time_taken, concept, confidence } = req.body;
    if (!question_id || !answer) return res.status(400).json({ error: 'question_id and answer are required' });

    const conf = ['low', 'medium', 'high'].includes(confidence) ? confidence : null;
    const result = await gradingService.grade(question_id, answer, req.user.id, conf);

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

module.exports = { generate, submit, diagnostic };
