const express = require('express');
const router = express.Router();
const { getStats, getConcepts, updateAttempt } = require('../controllers/performanceController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.get('/', getStats);
router.get('/concepts', getConcepts);
router.post('/update', updateAttempt);

module.exports = router;
