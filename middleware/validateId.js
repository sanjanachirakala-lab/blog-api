const AppError = require('../utils/AppError');

/**
 * Checks that :id in the URL is a positive whole number (e.g. 3, not "abc", "0" or "1.5").
 * On success the number is stored in req.postId for the controller.
 */
const validateId = (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || String(id) !== req.params.id) {
    return next(new AppError(400, 'Invalid post id. The id must be a positive whole number.'));
  }

  req.postId = id;
  next();
};

module.exports = validateId;
