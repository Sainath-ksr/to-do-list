import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach Authorization header automatically if token exists in localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 unauthenticated globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If unauthorized and not already on auth check, clear token
      if (!error.config.url.includes('/auth/login') && !error.config.url.includes('/auth/register')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const register      = (data) => api.post('/auth/register', data);
export const login         = (data) => api.post('/auth/login', data);
export const resetPassword = (data) => api.post('/auth/reset-password', data);
export const getMe         = ()     => api.get('/auth/me');
export const deleteAccount = ()     => api.delete('/auth/account');

// Task endpoints
export const getTasks       = (params = {}) => api.get('/tasks', { params });
export const getStats       = ()             => api.get('/tasks/stats');
export const createTask     = (data)         => api.post('/tasks', data);
export const updateTask     = (id, data)     => api.put(`/tasks/${id}`, data);
export const completeTask   = (id)           => api.patch(`/tasks/${id}/complete`);
export const uncompleteTask = (id)           => api.patch(`/tasks/${id}/uncomplete`);
export const deleteTask     = (id)           => api.delete(`/tasks/${id}`);

export default api;
