const { STATUSES, JOB_TYPES, PRIORITIES, LIMITS } = require('../constants');

const STRING_FIELDS = ['company', 'role', 'location', 'link', 'notes'];
const ENUM_FIELDS = { status: STATUSES, jobType: JOB_TYPES, priority: PRIORITIES };
const DATE_FIELDS = ['appliedDate', 'deadline'];
const NULLABLE_DATES = ['deadline'];
const REQUIRED_ON_CREATE = ['company', 'role'];

const ALLOWED_FIELDS = [...STRING_FIELDS, ...Object.keys(ENUM_FIELDS), ...DATE_FIELDS];

function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Validates and sanitises a request body for creating or updating an application.
 * Unknown fields are dropped (whitelisting), so clients cannot set statusHistory, _id, etc.
 *
 * @param {object} body - raw request body
 * @param {{ partial?: boolean }} options - partial=true for PATCH (no required fields)
 * @returns {{ value: object, errors: Record<string, string> }}
 */
function validateApplication(body, { partial = false } = {}) {
  const errors = {};
  const value = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { value, errors: { body: 'Request body must be a JSON object' } };
  }

  for (const field of STRING_FIELDS) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== 'string') {
      errors[field] = `${field} must be a string`;
      continue;
    }
    const trimmed = body[field].trim();
    if (trimmed.length > LIMITS[field]) {
      errors[field] = `${field} must be at most ${LIMITS[field]} characters`;
      continue;
    }
    value[field] = trimmed;
  }

  for (const field of REQUIRED_ON_CREATE) {
    const provided = body[field] !== undefined;
    if ((!partial || provided) && !errors[field] && !value[field]) {
      errors[field] = `${field} is required`;
    }
  }

  if (value.link && !isValidHttpUrl(value.link)) {
    errors.link = 'link must be a valid http(s) URL';
  }

  for (const [field, allowed] of Object.entries(ENUM_FIELDS)) {
    if (body[field] === undefined) continue;
    if (!allowed.includes(body[field])) {
      errors[field] = `${field} must be one of: ${allowed.join(', ')}`;
      continue;
    }
    value[field] = body[field];
  }

  for (const field of DATE_FIELDS) {
    if (body[field] === undefined) continue;
    if (NULLABLE_DATES.includes(field) && (body[field] === null || body[field] === '')) {
      value[field] = null;
      continue;
    }
    const date = parseDate(body[field]);
    if (!date) {
      errors[field] = `${field} must be a valid date`;
      continue;
    }
    value[field] = date;
  }

  if (partial && Object.keys(errors).length === 0 && Object.keys(value).length === 0) {
    errors.body = `Provide at least one of: ${ALLOWED_FIELDS.join(', ')}`;
  }

  return { value, errors };
}

module.exports = { validateApplication, isValidHttpUrl, ALLOWED_FIELDS };
