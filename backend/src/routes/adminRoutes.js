const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const supabase = require('../config/supabase');

// Protect all admin routes with ADMIN_TOKEN env var.
// Compared via digest hashes so length and content leak nothing (S4).
function adminAuth(req, res, next) {
  const token =
    req.headers['x-admin-token'] ||
    (req.headers['authorization'] || '').replace('Bearer ', '');
  if (!token || !process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const a = crypto.createHash('sha256').update(token).digest();
  const b = crypto.createHash('sha256').update(process.env.ADMIN_TOKEN).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

router.use(adminAuth);

// GET /api/admin/users — list all users (pending first)
router.get('/users', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, approved, created_at')
      .order('approved', { ascending: true })   // pending first
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (err) { next(err); }
});

// POST /api/admin/users/:userId/approve — approve a user
router.post('/users/:userId/approve', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({ approved: true })
      .eq('id', req.params.userId)
      .select('id, name, email, approved')
      .single();
    if (error) throw error;
    res.json({ ok: true, user: data });
  } catch (err) { next(err); }
});

// DELETE /api/admin/users/:userId — reject and delete a user
router.delete('/users/:userId', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', req.params.userId);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
