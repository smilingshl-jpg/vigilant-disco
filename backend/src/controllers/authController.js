const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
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

const PROFILE_FIELDS = 'id, name, email, created_at, learning_goal, timezone, daily_target, onboarded';

async function getProfile(req, res, next) {
  try {
    // Extended fields arrive with 006 — fall back to the legacy select before then
    let { data: user, error } = await supabase
      .from('users').select(PROFILE_FIELDS).eq('id', req.user.id).single();
    if (error) {
      ({ data: user, error } = await supabase
        .from('users').select('id, name, email, created_at').eq('id', req.user.id).single());
    }
    if (error || !user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
}

// Issue #12 — whitelist-validated profile updates
async function updateProfile(req, res, next) {
  try {
    const { name, learning_goal, timezone, daily_target, onboarded } = req.body;
    const patch = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 100)
        return res.status(400).json({ error: 'name must be 1-100 characters' });
      patch.name = name.trim();
    }
    if (learning_goal !== undefined) {
      if (typeof learning_goal !== 'string' || learning_goal.length > 500)
        return res.status(400).json({ error: 'learning_goal must be at most 500 characters' });
      patch.learning_goal = learning_goal.trim() || null;
    }
    if (timezone !== undefined) {
      if (typeof timezone !== 'string' || timezone.length > 64)
        return res.status(400).json({ error: 'timezone must be at most 64 characters' });
      patch.timezone = timezone || null;
    }
    if (daily_target !== undefined) {
      if (!Number.isInteger(daily_target) || daily_target < 1 || daily_target > 100)
        return res.status(400).json({ error: 'daily_target must be an integer between 1 and 100' });
      patch.daily_target = daily_target;
    }
    if (onboarded !== undefined) {
      if (typeof onboarded !== 'boolean')
        return res.status(400).json({ error: 'onboarded must be a boolean' });
      patch.onboarded = onboarded;
    }

    if (Object.keys(patch).length === 0)
      return res.status(400).json({ error: 'No valid fields to update' });

    let { data: user, error } = await supabase
      .from('users').update(patch).eq('id', req.user.id).select(PROFILE_FIELDS).single();

    // Extended columns arrive with 006 — before then, only name can be saved
    // (the extended select alone fails pre-migration, so retry even for name-only)
    if (error && patch.name) {
      ({ data: user, error } = await supabase
        .from('users').update({ name: patch.name }).eq('id', req.user.id)
        .select('id, name, email, created_at').single());
    }
    if (error) return res.status(400).json({ error: 'Profile update failed — extended fields need the 006 migration' });
    res.json(user);
  } catch (err) { next(err); }
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Sends via Resend's REST API if RESEND_API_KEY is set; otherwise logs the
// link to the console so the flow is fully testable without an account.
async function sendResetEmail(email, link) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[AUTH] Password reset link for ${email}: ${link}`);
    return;
  }
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESET_EMAIL_FROM || 'onboarding@resend.dev',
      to: email,
      subject: "Reset your Don's Den password",
      html: `<p>Click the link below to reset your password. It expires in 1 hour.</p><p><a href="${link}">Reset password</a></p><p>If you didn't request this, ignore this email.</p>`,
    }),
  });
  if (!resp.ok) throw new Error(`Resend API error ${resp.status}: ${await resp.text()}`);
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required' });

    // Always the same response — never reveal whether the email exists
    const genericOk = () => res.json({ message: 'If that email exists, a reset link has been sent.' });

    const { data: user } = await supabase
      .from('users').select('id, email').eq('email', email).maybeSingle();
    if (!user) return genericOk();

    const token = crypto.randomBytes(32).toString('hex');
    const { error } = await supabase.from('password_resets').insert({
      user_id: user.id,
      token_hash: sha256(token),
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });
    if (error) throw error;

    const base = process.env.FRONTEND_URL || 'http://localhost:3000';
    await sendResetEmail(user.email, `${base}/reset-password?token=${token}`);
    return genericOk();
  } catch (err) { next(err); }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'token and password are required' });
    if (typeof password !== 'string' || password.length < 8)
      return res.status(400).json({ error: 'password must be at least 8 characters' });

    const { data: reset } = await supabase
      .from('password_resets')
      .select('id, user_id, expires_at, used')
      .eq('token_hash', sha256(token))
      .maybeSingle();
    if (!reset || reset.used || new Date(reset.expires_at) < new Date())
      return res.status(400).json({ error: 'Invalid or expired reset link' });

    const password_hash = await bcrypt.hash(password, 12);
    const { error: updateErr } = await supabase.from('users').update({ password_hash }).eq('id', reset.user_id);
    if (updateErr) throw updateErr;
    await supabase.from('password_resets').update({ used: true }).eq('id', reset.id);

    res.json({ message: 'Password updated. You can now log in.' });
  } catch (err) { next(err); }
}

module.exports = { register, login, getProfile, updateProfile, forgotPassword, resetPassword };
