// All requests use relative /api paths through the unified local entry point
// (http://localhost:5173) or VITE_API_BASE in production.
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
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  let response;
  try {
    response = await fetch(API_BASE + path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-PawBridge-Request': '1',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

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
  session: () => request('/api/auth/me'),
  updateProfile: profile => request('/api/auth/me', { method: 'PUT', body: JSON.stringify(profile) }),
  register: credentials => request('/api/auth/register', { method: 'POST', body: JSON.stringify(credentials) }),
  login: credentials => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  // Pet Service (8082)
  getPets: () => request('/api/pets?status=AVAILABLE'),
  getPet: id => request(`/api/pets/${id}`),
  getAllPets: () => request('/api/pets'),
  createPet: payload => request('/api/pets/from-rescue', { method: 'POST', body: JSON.stringify(payload) }),
  updatePet: (id, payload) => request(`/api/pets/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePet: id => request(`/api/pets/${id}`, { method: 'DELETE' }),
  updatePetStatus: (id, status) => request(`/api/pets/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  getSpecies: () => request('/api/species'),
  createSpecies: name => request('/api/species', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteSpecies: id => request(`/api/species/${id}`, { method: 'DELETE' }),
  getBreeds: () => request('/api/breeds'),
  createBreed: payload => request('/api/breeds', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBreed: id => request(`/api/breeds/${id}`, { method: 'DELETE' }),
  getPetHealthRecords: id => request(`/api/pets/${id}/health-records`),
  addPetHealthRecord: (id, details) => request(`/api/pets/${id}/health-records`, { method: 'POST', body: JSON.stringify({ details }) }),

  // Rescue Service (8081)
  getRescueReports: () => request('/api/rescue-reports'),
  createRescueReport: payload => request('/api/rescue-reports', { method: 'POST', body: JSON.stringify(payload) }),
  deleteRescueReport: id => request(`/api/rescue-reports/${id}`, { method: 'DELETE' }),
  getRescueTeams: () => request('/api/rescue-teams'),
  createRescueTeam: payload => request('/api/rescue-teams', { method: 'POST', body: JSON.stringify(payload) }),
  updateRescueTeam: (id, payload) => request(`/api/rescue-teams/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRescueTeam: id => request(`/api/rescue-teams/${id}`, { method: 'DELETE' }),
  getRescueCases: () => request('/api/rescue-cases'),
  createRescueCase: payload => request('/api/rescue-cases', { method: 'POST', body: JSON.stringify(payload) }),
  getCaseTreatments: id => request(`/api/rescue-cases/${id}/treatments`),
  addCaseTreatment: (id, details) => request(`/api/rescue-cases/${id}/treatments`, { method: 'POST', body: JSON.stringify({ details }) }),
  completeRescueCase: (id, payload) => request(`/api/rescue-cases/${id}/complete`, { method: 'POST', body: JSON.stringify(payload) }),

  // Adoption Service (8083)
  getAdopters: () => request('/api/adopters'),
  createAdopter: payload => request('/api/adopters', { method: 'POST', body: JSON.stringify(payload) }),
  updateAdopter: (id, payload) => request(`/api/adopters/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAdopter: id => request(`/api/adopters/${id}`, { method: 'DELETE' }),
  getAdoptionRequests: () => request('/api/adoption-requests'),
  createAdoptionRequest: payload => request('/api/adoption-requests', { method: 'POST', body: JSON.stringify(payload) }),
  reviewAdoptionRequest: (id, payload) => request(`/api/adoption-requests/${id}/review`, { method: 'POST', body: JSON.stringify(payload) }),
  scheduleHandover: (id, scheduledAt) => request(`/api/adoption-requests/${id}/handover`, { method: 'POST', body: JSON.stringify({ scheduledAt }) }),
  getHandovers: () => request('/api/handovers'),
  completeHandover: id => request(`/api/handovers/${id}/complete`, { method: 'POST' }),
  cancelAdoptionRequest: id => request(`/api/adoption-requests/${id}/cancel`, { method: 'POST' }),

  // Notification Service (8084)
  getNotifications: () => request('/api/notifications'),
};
