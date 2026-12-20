const BASE_URL = import.meta.env.VITE_API_URL || '/api';

/** Error thrown for any non-2xx response; carries field-level details from the API when present. */
export class ApiRequestError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details || {};
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiRequestError('Cannot reach the server. Is the API running?', 0);
  }

  if (response.status === 204) return null;

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON response (e.g. proxy error page)
  }

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    throw new ApiRequestError(message, response.status, payload?.error?.details);
  }
  return payload;
}

export function fetchApplications(params = {}, signal) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  ).toString();
  return request(`/applications${query ? `?${query}` : ''}`, { signal });
}

export const fetchStats = (signal) => request('/applications/stats', { signal });
export const createApplication = (data) => request('/applications', { method: 'POST', body: data });
export const updateApplication = (id, data) =>
  request(`/applications/${id}`, { method: 'PATCH', body: data });
export const deleteApplication = (id) => request(`/applications/${id}`, { method: 'DELETE' });
