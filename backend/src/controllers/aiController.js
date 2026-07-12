const aiService = require('../services/aiService');
const ragService = require('../services/ragService');
const supabase = require('../config/supabase');

// V2 #4 — live skill summary injected into the tutor's system prompt
async function buildStudentContext(userId) {
  try {
    const { data } = await supabase
      .from('skill_profile')
      .select('concept, tac_type, accuracy, attempt_count')
      .eq('user_id', userId)
      .order('accuracy', { ascending: true })
      .limit(3);
    if (!data?.length) return '';
    return data
      .map((p) => `- ${p.concept} (${p.tac_type}): ${Math.round(p.accuracy)}% over ${p.attempt_count} attempts`)
      .join('\n');
  } catch { return ''; }
}

async function explain(req, res, next) {
  try {
    const { concept, context } = req.body;
    if (!concept) return res.status(400).json({ error: 'concept is required' });
    // RAG grounding (V3 #2) — lock to the student's notes when they cover the concept
    const chunks = await ragService.search(req.user.id, concept, 3);
    const explanation = await aiService.explainConcept(
      concept,
      context || '',
      chunks.length ? chunks.map((c) => c.content) : null
    );
    res.json({ explanation, grounded: chunks.length > 0 });
  } catch (err) { next(err); }
}

async function chat(req, res, next) {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0)
      return res.status(400).json({ error: 'messages array is required' });
    const studentContext = await buildStudentContext(req.user.id);
    const reply = await aiService.chat(messages, studentContext);

    // Persist the exchange (V3 #6) — non-fatal until 008 migration runs
    const lastUser = messages[messages.length - 1];
    supabase.from('chat_messages').insert([
      { user_id: req.user.id, role: 'user', content: lastUser.content },
      { user_id: req.user.id, role: 'assistant', content: reply },
    ]).then(({ error }) => { if (error) console.warn('chat history save failed:', error.message); });

    res.json({ reply });
  } catch (err) { next(err); }
}

// V3 #6 — chat history endpoints (empty/no-op until 008 migration runs)
async function getChatHistory(req, res, next) {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const { data, error } = await supabase
      .from('chat_messages')
      .select('role, content, created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return res.json({ messages: [] });
    res.json({ messages: (data || []).reverse() });
  } catch (err) { next(err); }
}

async function clearChatHistory(req, res, next) {
  try {
    const { error } = await supabase.from('chat_messages').delete().eq('user_id', req.user.id);
    res.json({ success: !error });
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

async function workedExample(req, res, next) {
  try {
    const { concept, difficulty, tacType } = req.body;
    if (!concept) return res.status(400).json({ error: 'concept is required' });
    const example = await aiService.workedExample(concept, difficulty || 2, tacType || 'K');
    res.json({ example });
  } catch (err) { next(err); }
}

async function explainStructured(req, res, next) {
  try {
    const { concept, context } = req.body;
    if (!concept) return res.status(400).json({ error: 'concept is required' });
    const explanation = await aiService.explainStructured(concept, context || '');
    res.json({ explanation });
  } catch (err) { next(err); }
}

function getModels(req, res) {
  res.json({ models: aiService.getAvailableModels(), active: aiService.getModel(), roles: aiService.getRoleModels() });
}

// V2 #3 — route a single task role to a specific model (in-memory)
function setRoleModel(req, res) {
  const { role, model } = req.body;
  if (!role || !model) return res.status(400).json({ error: 'role and model are required' });
  const ok = aiService.setRoleModel(role, model);
  if (!ok) return res.status(400).json({ error: 'Unknown role or model id' });
  res.json({ roles: aiService.getRoleModels() });
}

function setModel(req, res) {
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: 'model is required' });
  const ok = aiService.setModel(model);
  if (!ok) return res.status(400).json({ error: 'Unknown model id' });
  res.json({ active: model });
}

async function getLessons(req, res, next) {
  try {
    const userId = req.user.id;
    const lessons = await aiService.getLessons(userId);
    res.json({ lessons });
  } catch (err) { next(err); }
}

async function saveLesson(req, res, next) {
  try {
    const { concept, difficulty, tacType, content } = req.body;
    if (!concept || !content) return res.status(400).json({ error: 'concept and content are required' });
    const d = Number(difficulty);
    if (!Number.isInteger(d) || d < 1 || d > 5) return res.status(400).json({ error: 'difficulty must be an integer 1-5' });
    if (!['K', 'A', 'T', 'C'].includes(tacType)) return res.status(400).json({ error: "tacType must be one of 'K','A','T','C'" });
    const saved = await aiService.saveLesson(req.user.id, concept, d, tacType, content);
    res.status(201).json({ id: saved.id });
  } catch (err) { next(err); }
}

module.exports = { explain, chat, getChatHistory, clearChatHistory, studyPlan, getModels, setModel, setRoleModel, workedExample, explainStructured, getLessons, saveLesson };
