const supabase = require('../config/supabase');

const VALID_TYPES = ['feedback', 'complaint', 'bug', 'feature'];

async function submit(req, res, next) {
  try {
    const { type = 'feedback', subject, message } = req.body;

    if (!subject?.trim() || !message?.trim())
      return res.status(400).json({ error: 'subject and message are required' });

    if (!VALID_TYPES.includes(type))
      return res.status(400).json({ error: `type must be one of: ${VALID_TYPES.join(', ')}` });

    // req.user is set by authMiddleware when logged in (optional on this route)
    const userId    = req.user?.id   || null;
    const userName  = req.user?.name  || req.body.name  || 'Anonymous';
    const userEmail = req.user?.email || req.body.email || null;

    const { data, error } = await supabase
      .from('tickets')
      .insert({ user_id: userId, user_name: userName, user_email: userEmail, type, subject: subject.trim(), message: message.trim() })
      .select('id, type, subject, status, created_at')
      .single();

    if (error) throw error;

    res.status(201).json({ ticket: data, message: 'Your ticket has been submitted. Thank you!' });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const { status, type } = req.query;
    let query = supabase
      .from('tickets')
      .select('id, user_name, user_email, type, subject, message, status, created_at')
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);
    if (type)   query = query.eq('type', type);

    const { data, error } = await query;
    if (error) throw error;
    res.json({ tickets: data });
  } catch (err) { next(err); }
}

module.exports = { submit, list };
