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

async function studyPlan(req, res, next) {
  try {
    const { concepts } = req.body;
    if (!concepts || !Array.isArray(concepts))
      return res.status(400).json({ error: 'concepts array is required' });
    const plan = await aiService.generateStudyPlan(concepts, req.user.id);
    res.json({ plan });
  } catch (err) { next(err); }
}

function getModels(req, res) {
  res.json({ models: aiService.getAvailableModels(), active: aiService.getModel() });
}

function setModel(req, res) {
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: 'model is required' });
  const ok = aiService.setModel(model);
  if (!ok) return res.status(400).json({ error: 'Unknown model id' });
  res.json({ active: model });
}

module.exports = { explain, chat, studyPlan, getModels, setModel };
