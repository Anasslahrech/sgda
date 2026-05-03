import api from './axios'

export const demandesApi = {
  list:     (params) => api.get('/demandes', { params }),
  create:   (data)   => api.post('/demandes', data),
  update:   (id, data) => api.put(`/demandes/${id}`, data),
  delete:   (id)     => api.delete(`/demandes/${id}`),
  soumettre:(id)     => api.put(`/demandes/${id}`, { statut: 'soumis' }),
  aValider: ()       => api.get('/demandes-a-valider'),
  valider:  (id)     => api.post(`/demandes/${id}/valider`),
  rejeter:  (id, motif) => api.post(`/demandes/${id}/rejeter`, { motif_rejet: motif }),
}