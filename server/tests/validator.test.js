const { validateApplication } = require('../src/validators/applicationValidator');

describe('validateApplication', () => {
  test('accepts a minimal valid application and trims strings', () => {
    const { value, errors } = validateApplication({ company: '  Acme ', role: 'Intern' });
    expect(errors).toEqual({});
    expect(value).toEqual({ company: 'Acme', role: 'Intern' });
  });

  test('requires company and role on create', () => {
    const { errors } = validateApplication({ company: '   ' });
    expect(errors.company).toMatch(/required/);
    expect(errors.role).toMatch(/required/);
  });

  test('does not require company/role on partial update', () => {
    const { value, errors } = validateApplication({ status: 'Interview' }, { partial: true });
    expect(errors).toEqual({});
    expect(value).toEqual({ status: 'Interview' });
  });

  test('rejects blank company on partial update when it is provided', () => {
    const { errors } = validateApplication({ company: '' }, { partial: true });
    expect(errors.company).toMatch(/required/);
  });

  test('rejects an empty partial update', () => {
    const { errors } = validateApplication({}, { partial: true });
    expect(errors.body).toBeDefined();
  });

  test('rejects invalid enum values, dates and URLs', () => {
    const { errors } = validateApplication({
      company: 'A',
      role: 'B',
      status: 'Hired',
      jobType: 'Freelance',
      appliedDate: 'not-a-date',
      link: 'javascript:alert(1)',
    });
    expect(Object.keys(errors).sort()).toEqual(['appliedDate', 'jobType', 'link', 'status']);
  });

  test('rejects non-string and over-long strings', () => {
    const { errors } = validateApplication({ company: 42, role: 'x'.repeat(101) });
    expect(errors.company).toMatch(/string/);
    expect(errors.role).toMatch(/at most/);
  });

  test('drops unknown fields such as statusHistory and _id', () => {
    const { value } = validateApplication({ company: 'A', role: 'B', statusHistory: [], _id: 'x' });
    expect(value).toEqual({ company: 'A', role: 'B' });
  });

  test('allows clearing the deadline with null or empty string', () => {
    expect(validateApplication({ deadline: null }, { partial: true }).value).toEqual({ deadline: null });
    expect(validateApplication({ deadline: '' }, { partial: true }).value).toEqual({ deadline: null });
  });

  test('rejects non-object bodies', () => {
    expect(validateApplication(null).errors.body).toBeDefined();
    expect(validateApplication([]).errors.body).toBeDefined();
  });
});
