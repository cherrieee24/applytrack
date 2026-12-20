const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// Converts every error into a consistent JSON shape: { error: { message, details? } }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof mongoose.Error.VersionError) {
    // Raised by optimisticConcurrency when the document changed between load and save.
    statusCode = 409;
    message = 'This application was changed by another request. Reload it and try again.';
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body from express.json()
    statusCode = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (!(err instanceof ApiError) && statusCode === 500) {
    // Never leak internals for unexpected errors.
    console.error(err);
    message = 'Internal server error';
  }

  const body = { error: { message } };
  if (details) body.error.details = details;
  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };
