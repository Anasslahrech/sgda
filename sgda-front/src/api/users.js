import api from './axios'

export const usersApi = {
  list:         (params) => api.get('/admin/users', { params }),
  create:       (data)   => api.post('/admin/users', data),
  update:       (id, data) => api.put(`/admin/users/${id}`, data),
  delete:       (id)     => api.delete(`/admin/users/${id}`),
  toggleActive: (id)     => api.post(`/admin/users/${id}/toggle-active`),
  assignRole:   (id, role) => api.post(`/admin/users/${id}/assign-role`, { role }),
  roles:        ()       => api.get('/admin/roles'),
  permissions:  ()       => api.get('/admin/permissions'),
}