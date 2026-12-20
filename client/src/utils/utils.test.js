import { describe, expect, test } from 'vitest';
import { describeDeadline, toDateInput } from './format.js';
import { toPayload, validateForm } from './validation.js';

const baseForm = {
  company: 'Acme',
  role: 'Intern',
  status: 'Applied',
  jobType: 'Internship',
  priority: 'Medium',
  location: '',
  link: '',
  appliedDate: '2026-01-10',
  deadline: '',
  notes: '',
};

describe('validateForm', () => {
  test('passes a valid form', () => {
    expect(validateForm(baseForm)).toEqual({});
  });

  test('requires company and role', () => {
    const errors = validateForm({ ...baseForm, company: ' ', role: '' });
    expect(errors).toHaveProperty('company');
    expect(errors).toHaveProperty('role');
  });

  test('rejects non-http links', () => {
    expect(validateForm({ ...baseForm, link: 'ftp://x.com' })).toHaveProperty('link');
    expect(validateForm({ ...baseForm, link: 'not a url' })).toHaveProperty('link');
    expect(validateForm({ ...baseForm, link: 'https://jobs.example.com/1' })).toEqual({});
  });
});

describe('toPayload', () => {
  test('trims strings and turns an empty deadline into null', () => {
    const payload = toPayload({ ...baseForm, company: '  Acme  ' });
    expect(payload.company).toBe('Acme');
    expect(payload.deadline).toBeNull();
  });
});

describe('describeDeadline', () => {
  const now = new Date(2026, 0, 10, 12);
  test('labels overdue, today, soon and later deadlines', () => {
    expect(describeDeadline(new Date(2026, 0, 8), now)).toEqual({ label: 'Overdue by 2 days', tone: 'danger' });
    expect(describeDeadline(new Date(2026, 0, 10), now).label).toBe('Due today');
    expect(describeDeadline(new Date(2026, 0, 11), now)).toEqual({ label: 'Due in 1 day', tone: 'warning' });
    expect(describeDeadline(new Date(2026, 1, 20), now).tone).toBe('neutral');
    expect(describeDeadline(null)).toBeNull();
  });
});

describe('toDateInput', () => {
  test('formats ISO strings for date inputs', () => {
    expect(toDateInput('2026-03-05T00:00:00.000Z')).toBe('2026-03-05');
    expect(toDateInput('')).toBe('');
  });
});
