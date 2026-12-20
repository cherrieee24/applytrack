import { STATUSES, JOB_TYPES, SORT_OPTIONS } from '../constants.js';

export default function Toolbar({ search, filters, onSearchChange, onFilterChange, onReset }) {
  const hasFilters = search || filters.status || filters.jobType || filters.sort !== '-createdAt';

  return (
    <div className="toolbar">
      <input
        type="search"
        className="input toolbar__search"
        placeholder="Search company, role or location…"
        aria-label="Search applications"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <select
        className="input"
        aria-label="Filter by status"
        value={filters.status}
        onChange={(e) => onFilterChange('status', e.target.value)}
      >
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <select
        className="input"
        aria-label="Filter by job type"
        value={filters.jobType}
        onChange={(e) => onFilterChange('jobType', e.target.value)}
      >
        <option value="">All types</option>
        {JOB_TYPES.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>
      <select
        className="input"
        aria-label="Sort applications"
        value={filters.sort}
        onChange={(e) => onFilterChange('sort', e.target.value)}
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {hasFilters && (
        <button type="button" className="btn btn--ghost" onClick={onReset}>
          Clear
        </button>
      )}
    </div>
  );
}
