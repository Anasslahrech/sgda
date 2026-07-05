// src/api/notifications.js
import api from './axios'

export const notificationsAPI = {
  list:       ()    => api.get('/notifications'),
  markRead:   (id)  => api.post(`/notifications/${id}/read`),
  markAllRead: ()   => api.post('/notifications/read-all'),
  delete:     (id)  => api.delete(`/notifications/${id}`),
  deleteAll:  ()    => api.delete('/notifications'),
}