import { useState } from 'react';
import { STATUSES } from '../constants.js';
import { describeDeadline, formatDate } from '../utils/format.js';

export default function ApplicationCard({ application, onEdit, onDelete, onStatusChange, busy }) {
  const [showHistory, setShowHistory] = useState(false);
  const deadline = describeDeadline(application.deadline);
  const statusClass = `badge badge--${application.status.toLowerCase()}`;

  return (
    <article className={`card ${busy ? 'card--busy' : ''}`}>
      <header className="card__header">
        <div>
          <h3 className="card__company">{application.company}</h3>
          <p className="card__role">{application.role}</p>
        </div>
        <span className={statusClass}>{application.status}</span>
      </header>

      <dl className="card__meta">
        <div><dt>Type</dt><dd>{application.jobType}</dd></div>
        <div><dt>Location</dt><dd>{application.location || '—'}</dd></div>
        <div><dt>Applied</dt><dd>{formatDate(application.appliedDate)}</dd></div>
        <div>
          <dt>Priority</dt>
          <dd><span className={`priority priority--${application.priority.toLowerCase()}`}>{application.priority}</span></dd>
        </div>
      </dl>

      {deadline && <p className={`deadline deadline--${deadline.tone}`}>{deadline.label}</p>}
      {application.notes && <p className="card__notes">{application.notes}</p>}
      {application.link && (
        <a className="card__link" href={application.link} target="_blank" rel="noopener noreferrer">
          View job posting ↗
        </a>
      )}

      {application.statusHistory?.length > 0 && (
        <div className="history">
          <button type="button" className="link-btn" onClick={() => setShowHistory((v) => !v)} aria-expanded={showHistory}>
            {showHistory ? 'Hide' : 'Show'} status history ({application.statusHistory.length})
          </button>
          {showHistory && (
            <ol className="history__list">
              {application.statusHistory.map((entry, i) => (
                <li key={`${entry.status}-${entry.changedAt}-${i}`}>
                  <strong>{entry.status}</strong> · {formatDate(entry.changedAt)}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <footer className="card__actions">
        <select
          className="input input--sm"
          aria-label={`Change status for ${application.company}`}
          value={application.status}
          disabled={busy}
          onChange={(e) => onStatusChange(application, e.target.value)}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="card__buttons">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(application)} disabled={busy}>
            Edit
          </button>
          <button type="button" className="btn btn--danger btn--sm" onClick={() => onDelete(application)} disabled={busy}>
            Delete
          </button>
        </div>
      </footer>
    </article>
  );
}
