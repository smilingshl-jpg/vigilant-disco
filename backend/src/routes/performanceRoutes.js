const express = require('express');
const router = express.Router();
const { getStats, getConcepts, updateAttempt, getHistory } = require('../controllers/performanceController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.get('/', getStats);
router.get('/concepts', getConcepts);
router.get('/history', getHistory);
router.post('/update', updateAttempt);

module.exports = router;
