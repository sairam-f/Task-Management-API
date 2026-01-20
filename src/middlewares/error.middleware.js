function notFound(req, res) {
  return res.status(404).json({ success: false, message: 'Route not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const errors = err.errors;

  const payload = { success: false, message };
  if (errors) payload.errors = errors;

  if (process.env.NODE_ENV !== 'production') {
    payload.stack = err.stack;
  }

  return res.status(status).json(payload);
}

module.exports = { notFound, errorHandler };
