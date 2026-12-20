const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { validateApplication } = require('../validators/applicationValidator');

// Replaces req.body with the sanitised value, or responds 400 with field-level errors.
const validateBody = ({ partial }) => (req, _res, next) => {
  const { value, errors } = validateApplication(req.body, { partial });
  if (Object.keys(errors).length > 0) {
    return next(ApiError.badRequest('Validation failed', errors));
  }
  req.body = value;
  return next();
};

const validateObjectId = (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(ApiError.badRequest(`Invalid application id: ${req.params.id}`));
  }
  return next();
};

module.exports = { validateBody, validateObjectId };
