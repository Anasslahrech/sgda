import api from './axios'

export const previsionAPI = {
  getPrevision: (annees = 2) =>
    api.get(`/prevision?annees=${annees}`),

  getAnomalies: (annees = 2, contamination = 0.1) =>
    api.get(`/anomalies?annees=${annees}&contamination=${contamination}`),
}