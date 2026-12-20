const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUSES, JOB_TYPES, PRIORITIES, SORT_FIELDS, PAGINATION } = require('../constants');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toPositiveInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Turns query-string params into a Mongo filter, sort and pagination. Throws 400 on bad input. */
function buildListQuery(query) {
  const filter = {};
  const errors = {};

  const enumFilters = { status: STATUSES, jobType: JOB_TYPES, priority: PRIORITIES };
  for (const [field, allowed] of Object.entries(enumFilters)) {
    if (!query[field]) continue;
    if (!allowed.includes(query[field])) {
      errors[field] = `${field} must be one of: ${allowed.join(', ')}`;
    } else {
      filter[field] = query[field];
    }
  }

  if (typeof query.search === 'string' && query.search.trim()) {
    const pattern = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }, { location: pattern }];
  }

  const sortParam = typeof query.sort === 'string' && query.sort ? query.sort : '-createdAt';
  const sortField = sortParam.replace(/^-/, '');
  if (!SORT_FIELDS.includes(sortField)) {
    errors.sort = `sort must be one of: ${SORT_FIELDS.join(', ')} (prefix with - for descending)`;
  }
  const sort = { [sortField]: sortParam.startsWith('-') ? -1 : 1, _id: -1 };

  if (Object.keys(errors).length) throw ApiError.badRequest('Invalid query parameters', errors);

  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(toPositiveInt(query.limit, PAGINATION.defaultLimit), PAGINATION.maxLimit);

  return { filter, sort, page, limit };
}

// GET /api/applications
const listApplications = asyncHandler(async (req, res) => {
  const { filter, sort, page, limit } = buildListQuery(req.query);

  const [items, total] = await Promise.all([
    Application.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    data: items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// GET /api/applications/stats
const getStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [grouped, upcomingDeadlines] = await Promise.all([
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.countDocuments({
      deadline: { $gte: now, $lte: inSevenDays },
      status: { $in: ['Wishlist', 'Applied'] },
    }),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of grouped) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const submitted = total - byStatus.Wishlist;
  const positive = byStatus.Assessment + byStatus.Interview + byStatus.Offer;

  res.json({
    data: {
      total,
      byStatus,
      active: byStatus.Applied + byStatus.Assessment + byStatus.Interview,
      responseRate: submitted > 0 ? Math.round((positive / submitted) * 100) : 0,
      upcomingDeadlines,
    },
  });
});

// GET /api/applications/:id
const getApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw ApiError.notFound('Application not found');
  res.json({ data: application });
});

// POST /api/applications
const createApplication = asyncHandler(async (req, res) => {
  const application = await Application.create(req.body);
  res.status(201).json({ data: application });
});

// PATCH /api/applications/:id
const updateApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw ApiError.notFound('Application not found');

  // Using set() + save() (not findByIdAndUpdate) so schema validators and the
  // status-history hook run on every update.
  application.set(req.body);
  await application.save();
  res.json({ data: application });
});

// DELETE /api/applications/:id
const deleteApplication = asyncHandler(async (req, res) => {
  const application = await Application.findByIdAndDelete(req.params.id);
  if (!application) throw ApiError.notFound('Application not found');
  res.status(204).end();
});

module.exports = {
  listApplications,
  getStats,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  buildListQuery,
};
