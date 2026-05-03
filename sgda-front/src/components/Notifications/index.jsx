// src/components/Notifications/index.jsx
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useNotificationStore } from '../../store/notificationStore'

// ── Couleurs ──────────────────────────────────────────────────
const COLOR_MAP = {
  blue:   { bg: '#eff6ff', border: '#93c5fd', text: '#1d4ed8', dot: '#2563eb' },
  green:  { bg: '#f0fdf4', border: '#86efac', text: '#15803d', dot: '#16a34a' },
  red:    { bg: '#fef2f2', border: '#fca5a5', text: '#b91c1c', dot: '#dc2626' },
  amber:  { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', dot: '#d97706' },
  purple: { bg: '#faf5ff', border: '#c4b5fd', text: '#6d28d9', dot: '#7c3aed' },
  gray:   { bg: '#f9fafb', border: '#d1d5db', text: '#374151', dot: '#6b7280' },
}

function getColors(color) {
  return COLOR_MAP[color] || COLOR_MAP.blue
}

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000)
  if (diff < 60)   return 'À l\'instant'
  if (diff < 3600) return `Il y a ${Math.floor(diff/60)} min`
  if (diff < 86400)return `Il y a ${Math.floor(diff/3600)}h`
  return `Il y a ${Math.floor(diff/86400)}j`
}

// ── Toast (notification popup) ────────────────────────────────
function Toast({ notif, onClose }) {
  const navigate  = useNavigate()
  const c         = getColors(notif.color)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
  }, [])

  const handleClick = () => {
    if (notif.link) navigate(notif.link)
    onClose()
  }

  return (
    <div
      onClick={handleClick}
      style={{
        background:    c.bg,
        border:        `1px solid ${c.border}`,
        borderLeft:    `4px solid ${c.dot}`,
        borderRadius:  12,
        padding:       '12px 14px',
        display:       'flex',
        alignItems:    'flex-start',
        gap:           10,
        cursor:        notif.link ? 'pointer' : 'default',
        boxShadow:     '0 4px 20px rgba(0,0,0,.12)',
        transform:     visible ? 'translateX(0)' : 'translateX(120%)',
        opacity:       visible ? 1 : 0,
        transition:    'all .3s cubic-bezier(.34,1.56,.64,1)',
        maxWidth:      340,
        minWidth:      280,
        position:      'relative',
      }}
    >
      <span style={{ fontSize: 20, lineHeight: 1 }}>{notif.icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: c.text, margin: 0, lineHeight: 1.3 }}>
          {notif.title}
        </p>
        <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0', lineHeight: 1.4 }}>
          {notif.message}
        </p>
      </div>
      <button
        onClick={e => { e.stopPropagation(); onClose() }}
        style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 16, padding: 0, lineHeight: 1, flexShrink: 0 }}
      >×</button>
    </div>
  )
}

// ── Toast Container ───────────────────────────────────────────
export function ToastContainer() {
  const { toasts, removeToast } = useNotificationStore()

  return (
    <div style={{
      position: 'fixed',
      bottom:   24,
      right:    24,
      zIndex:   9999,
      display:  'flex',
      flexDirection: 'column',
      gap:      10,
      pointerEvents: toasts.length ? 'all' : 'none',
    }}>
      {toasts.map(t => (
        <Toast key={t.toastId} notif={t} onClose={() => removeToast(t.toastId)} />
      ))}
    </div>
  )
}

