const express = require('express');
const router = express.Router();
const { uploadDoc, list, status, remove, updateSubject } = require('../controllers/documentController');
const auth = require('../middleware/authMiddleware');

router.use(auth);
router.post('/upload', uploadDoc);
router.get('/list', list);
router.get('/:id/status', status);
router.delete('/:id', remove);
router.patch('/:id/subject', updateSubject);

module.exports = router;
