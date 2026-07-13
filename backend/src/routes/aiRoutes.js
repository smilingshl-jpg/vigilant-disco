const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { explain, chat, getChatHistory, clearChatHistory, studyPlan, getModels, setModel, setRoleModel, workedExample, explainStructured, getLessons, saveLesson } = require('../controllers/aiController');
const auth = require('../middleware/authMiddleware');

// Rate limiters for AI endpoints — keyed by user ID (routes are auth-protected)
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 15,
  keyGenerator: (req) => req.user?.id || 'anonymous',
  message: { error: 'Too many requests — wait a moment before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(auth);
router.post('/explain', aiLimiter, explain);
router.post('/explain-structured', aiLimiter, explainStructured);
router.post('/worked-example', aiLimiter, workedExample);
router.get('/lessons', getLessons);
router.post('/lessons/save', saveLesson);
// Each message is a Gemini call — generous but bounded (S3)
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  keyGenerator: (req) => req.user?.id || 'anonymous',
  message: { error: 'Slow down a little — try again in a few seconds.' },
  standardHeaders: true,
  legacyHeaders: false,
});
router.post('/chat', chatLimiter, chat);
router.get('/chat/history', getChatHistory);
router.delete('/chat/history', clearChatHistory);
router.post('/study-plan', aiLimiter, studyPlan);
router.get('/models', getModels);
router.post('/set-model', setModel);
router.post('/set-role-model', setRoleModel);

module.exports = router;
