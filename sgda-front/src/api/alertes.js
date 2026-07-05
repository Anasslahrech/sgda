// src/api/alertes.js
import api from './axios'

export const alertesAPI = {
  list:   ()           => api.get('/alertes'),
  update: (id, data)   => api.put(`/alertes/${id}`, data),
  test:   (type)       => api.post(`/alertes/test/${type}`),
}