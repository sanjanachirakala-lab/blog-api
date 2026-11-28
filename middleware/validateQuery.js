const AppError = require('../utils/AppError');

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

/** Turns "2" into 2. Returns NaN for anything that is not a positive whole number string. */
const toPositiveInt = (value) => (/^\d+$/.test(value) ? Number(value) : NaN);

/**
 * Validates the query string of GET /posts:
 *   page, limit            pagination
 *   category, author       exact (case-insensitive) filters
 *   search                 text found in the title or content
 *   sort                   "newest" (default) or "oldest"
 * The cleaned values are stored in req.listQuery for the controller.
 */
const validateListQuery = (req, res, next) => {
  const { page, limit, category, author, search, sort } = req.query;
  const errors = [];

  // A repeated parameter such as ?page=1&page=2 arrives as an array, so only strings are accepted
  Object.entries({ page, limit, category, author, search, sort }).forEach(([field, value]) => {
    if (value !== undefined && typeof value !== 'string') {
      errors.push({ field, message: `${field} must be given only once, as plain text.` });
    }
  });

  const parsed = { page: 1, limit: DEFAULT_LIMIT, sort: 'newest' };

  if (typeof page === 'string') {
    const value = toPositiveInt(page);
    if (Number.isNaN(value) || value < 1) errors.push({ field: 'page', message: 'page must be a positive whole number.' });
    else parsed.page = value;
  }

  if (typeof limit === 'string') {
    const value = toPositiveInt(limit);
    if (Number.isNaN(value) || value < 1 || value > MAX_LIMIT) {
      errors.push({ field: 'limit', message: `limit must be a whole number from 1 to ${MAX_LIMIT}.` });
    } else parsed.limit = value;
  }

  if (typeof sort === 'string') {
    if (sort !== 'newest' && sort !== 'oldest') errors.push({ field: 'sort', message: 'sort must be "newest" or "oldest".' });
    else parsed.sort = sort;
  }

  if (typeof category === 'string' && category.trim() !== '') parsed.category = category.trim().toLowerCase();
  if (typeof author === 'string' && author.trim() !== '') parsed.author = author.trim().toLowerCase();
  if (typeof search === 'string' && search.trim() !== '') parsed.search = search.trim().toLowerCase();

  if (errors.length > 0) {
    return next(new AppError(400, 'Invalid query parameters', errors));
  }

  req.listQuery = parsed;
  next();
};

module.exports = validateListQuery;
