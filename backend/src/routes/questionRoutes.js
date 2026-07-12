const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { generate, submit, diagnostic, setBookmark, getBookmarked, skip, getExtracted, removeExtracted } = require('../controllers/questionController');
const auth = require('../middleware/authMiddleware');

// Rate limiters for question endpoints — keyed by user ID (routes are auth-protected)
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute
  max: 15,
  keyGenerator: (req) => req.user?.id || 'anonymous',
  message: { error: 'Too many requests — wait a moment before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const diagnosticLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,  // 4 AI calls each — strict limit
  keyGenerator: (req) => req.user?.id || 'anonymous',
  message: { error: 'Too many diagnostic requests — wait a moment.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(auth);
router.post('/generate', aiLimiter, generate);
router.post('/submit', submit);  // Not rate-limited — fast local grading for MCQ, low cost
router.post('/diagnostic', diagnosticLimiter, diagnostic);
router.get('/bookmarked', getBookmarked);
router.get('/extracted', getExtracted);
router.delete('/extracted/:id', removeExtracted);
router.post('/:id/bookmark', setBookmark);
router.post('/:id/skip', skip);
router.delete('/:id/bookmark', setBookmark);

module.exports = router;
