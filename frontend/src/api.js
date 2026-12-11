// All requests use relative /api paths. During development Vite forwards them
// to the right service (see vite.config.js). In production a reverse proxy such
// as Nginx must do the same routing, or set VITE_API_BASE to a gateway origin.
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, path) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
  }
}

async function request(path, options = {}) {
  const response = await fetch(API_BASE + path, {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!response.ok) {
    const detail = body && typeof body === 'object'
      ? body.message || body.error
      : body;
    throw new ApiError(
      detail || `Request failed with HTTP ${response.status}`,
      response.status,
      path,
    );
  }
  return body;
}

export const api = {
  getPets: () => request('/api/pets?status=AVAILABLE'),
  getSpecies: () => request('/api/species'),
  getBreeds: () => request('/api/breeds'),
  createAdopter: payload => request('/api/adopters', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  createAdoptionRequest: payload => request('/api/adoption-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  createRescueReport: payload => request('/api/rescue-reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
};
