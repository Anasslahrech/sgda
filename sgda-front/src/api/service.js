import api from './axios'

// ── Auth ────────────────────────────────────────────────────
export const authAPI = {
  login:  (data)       => api.post('/auth/login', data),
  logout: ()           => api.post('/auth/logout'),
  me:     ()           => api.get('/auth/me'),
}

// ── Dashboard ───────────────────────────────────────────────
export const dashboardAPI = {
  stats: () => api.get('/dashboard'),
}

// ── Users (Admin) ───────────────────────────────────────────
export const usersAPI = {
  list:         (params) => api.get('/admin/users', { params }),
  create:       (data)   => api.post('/admin/users', data),
  show:         (id)     => api.get(`/admin/users/${id}`),
  update:       (id, d)  => api.put(`/admin/users/${id}`, d),
  delete:       (id)     => api.delete(`/admin/users/${id}`),
  assignRole:   (id, r)  => api.post(`/admin/users/${id}/assign-role`, { role: r }),
  toggleActive: (id)     => api.post(`/admin/users/${id}/toggle-active`),
  getRoles:     ()       => api.get('/admin/roles'),
}

// ── Demandes d'achat ────────────────────────────────────────
export const demandesAPI = {
  list:     (params) => api.get('/demandes', { params }),
  create:   (data)   => api.post('/demandes', data),
  show:     (id)     => api.get(`/demandes/${id}`),
  update:   (id, d)  => api.put(`/demandes/${id}`, d),
  delete:   (id)     => api.delete(`/demandes/${id}`),
  aValider: ()       => api.get('/demandes-a-valider'),
  valider:  (id)     => api.post(`/demandes/${id}/valider`),
  rejeter:  (id, d)  => api.post(`/demandes/${id}/rejeter`, d),
}

// ── Bons de commande ────────────────────────────────────────
export const bonCommandeAPI = {
  list:           (params) => api.get('/bons-commande', { params }),
  create:         (data)   => api.post('/bons-commande', data),
  show:           (id)     => api.get(`/bons-commande/${id}`),
  update:         (id, d)  => api.put(`/bons-commande/${id}`, d),
  genererFacture: (id)     => api.post(`/bons-commande/${id}/generer-facture`),
  genererBL:      (id)     => api.post(`/bons-commande/${id}/generer-bon-livraison`),
}

// ── Bons de livraison ───────────────────────────────────────
export const bonLivraisonAPI = {
  list:         (params) => api.get('/bons-livraison', { params }),
  show:         (id)     => api.get(`/bons-livraison/${id}`),
  debloquer:    (id)     => api.post(`/bons-livraison/${id}/debloquer`),
  receptionner: (id, d)  => api.post(`/bons-livraison/${id}/receptionner`, d),
}

// ── Paiements ───────────────────────────────────────────────
export const paiementsAPI = {
  list:     (params) => api.get('/paiements', { params }),
  create:   (data)   => api.post('/paiements', data),
  show:     (id)     => api.get(`/paiements/${id}`),
  approuver:(id)     => api.post(`/paiements/${id}/approuver`),
}

// ── Factures ────────────────────────────────────────────────
export const facturesAPI = {
  list:         (params) => api.get('/factures', { params }),
  create:       (data)   => api.post('/factures', data),
  show:         (id)     => api.get(`/factures/${id}`),
  update:       (id, d)  => api.put(`/factures/${id}`, d),
  marquerPayee: (id)     => api.post(`/factures/${id}/marquer-payee`),
}

// ── Chèques ─────────────────────────────────────────────────
export const chequesAPI = {
  list:      (params) => api.get('/cheques', { params }),
  create:    (data)   => api.post('/cheques', data),
  show:      (id)     => api.get(`/cheques/${id}`),
  encaisser: (id)     => api.post(`/cheques/${id}/encaisser`),
}