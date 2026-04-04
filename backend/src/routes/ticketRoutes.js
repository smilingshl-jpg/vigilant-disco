const express = require('express');
const router = express.Router();
const { submit, list } = require('../controllers/ticketController');
const auth = require('../middleware/authMiddleware');

// Optional auth — attach user info if logged in, allow anonymous too
function optionalAuth(req, res, next) {
  const header = req.headers['authorization'];
  if (!header) return next();
  const jwt = require('jsonwebtoken');
  try {
    req.user = jwt.verify(header.replace('Bearer ', ''), process.env.JWT_SECRET);
  } catch {}
  next();
}

router.post('/', optionalAuth, submit);
router.get('/',  auth, list);   // admin-style list — requires login

module.exports = router;
