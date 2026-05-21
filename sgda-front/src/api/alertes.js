// src/api/alertes.js
import api from './axios';

export const alertesAPI = {
  // Récupérer toutes les configs d'alertes
  getConfigs: () =>
    api.get('/alertes'),

  // Mettre à jour une config (seuil, activation, email...)
  updateConfig: (id, data) =>
    api.put(`/alertes/${id}`, data),

  // Déclencher manuellement un type d'alerte (test)
  testerAlerte: (type) =>
    api.post(`/alertes/test/${type}`),
};