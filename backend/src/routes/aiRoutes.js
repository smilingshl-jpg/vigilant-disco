const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { explain, chat, getChatHistory, clearChatHistory, studyPlan, getModels, setModel, setRoleModel, workedExample, explainStructured, getLessons, saveLesson } = require('../controllers/aiController');
const auth = require('../middleware/authMiddleware');

function makeLimiter(max, msg) {
  return rateLimit({
    windowMs: 60 * 1000,
    max,
    keyGenerator: (req) => req.user?.id || 'anonymous',
    message: { error: msg },
    standardHeaders: true,
    legacyHeaders: false,
  });
}

// Per-endpoint limits sized to call cost (R1)
const explainLimiter      = makeLimiter(15, 'Too many explain requests — wait a moment.');
const workedExLimiter     = makeLimiter(8,  'Too many worked-example requests — wait a moment.');
const studyPlanLimiter    = makeLimiter(5,  'Too many study-plan requests — wait a moment.');
const chatLimiter         = makeLimiter(20, 'Slow down a little — try again in a few seconds.');

router.use(auth);
router.post('/explain', explainLimiter, explain);
router.post('/explain-structured', explainLimiter, explainStructured);
router.post('/worked-example', workedExLimiter, workedExample);
router.get('/lessons', getLessons);
router.post('/lessons/save', saveLesson);
router.post('/chat', chatLimiter, chat);
router.get('/chat/history', getChatHistory);
router.delete('/chat/history', clearChatHistory);
router.post('/study-plan', studyPlanLimiter, studyPlan);
router.get('/models', getModels);
router.post('/set-model', setModel);
router.post('/set-role-model', setRoleModel);

module.exports = router;
