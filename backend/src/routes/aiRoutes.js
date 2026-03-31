const express = require('express');
const router = express.Router();
const { explain, chat } = require('../controllers/aiController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.post('/explain', explain);
router.post('/chat', chat);

module.exports = router;
