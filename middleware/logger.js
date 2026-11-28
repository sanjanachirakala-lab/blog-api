/**
 * Logs one line per request: method, URL, status code and how long it took.
 * Example: GET /posts?page=2 200 3ms
 * Set LOG=off to silence it (the tests do this).
 */
const logger = (req, res, next) => {
  if (process.env.LOG === 'off') return next();

  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
};

module.exports = logger;
