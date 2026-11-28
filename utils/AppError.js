/**
 * An error that carries an HTTP status code.
 * Throw it anywhere; the error-handling middleware turns it into a JSON response.
 */
class AppError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (e.g. 400, 404)
   * @param {string} message - human readable message
   * @param {Array<{field: string, message: string}>} [details] - optional per-field problems
   */
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = AppError;
