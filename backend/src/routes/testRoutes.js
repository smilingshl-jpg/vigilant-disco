const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { generateTest, saveResult, listResults } = require('../controllers/testController');
const auth = require('../middleware/authMiddleware');

// Batch generation makes up to 12 Gemini calls — strict limit
const testGenLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => req.user?.id || 'anonymous',
  message: { error: 'Too many test generations — wait a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(auth);
router.post('/generate', testGenLimiter, generateTest);
router.post('/', saveResult);
router.get('/', listResults);

module.exports = router;
