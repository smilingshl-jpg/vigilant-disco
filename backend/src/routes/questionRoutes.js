const express = require('express');
const router = express.Router();
const { generate, submit, diagnostic } = require('../controllers/questionController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.post('/generate', generate);
router.post('/submit', submit);
router.post('/diagnostic', diagnostic);

module.exports = router;
