// src/store/notificationStore.js
import { create } from 'zustand'
import api from '../api/axios'
import { getEcho, disconnectEcho } from '../lib/echo'

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount:   0,
  loading:       false,
  connected:     false,
  toasts:        [],

  // ── Charger depuis l'API ───────────────────────────────────
  load: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/notifications')
      set({
        notifications: data.notifications?.data || [],
        unreadCount:   data.unread_count || 0,
        loading:       false,
      })
    } catch {
      set({ loading: false })
    }
  },

  // ── Connexion WebSocket Reverb ─────────────────────────────
  connect: (userId) => {
    if (get().connected) return

    try {
      const echo = getEcho()
      if (!echo) return // encore en cours de déconnexion

      echo.private(`notifications.${userId}`)
        .listen('.notification.new', (data) => {
          const notif = { ...data, read: false }

          set(state => ({
            notifications: [notif, ...state.notifications],
            unreadCount:   state.unreadCount + 1,
          }))

          get().addToast(notif)
        })

      set({ connected: true })
      console.log('🔔 Notifications connectées')
    } catch (e) {
      console.error('Reverb connection error:', e)
    }
  },

  // ── Déconnecter ────────────────────────────────────────────
  disconnect: () => {
    disconnectEcho()
    set({ connected: false })
  },

  // ── Marquer comme lue ─────────────────────────────────────
  markRead: async (id) => {
    try {
      await api.post(`/notifications/${id}/read`)
      set(state => ({
        notifications: state.notifications.map(n =>
          n.id === id ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }))
    } catch (e) {
      console.error(e)
    }
  },

  // ── Tout marquer comme lu ─────────────────────────────────
  markAllRead: async () => {
    try {
      await api.post('/notifications/read-all')
      set(state => ({
        notifications: state.notifications.map(n => ({ ...n, read: true })),
        unreadCount: 0,
      }))
    } catch (e) {
      console.error(e)
    }
  },

  // ── Supprimer ─────────────────────────────────────────────
  deleteNotif: async (id) => {
    try {
      await api.delete(`/notifications/${id}`)
      set(state => ({
        notifications: state.notifications.filter(n => n.id !== id),
        unreadCount: state.notifications.find(n => n.id === id && !n.read)
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
      }))
    } catch (e) {
      console.error(e)
    }
  },

  // ── Supprimer tout ────────────────────────────────────────
  deleteAll: async () => {
    try {
      await api.delete('/notifications')
      set({ notifications: [], unreadCount: 0 })
    } catch (e) {
      console.error(e)
    }
  },

  // ── Toasts temps réel ─────────────────────────────────────
  addToast: (notif) => {
    const id = notif.id || Date.now()
    set(state => ({ toasts: [...state.toasts, { ...notif, toastId: id }] }))
    setTimeout(() => {
      set(state => ({ toasts: state.toasts.filter(t => t.toastId !== id) }))
    }, 5000)
  },

  removeToast: (toastId) => {
    set(state => ({ toasts: state.toasts.filter(t => t.toastId !== toastId) }))
  },
}))