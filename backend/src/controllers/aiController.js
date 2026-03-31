const aiService = require('../services/aiService');

async function explain(req, res, next) {
  try {
    const { concept, context } = req.body;
    if (!concept) return res.status(400).json({ error: 'concept is required' });
    const explanation = await aiService.explainConcept(concept, context || '');
    res.json({ explanation });
  } catch (err) { next(err); }
}

async function chat(req, res, next) {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0)
      return res.status(400).json({ error: 'messages array is required' });
    const reply = await aiService.chat(messages);
    res.json({ reply });
  } catch (err) { next(err); }
}

module.exports = { explain, chat };
