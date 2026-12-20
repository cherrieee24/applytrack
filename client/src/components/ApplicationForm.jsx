import { useState } from 'react';
import { STATUSES, JOB_TYPES, PRIORITIES, LIMITS } from '../constants.js';
import { toDateInput, todayInput } from '../utils/format.js';
import { toPayload, validateForm } from '../utils/validation.js';

const emptyForm = () => ({
  company: '',
  role: '',
  status: 'Applied',
  jobType: 'Internship',
  priority: 'Medium',
  location: '',
  link: '',
  appliedDate: todayInput(),
  deadline: '',
  notes: '',
});

function fromApplication(app) {
  return {
    company: app.company,
    role: app.role,
    status: app.status,
    jobType: app.jobType,
    priority: app.priority,
    location: app.location || '',
    link: app.link || '',
    appliedDate: toDateInput(app.appliedDate),
    deadline: toDateInput(app.deadline),
    notes: app.notes || '',
  };
}

function Field({ label, error, children, required, hint }) {
  return (
    <label className={`field ${error ? 'field--error' : ''}`}>
      <span className="field__label">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      {children}
      {error ? <span className="field__error" role="alert">{error}</span> : hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}

/**
 * Create/edit form. `onSubmit(payload)` must return a promise; if it rejects with
 * field `details` from the API, those are shown next to the matching inputs.
 */
export default function ApplicationForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => (initial ? fromApplication(initial) : emptyForm()));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrors = validateForm(form);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(toPayload(form));
    } catch (err) {
      setErrors(err.details || {});
      setFormError(err.message || 'Something went wrong');
      setSubmitting(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="alert alert--error">{formError}</div>}

      <div className="form__grid">
        <Field label="Company" error={errors.company} required>
          <input className="input" value={form.company} onChange={update('company')} maxLength={LIMITS.company} autoFocus />
        </Field>
        <Field label="Role" error={errors.role} required>
          <input className="input" value={form.role} onChange={update('role')} maxLength={LIMITS.role} />
        </Field>

        <Field label="Status" error={errors.status}>
          <select className="input" value={form.status} onChange={update('status')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Job type" error={errors.jobType}>
          <select className="input" value={form.jobType} onChange={update('jobType')}>
            {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>

        <Field label="Priority" error={errors.priority}>
          <select className="input" value={form.priority} onChange={update('priority')}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Location" error={errors.location}>
          <input className="input" value={form.location} onChange={update('location')} maxLength={LIMITS.location} placeholder="e.g. Remote, Hyderabad" />
        </Field>

        <Field label="Applied on" error={errors.appliedDate}>
          <input className="input" type="date" value={form.appliedDate} onChange={update('appliedDate')} />
        </Field>
        <Field label="Deadline" error={errors.deadline} hint="Optional - application or response deadline">
          <input className="input" type="date" value={form.deadline} onChange={update('deadline')} />
        </Field>
      </div>

      <Field label="Job posting link" error={errors.link}>
        <input className="input" type="url" value={form.link} onChange={update('link')} maxLength={LIMITS.link} placeholder="https://…" />
      </Field>
      <Field label="Notes" error={errors.notes} hint={`${form.notes.length}/${LIMITS.notes}`}>
        <textarea className="input" rows={3} value={form.notes} onChange={update('notes')} maxLength={LIMITS.notes} />
      </Field>

      <div className="form__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Add application'}
        </button>
      </div>
    </form>
  );
}
