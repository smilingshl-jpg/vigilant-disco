// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  const status = err.status || 500;
  console.error('[ERROR]', err.message);
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);

  // Don't leak internal error details (Supabase/Gemini messages) on 5xx in prod.
  // Set err.status < 500 on thrown errors when the message is user-facing.
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(status).json({ error: message, status });
}

module.exports = errorMiddleware;
