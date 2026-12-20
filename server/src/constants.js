// Single source of truth for enum values used by the model and the validator.
const STATUSES = ['Wishlist', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];
const PRIORITIES = ['Low', 'Medium', 'High'];

// Fields a client is allowed to sort by (prevents sorting on arbitrary/unindexed fields).
const SORT_FIELDS = ['createdAt', 'updatedAt', 'appliedDate', 'deadline', 'company'];

const LIMITS = {
  company: 100,
  role: 100,
  location: 100,
  notes: 1000,
  link: 500,
};

const PAGINATION = { defaultLimit: 10, maxLimit: 50 };

module.exports = { STATUSES, JOB_TYPES, PRIORITIES, SORT_FIELDS, LIMITS, PAGINATION };
