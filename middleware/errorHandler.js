/**
 * Central error handler: every error in the app ends up here and is sent as JSON
 * in one consistent shape:
 *   { "success": false, "error": { "message": "...", "details": [...] } }
 * Express recognises it as an error handler because it has four parameters.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // The body could not be parsed (malformed JSON)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid JSON in request body. Check for missing quotes, commas or brackets.' },
    });
  }

  // The body was larger than the allowed limit
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: { message: 'Request body is too large.' },
    });
  }

  // Errors we threw on purpose (validation, not found, ...)
  if (err.name === 'AppError') {
    const error = { message: err.message };
    if (err.details) error.details = err.details;
    return res.status(err.statusCode).json({ success: false, error });
  }

  // Anything else is an unexpected bug: log it, but do not leak internals to the client
  console.error(err);
  return res.status(500).json({
    success: false,
    error: { message: 'Internal server error' },
  });
};

module.exports = errorHandler;
