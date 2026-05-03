// ============================================================
// src/store/authStore.js
// ============================================================
import { create } from 'zustand';
import api from '../api/axios';

export const useAuthStore = create((set, get) => ({
  user:        JSON.parse(localStorage.getItem('user') || 'null'),
  token:       localStorage.getItem('token'),
  roles:       JSON.parse(localStorage.getItem('roles') || '[]'),
  permissions: JSON.parse(localStorage.getItem('permissions') || '[]'),

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { token, user } = data;
    localStorage.setItem('token',       token);
    localStorage.setItem('user',        JSON.stringify(user));
    localStorage.setItem('roles',       JSON.stringify(user.roles));
    localStorage.setItem('permissions', JSON.stringify(user.permissions));
    set({ user, token, roles: user.roles, permissions: user.permissions });
    return data;
  },

  logout: async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.clear();
    set({ user: null, token: null, roles: [], permissions: [] });
  },

  hasRole: (role) => get().roles.includes(role),
  hasAnyRole: (roles) => roles.some(r => get().roles.includes(r)),
  hasPermission: (perm) => get().permissions.includes(perm),
}));