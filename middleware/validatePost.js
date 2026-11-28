const AppError = require('../utils/AppError');

// The fields of a blog post that a client may send, and their maximum lengths
const FIELD_RULES = {
  title: { max: 150 },
  content: { max: 10000 },
  author: { max: 80 },
  category: { max: 50 },
};
const ALLOWED_FIELDS = Object.keys(FIELD_RULES);

/** POST / PUT / PATCH requests must send JSON. */
const requireJson = (req, res, next) => {
  if (!req.is('application/json')) {
    return next(new AppError(415, 'Content-Type must be application/json.'));
  }
  next();
};

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Validates and cleans the request body.
 * @param {object} body - req.body
 * @param {boolean} requireAll - true when creating (every field is required)
 * @returns the cleaned data, or throws an AppError(400) listing every problem
 */
const validateBody = (body, requireAll) => {
  if (!isPlainObject(body)) {
    throw new AppError(400, 'Request body must be a JSON object.');
  }

  const errors = [];
  const clean = {};

  // Reject fields we do not know (this also protects id, createdAt and updatedAt)
  Object.keys(body).forEach((field) => {
    if (!ALLOWED_FIELDS.includes(field)) {
      errors.push({ field, message: `"${field}" is not an allowed field.` });
    }
  });

  ALLOWED_FIELDS.forEach((field) => {
    const value = body[field];

    if (value === undefined) {
      if (requireAll) errors.push({ field, message: `${field} is required.` });
      return;
    }
    if (typeof value !== 'string') {
      errors.push({ field, message: `${field} must be a string.` });
      return;
    }

    const trimmed = value.trim();
    if (trimmed === '') {
      errors.push({ field, message: `${field} cannot be empty.` });
    } else if (trimmed.length > FIELD_RULES[field].max) {
      errors.push({ field, message: `${field} must be at most ${FIELD_RULES[field].max} characters.` });
    } else {
      clean[field] = trimmed;
    }
  });

  if (!requireAll && Object.keys(body).length === 0) {
    errors.push({ field: 'body', message: `Provide at least one of: ${ALLOWED_FIELDS.join(', ')}.` });
  }

  if (errors.length > 0) {
    throw new AppError(400, 'Validation failed', errors);
  }
  return clean;
};

/** Validation for creating a post: title, content, author and category are all required. */
const validateCreate = (req, res, next) => {
  try {
    req.validatedBody = validateBody(req.body, true);
    next();
  } catch (error) {
    next(error);
  }
};

/** Validation for updating a post: any of the fields may be sent, but at least one. */
const validateUpdate = (req, res, next) => {
  try {
    req.validatedBody = validateBody(req.body, false);
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireJson, validateCreate, validateUpdate };
