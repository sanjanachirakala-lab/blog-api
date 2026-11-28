/**
 * Wraps an async route handler so that any rejected promise is passed to next(),
 * and therefore reaches the error-handling middleware.
 */
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

module.exports = asyncHandler;
