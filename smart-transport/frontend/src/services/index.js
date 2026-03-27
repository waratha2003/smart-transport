import api from './api';

// Auth API
export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  register: (data) => api.post('/auth/register', data),
  changePassword: (currentPassword, newPassword) =>
    api.put('/auth/password', { current_password: currentPassword, new_password: newPassword })
};

// Orders API
export const ordersAPI = {
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  updateStatus: (id, status, delayReason) =>
    api.put(`/orders/${id}/status`, { status, delay_reason: delayReason }),
  getStats: (params) => api.get('/orders/stats/summary', { params })
};

// Vehicles API
export const vehiclesAPI = {
  getAll: (params) => api.get('/vehicles', { params }),
  getById: (id) => api.get(`/vehicles/${id}`),
  create: (data) => api.post('/vehicles', data),
  update: (id, data) => api.put(`/vehicles/${id}`, data),
  updateStatus: (id, status) => api.put(`/vehicles/${id}/status`, { status }),
  addMaintenance: (id, data) => api.post(`/vehicles/${id}/maintenance`, data),
  getStats: () => api.get('/vehicles/stats/summary')
};

// Drivers API
export const driversAPI = {
  getAll: (params) => api.get('/drivers', { params }),
  getById: (id) => api.get(`/drivers/${id}`),
  create: (data) => api.post('/drivers', data),
  update: (id, data) => api.put(`/drivers/${id}`, data),
  updateScore: (id, data) => api.put(`/drivers/${id}/score`, data),
  getStats: () => api.get('/drivers/stats/summary')
};

// Routes API
export const routesAPI = {
  getAll: (params) => api.get('/routes', { params }),
  getById: (id) => api.get(`/routes/${id}`),
  create: (data) => api.post('/routes', data),
  optimize: (stops) => api.post('/routes/optimize', { stops })
};

// Deliveries API
export const deliveriesAPI = {
  getAll: (params) => api.get('/deliveries', { params }),
  getById: (id) => api.get(`/deliveries/${id}`),
  create: (data) => api.post('/deliveries', data),
  updateStatus: (id, data) => api.put(`/deliveries/${id}/status`, data),
  logGPS: (id, data) => api.post(`/deliveries/${id}/gps`, data),
  getStats: (params) => api.get('/deliveries/stats/summary', { params })
};

// Analytics API
export const analyticsAPI = {
  getDashboard: (params) => api.get('/analytics/dashboard', { params }),
  getTrends: (params) => api.get('/analytics/trends', { params }),
  getTopPerformers: (params) => api.get('/analytics/top-performers', { params }),
  calculateKPIs: (date) => api.post('/analytics/calculate-kpis', { date })
};

// CSV API
export const csvAPI = {
  upload: (file, type) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    return api.post('/csv/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  import: (fileId, type, skipInvalid = false) =>
    api.post('/csv/import', { file_id: fileId, type, skip_invalid: skipInvalid }),
  getTypes: () => api.get('/csv/types'),
  getSchema: (type) => api.get(`/csv/schema/${type}`),
  export: (type, params = {}) => {
    const queryParams = new URLSearchParams({ type, ...params });
    return api.get(`/csv/export?${queryParams}`, {
      responseType: 'blob'
    });
  },
  downloadTemplate: (type) => {
    return api.get(`/csv/template/${type}`, {
      responseType: 'blob'
    }).then(response => {
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}_template.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
  },
  getHistory: (limit = 20) => api.get(`/csv/history?limit=${limit}`)
};

// Carbon API
export const carbonAPI = {
  getSummary: (params) => api.get('/carbon/summary', { params }),
  calculate: (data) => api.post('/carbon/calculate', data),
  log: (data) => api.post('/carbon/log', data),
  getByVehicle: (params) => api.get('/carbon/by-vehicle', { params }),
  getByDC: (params) => api.get('/carbon/by-dc', { params }),
  getROI: (params) => api.get('/carbon/roi', { params })
};

// Alerts API
export const alertsAPI = {
  getAll: (params) => api.get('/alerts', { params }),
  getUnreadCount: (params) => api.get('/alerts/unread-count', { params }),
  getById: (id) => api.get(`/alerts/${id}`),
  create: (data) => api.post('/alerts', data),
  markRead: (id) => api.put(`/alerts/${id}/read`),
  markAllRead: () => api.put('/alerts/read-all'),
  resolve: (id) => api.put(`/alerts/${id}/resolve`),
  getStats: () => api.get('/alerts/stats/summary')
};

// AI API
export const aiAPI = {
  query: (query) => api.post('/ai/query', { query }),
  optimizeRoute: (stops, vehicleId) => api.post('/ai/optimize-route', { stops, vehicle_id: vehicleId })
};

// Distribution Centers API
export const dcAPI = {
  getAll: () => api.get('/distribution-centers'),
  getById: (id) => api.get(`/distribution-centers/${id}`)
};

export default api;