const express = require('express');
const router = express.Router();
const { explain, chat, studyPlan, getModels, setModel } = require('../controllers/aiController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.post('/explain', explain);
router.post('/chat', chat);
router.post('/study-plan', studyPlan);
router.get('/models', getModels);
router.post('/set-model', setModel);

module.exports = router;
