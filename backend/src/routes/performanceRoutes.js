const express = require('express');
const router = express.Router();
const { getStats, getConcepts, updateAttempt, getHistory, getHeatmap, getLearningPath } = require('../controllers/performanceController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.get('/', getStats);
router.get('/concepts', getConcepts);
router.get('/history', getHistory);
router.get('/heatmap', getHeatmap);
router.get('/learning-path', getLearningPath);
router.post('/update', updateAttempt);

module.exports = router;
