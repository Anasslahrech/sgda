// src/api/notifications.js
import api from './axios';

export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
  destroy: (id) => api.delete(`/notifications/${id}`),
  destroyAll: () => api.delete('/notifications'),
};