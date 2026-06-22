import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('opsbrain_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('opsbrain_token');
      localStorage.removeItem('opsbrain_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const dashboardAPI = {
  get: () => api.get('/dashboard'),
};

export const documentsAPI = {
  list: (params) => api.get('/documents', { params }),
  get: (id) => api.get(`/documents/${id}`),
  upload: (formData) => api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/documents/${id}`),
};

export const aiAPI = {
  chat: (message, conversationId) => api.post('/ai/chat', { message, conversationId }),
  search: (query, type) => api.post('/ai/search', { query, type }),
  executiveBrief: () => api.post('/ai/executive-brief'),
  conversations: () => api.get('/ai/conversations'),
  getConversation: (id) => api.get(`/ai/conversations/${id}`),
};

export const graphAPI = {
  get: (params) => api.get('/graph', { params }),
  search: (q) => api.get('/graph/search', { params: { q } }),
  stats: () => api.get('/graph/stats'),
};

export const assetsAPI = {
  list: (params) => api.get('/assets', { params }),
  get: (id) => api.get(`/assets/${id}`),
  heatmap: () => api.get('/assets/heatmap'),
};

export const incidentsAPI = {
  list: (params) => api.get('/incidents', { params }),
  get: (id) => api.get(`/incidents/${id}`),
  analyze: (id) => api.post(`/incidents/${id}/analyze`),
  rca: (id) => api.post(`/incidents/${id}/rca`),
};

export const maintenanceAPI = {
  list: (params) => api.get('/maintenance', { params }),
  predictive: () => api.get('/maintenance/predictive'),
};

export const complianceAPI = {
  list: () => api.get('/compliance'),
  analysis: () => api.get('/compliance/analysis'),
};

export const reportsAPI = {
  lessonsLearned: () => api.post('/reports/lessons-learned'),
  exportIncident: (id) => api.post(`/reports/incident/${id}`, {}, { responseType: 'blob' }),
  exportCompliance: () => api.post('/reports/compliance', {}, { responseType: 'blob' }),
  exportAsset: (id) => api.post(`/reports/asset/${id}`, {}, { responseType: 'blob' }),
};

export default api;
