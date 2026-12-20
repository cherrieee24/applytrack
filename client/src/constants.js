// Mirrors server/src/constants.js - keep both in sync.
export const STATUSES = ['Wishlist', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

export const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: '-appliedDate', label: 'Applied date (recent)' },
  { value: 'deadline', label: 'Deadline (soonest)' },
  { value: 'company', label: 'Company (A–Z)' },
];

export const LIMITS = { company: 100, role: 100, location: 100, notes: 1000, link: 500 };

export const PAGE_SIZE = 9;