// ── Notification Item ─────────────────────────────────────────
function NotifItem({ notif, onRead, onDelete }) {
  const navigate = useNavigate()
  const c        = getColors(notif.color)

  const handleClick = () => {
    if (!notif.read) onRead(notif.id)
    if (notif.link) navigate(notif.link)
  }

  return (
    <div
      onClick={handleClick}
      style={{
        padding:       '11px 14px',
        display:       'flex',
        alignItems:    'flex-start',
        gap:           10,
        cursor:        notif.link ? 'pointer' : 'default',
        background:    notif.read ? 'transparent' : c.bg,
        borderBottom:  '1px solid #f1f5f9',
        transition:    'background .15s',
        position:      'relative',
      }}
      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
      onMouseLeave={e => e.currentTarget.style.background = notif.read ? 'transparent' : c.bg}
    >
      {/* Dot non lu */}
      {!notif.read && (
        <div style={{
          position: 'absolute', top: 14, left: 6,
          width: 6, height: 6, borderRadius: '50%',
          background: c.dot,
        }}/>
      )}

      <div style={{
        width: 34, height: 34, borderRadius: 10, flexShrink: 0,
        background: c.bg, border: `1px solid ${c.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16,
      }}>
        {notif.icon}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 12, fontWeight: notif.read ? 400 : 600, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>
          {notif.title}
        </p>
        <p style={{ fontSize: 11, color: '#64748b', margin: '2px 0 0', lineHeight: 1.4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {notif.message}
        </p>
        <p style={{ fontSize: 10, color: '#94a3b8', margin: '4px 0 0' }}>
          {timeAgo(notif.created_at)}
        </p>
      </div>

      <button
        onClick={e => { e.stopPropagation(); onDelete(notif.id) }}
        style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer', fontSize: 15, padding: '0 2px', lineHeight: 1, flexShrink: 0 }}
        onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
        onMouseLeave={e => e.currentTarget.style.color = '#cbd5e1'}
        title="Supprimer"
      >×</button>
    </div>
  )
}

// ── Notification Bell + Panel ─────────────────────────────────
export function NotificationBell() {
  const { notifications, unreadCount, loading, load, markRead, markAllRead, deleteNotif, deleteAll } = useNotificationStore()
  const [open, setOpen] = useState(false)
  const ref             = useRef(null)

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative' }}>

      {/* Bell button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: 36, height: 36, borderRadius: 10,
          background: open ? '#f1f5f9' : 'transparent',
          border: '1px solid transparent',
          cursor: 'pointer', fontSize: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative', transition: 'all .15s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#f1f5f9'}
        onMouseLeave={e => e.currentTarget.style.background = open ? '#f1f5f9' : 'transparent'}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: -4, right: -4,
            minWidth: 18, height: 18, borderRadius: 9,
            background: '#dc2626', color: '#fff',
            fontSize: 10, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '0 4px', border: '2px solid white',
            animation: 'pulse 2s infinite',
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div style={{
          position:   'absolute',
          top:        'calc(100% + 10px)',
          right:      0,
          width:      360,
          background: '#fff',
          border:     '1px solid #e2e8f0',
          borderRadius: 16,
          boxShadow:  '0 20px 60px rgba(0,0,0,.15), 0 4px 16px rgba(0,0,0,.08)',
          overflow:   'hidden',
          zIndex:     1000,
          animation:  'slideDown .2s cubic-bezier(.34,1.56,.64,1)',
        }}>

          {/* Header */}
          <div style={{
            padding:       '14px 16px',
            display:       'flex',
            alignItems:    'center',
            justifyContent:'space-between',
            borderBottom:  '1px solid #f1f5f9',
            background:    '#f8fafc',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Notifications</span>
              {unreadCount > 0 && (
                <span style={{ background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 99 }}>
                  {unreadCount}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  style={{ fontSize: 11, color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}
                >
                  Tout lire
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={deleteAll}
                  style={{ fontSize: 11, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  Effacer tout
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                Chargement...
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>🔕</div>
                <p style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>Aucune notification</p>
                <p style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>Vous êtes à jour !</p>
              </div>
            ) : (
              notifications.map(n => (
                <NotifItem
                  key={n.id}
                  notif={n}
                  onRead={markRead}
                  onDelete={deleteNotif}
                />
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid #f1f5f9', background: '#f8fafc', textAlign: 'center' }}>
              <button
                onClick={() => { setOpen(false) }}
                style={{ fontSize: 12, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Voir toutes les notifications
              </button>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px) scale(.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes pulse {
          0%,100% { transform: scale(1); }
          50%      { transform: scale(1.15); }
        }
      `}</style>
    </div>
  )
}