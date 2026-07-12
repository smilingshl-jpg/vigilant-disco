const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');

function makeToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// Auto-approve if the registering email matches ADMIN_EMAIL env var
function isAdminEmail(email) {
  const adminEmail = process.env.ADMIN_EMAIL || '';
  return !!(adminEmail && email.toLowerCase() === adminEmail.toLowerCase());
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'name, email, and password are required' });
    if (typeof password !== 'string' || password.length < 8)
      return res.status(400).json({ error: 'password must be at least 8 characters' });
    if (!/^\S+@\S+\.\S+$/.test(email))
      return res.status(400).json({ error: 'email is not valid' });

    const { data: existing } = await supabase
      .from('users').select('id').eq('email', email).maybeSingle();
    if (existing) return res.status(400).json({ error: 'Email already registered' });

    const password_hash = await bcrypt.hash(password, 12);
    const approved = isAdminEmail(email); // admin email auto-approved

    const { data: user, error } = await supabase
      .from('users')
      .insert({ name, email, password_hash, approved })
      .select('id, name, email, approved, created_at')
      .single();

    if (error) throw error;

    if (approved) {
      // Admin user — log straight in
      return res.status(201).json({ token: makeToken(user), user });
    }

    // Everyone else waits for approval
    res.status(201).json({
      pending: true,
      message: 'Account created. Your access request has been sent — you will be able to log in once approved.',
    });
  } catch (err) { next(err); }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'email and password are required' });

    const { data: user } = await supabase
      .from('users').select('*').eq('email', email).maybeSingle();
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    if (!user.approved) {
      return res.status(403).json({ error: 'Your account is awaiting approval. Check back soon.' });
    }

    res.json({
      token: makeToken(user),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) { next(err); }
}

async function getProfile(req, res, next) {
  try {
    const { data: user, error } = await supabase
      .from('users').select('id, name, email, created_at').eq('id', req.user.id).single();
    if (error || !user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
}

module.exports = { register, login, getProfile };
