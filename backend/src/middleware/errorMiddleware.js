// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  console.error('[ERROR]', err.message);
  if (process.env.NODE_ENV !== 'production') console.error(err.stack);

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    status: err.status || 500,
  });
}

module.exports = errorMiddleware;
