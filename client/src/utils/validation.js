import { LIMITS } from '../constants.js';

/**
 * Client-side form validation. Mirrors the server rules so users get instant feedback;
 * the server still validates everything independently.
 */
export function validateForm(form) {
  const errors = {};

  if (!form.company.trim()) errors.company = 'Company is required';
  if (!form.role.trim()) errors.role = 'Role is required';

  for (const field of ['company', 'role', 'location', 'notes', 'link']) {
    if (form[field] && form[field].trim().length > LIMITS[field]) {
      errors[field] = `Must be at most ${LIMITS[field]} characters`;
    }
  }

  if (form.link && !errors.link) {
    try {
      const url = new URL(form.link.trim());
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('bad protocol');
    } catch {
      errors.link = 'Enter a full URL starting with http:// or https://';
    }
  }

  return errors;
}

/** Converts form state into the API payload (empty optional fields become ''/null). */
export function toPayload(form) {
  return {
    company: form.company.trim(),
    role: form.role.trim(),
    status: form.status,
    jobType: form.jobType,
    priority: form.priority,
    location: form.location.trim(),
    link: form.link.trim(),
    notes: form.notes.trim(),
    appliedDate: form.appliedDate || undefined,
    deadline: form.deadline || null,
  };
}
