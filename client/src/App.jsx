import { useCallback, useEffect, useState } from 'react';
import * as api from './api/applications.js';
import { PAGE_SIZE } from './constants.js';
import useDebouncedValue from './hooks/useDebouncedValue.js';
import StatsBar from './components/StatsBar.jsx';
import Toolbar from './components/Toolbar.jsx';
import ApplicationCard from './components/ApplicationCard.jsx';
import ApplicationForm from './components/ApplicationForm.jsx';
import Modal from './components/Modal.jsx';
import Pagination from './components/Pagination.jsx';
import Toast from './components/Toast.jsx';

const DEFAULT_FILTERS = { status: '', jobType: '', sort: '-createdAt' };

export default function App() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim());
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);

  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState(null); // null | 'new' | application
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);
  const notify = useCallback((message, type = 'success') => setToast({ message, type }), []);
  const dismissToast = useCallback(() => setToast(null), []);
  const closeEditor = useCallback(() => setEditing(null), []);
  const closeDelete = useCallback(() => setDeleting(null), []);

  // Reset to page 1 whenever the search text or filters change.
  useEffect(() => setPage(1), [debouncedSearch, filters]);

  // Load the list. AbortController discards responses from outdated requests,
  // so typing quickly can't show results for an old search term.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    api
      .fetchApplications({ ...filters, search: debouncedSearch, page, limit: PAGE_SIZE }, controller.signal)
      .then((res) => {
        setApplications(res.data);
        setPagination(res.pagination);
        // If the current page became empty (e.g. after deleting its last item), step back.
        if (res.data.length === 0 && page > 1 && page > res.pagination.totalPages) {
          setPage(res.pagination.totalPages);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoadError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters, debouncedSearch, page, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .fetchStats(controller.signal)
      .then((res) => setStats(res.data))
      .catch(() => {
        /* stats are non-critical; the list shows the connection error */
      });
    return () => controller.abort();
  }, [reloadKey]);

  async function handleSave(payload) {
    if (editing === 'new') {
      await api.createApplication(payload);
      notify(`Added ${payload.company}`);
    } else {
      await api.updateApplication(editing.id, payload);
      notify(`Updated ${payload.company}`);
    }
    setEditing(null);
    refresh();
  }

  async function handleStatusChange(application, status) {
    setBusyId(application.id);
    try {
      await api.updateApplication(application.id, { status });
      notify(`${application.company} moved to ${status}`);
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    const target = deleting;
    setBusyId(target.id);
    try {
      await api.deleteApplication(target.id);
      notify(`Deleted ${target.company}`);
      setDeleting(null);
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  function handleFilterChange(field, value) {
    setFilters((f) => ({ ...f, [field]: value }));
  }

  function resetFilters() {
    setSearch('');
    setFilters(DEFAULT_FILTERS);
  }

  const isFiltered = Boolean(debouncedSearch || filters.status || filters.jobType);

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1>ApplyTrack</h1>
          <p className="muted">Keep every job and internship application in one place.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>
          + New application
        </button>
      </header>

      <StatsBar stats={stats} loading={loading} />

      <Toolbar
        search={search}
        filters={filters}
        onSearchChange={setSearch}
        onFilterChange={handleFilterChange}
        onReset={resetFilters}
      />

      <main>
        {loadError ? (
          <div className="alert alert--error">
            {loadError}{' '}
            <button type="button" className="link-btn" onClick={refresh}>Try again</button>
          </div>
        ) : loading && applications.length === 0 ? (
          <p className="muted center">Loading applications…</p>
        ) : applications.length === 0 ? (
          <div className="empty">
            <h2>{isFiltered ? 'No matching applications' : 'No applications yet'}</h2>
            <p className="muted">
              {isFiltered ? 'Try a different search or clear the filters.' : 'Add the first job or internship you have applied to.'}
            </p>
            {isFiltered ? (
              <button type="button" className="btn btn--ghost" onClick={resetFilters}>Clear filters</button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>+ New application</button>
            )}
          </div>
        ) : (
          <>
            <div className={`grid ${loading ? 'grid--loading' : ''}`}>
              {applications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  busy={busyId === application.id}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
            <Pagination page={page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={setPage} />
          </>
        )}
      </main>

      {editing && (
        <Modal title={editing === 'new' ? 'New application' : `Edit ${editing.company}`} onClose={closeEditor} size="lg">
          <ApplicationForm initial={editing === 'new' ? null : editing} onSubmit={handleSave} onCancel={closeEditor} />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete application?" onClose={closeDelete} size="sm">
          <p>
            This permanently removes <strong>{deleting.role}</strong> at <strong>{deleting.company}</strong>.
          </p>
          <div className="form__actions">
            <button type="button" className="btn btn--ghost" onClick={closeDelete}>Cancel</button>
            <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={busyId === deleting.id}>
              {busyId === deleting.id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
