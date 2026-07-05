// src/components/UI/Toast.jsx
import { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react'

// ── Context ───────────────────────────────────────────────────
const ToastContext = createContext(null)

// ── Hook ──────────────────────────────────────────────────────
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}

// ── Types de toast ────────────────────────────────────────────
const TOAST_CONFIG = {
  success: {
    bg:      '#f0fdf4',
    border:  '#bbf7d0',
    color:   '#15803d',
    bar:     '#16a34a',
    icon:    '✅',
  },
  error: {
    bg:      '#fef2f2',
    border:  '#fecaca',
    color:   '#b91c1c',
    bar:     '#dc2626',
    icon:    '❌',
  },
  warning: {
    bg:      '#fffbeb',
    border:  '#fde68a',
    color:   '#92400e',
    bar:     '#d97706',
    icon:    '⚠️',
  },
  info: {
    bg:      '#eff6ff',
    border:  '#bfdbfe',
    color:   '#1d4ed8',
    bar:     '#2563eb',
    icon:    'ℹ️',
  },
}

// ── Composant Toast individuel ────────────────────────────────
function ToastItem({ toast, onRemove }) {
  const [visible, setVisible]   = useState(false)
  const [leaving, setLeaving]   = useState(false)
  const [progress, setProgress] = useState(100)
  const intervalRef = useRef(null)
  const cfg = TOAST_CONFIG[toast.type] ?? TOAST_CONFIG.info

  // Apparition
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
  }, [])

  // Disparition
  const dismiss = useCallback(() => {
    setLeaving(true)
    clearInterval(intervalRef.current)
    setTimeout(() => onRemove(toast.id), 320)
  }, [toast.id, onRemove])

  // Progress bar + auto-dismiss
  useEffect(() => {
    if (!toast.duration) return
    const start    = Date.now()
    const duration = toast.duration
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - start
      const pct     = Math.max(0, 100 - (elapsed / duration) * 100)
      setProgress(pct)
      if (pct <= 0) dismiss()
    }, 30)
    return () => clearInterval(intervalRef.current)
  }, [toast.duration, dismiss])

  return (
    <div
      style={{
        position:      'relative',
        display:       'flex',
        alignItems:    'flex-start',
        gap:           12,
        padding:       '14px 16px',
        background:    cfg.bg,
        border:        `1px solid ${cfg.border}`,
        borderLeft:    `4px solid ${cfg.bar}`,
        borderRadius:  12,
        boxShadow:     '0 8px 24px rgba(0,0,0,.12), 0 2px 8px rgba(0,0,0,.06)',
        minWidth:      320,
        maxWidth:      440,
        overflow:      'hidden',
        transform:     visible && !leaving ? 'translateX(0) scale(1)' : 'translateX(120%) scale(.95)',
        opacity:       visible && !leaving ? 1 : 0,
        transition:    'transform .32s cubic-bezier(.34,1.56,.64,1), opacity .32s ease',
        cursor:        'pointer',
      }}
      onClick={dismiss}
    >
      {/* Icône */}
      <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{cfg.icon}</span>

      {/* Contenu */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {toast.title && (
          <p style={{
            fontSize: 13, fontWeight: 700, color: cfg.color,
            margin: 0, marginBottom: toast.message ? 3 : 0,
            letterSpacing: '-.01em',
          }}>
            {toast.title}
          </p>
        )}
        {toast.message && (
          <p style={{
            fontSize: 12, color: cfg.color, margin: 0,
            opacity: 0.85, lineHeight: 1.5,
          }}>
            {toast.message}
          </p>
        )}
      </div>

      {/* Bouton fermer */}
      <button
        onClick={e => { e.stopPropagation(); dismiss() }}
        style={{
          border: 'none', background: 'none', cursor: 'pointer',
          color: cfg.color, opacity: 0.5, fontSize: 16, padding: 0,
          lineHeight: 1, flexShrink: 0, marginTop: -1,
          transition: 'opacity .15s',
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
        onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}
      >
        ✕
      </button>

      {/* Barre de progression */}
      {toast.duration && (
        <div style={{
          position:     'absolute',
          bottom:       0, left:     0,
          height:       3,
          width:        `${progress}%`,
          background:   cfg.bar,
          borderRadius: '0 0 0 8px',
          transition:   'width .03s linear',
          opacity:      0.6,
        }} />
      )}
    </div>
  )
}

// ── Container des toasts ──────────────────────────────────────
function ToastContainer({ toasts, removeToast }) {
  return (
    <div style={{
      position:       'fixed',
      top:            20,
      right:          20,
      zIndex:         9999,
      display:        'flex',
      flexDirection:  'column',
      gap:            10,
      pointerEvents:  'none',
    }}>
      {toasts.map(t => (
        <div key={t.id} style={{ pointerEvents: 'auto' }}>
          <ToastItem toast={t} onRemove={removeToast} />
        </div>
      ))}
    </div>
  )
}

// ── Modal de confirmation ─────────────────────────────────────
function ConfirmModal({ confirm, onResolve }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
  }, [])

  const handle = (result) => {
    setVisible(false)
    setTimeout(() => onResolve(result), 200)
  }

  if (!confirm) return null

  return (
    <div style={{
      position:        'fixed',
      inset:           0,
      background:      'rgba(15,23,42,.5)',
      backdropFilter:  'blur(6px)',
      display:         'flex',
      alignItems:      'center',
      justifyContent:  'center',
      zIndex:          9998,
      opacity:         visible ? 1 : 0,
      transition:      'opacity .2s',
    }}>
      <div style={{
        background:    '#fff',
        borderRadius:  16,
        padding:       28,
        width:         400,
        boxShadow:     '0 20px 60px rgba(0,0,0,.2)',
        border:        '1px solid #e5e7eb',
        transform:     visible ? 'scale(1) translateY(0)' : 'scale(.92) translateY(16px)',
        transition:    'transform .25s cubic-bezier(.34,1.56,.64,1)',
        display:       'flex',
        flexDirection: 'column',
        gap:           16,
      }}>
        {/* Icon */}
        <div style={{ textAlign: 'center', fontSize: 40 }}>
          {confirm.icon ?? '❓'}
        </div>

        {/* Titre */}
        {confirm.title && (
          <h3 style={{
            fontSize: 16, fontWeight: 700, color: '#0f172a',
            margin: 0, textAlign: 'center', letterSpacing: '-.02em',
          }}>
            {confirm.title}
          </h3>
        )}

        {/* Message */}
        {confirm.message && (
          <p style={{
            fontSize: 13, color: '#6b7280', margin: 0,
            textAlign: 'center', lineHeight: 1.6,
          }}>
            {confirm.message}
          </p>
        )}

        {/* Boutons */}
        <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
          <button
            onClick={() => handle(false)}
            style={{
              flex: 1, padding: '10px 0', borderRadius: 8,
              border: '1.5px solid #e5e7eb', background: '#f9fafb',
              fontSize: 13, fontWeight: 600, cursor: 'pointer',
              color: '#374151', transition: 'all .15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#f3f4f6'}
            onMouseLeave={e => e.currentTarget.style.background = '#f9fafb'}
          >
            {confirm.cancelLabel ?? 'Annuler'}
          </button>
          <button
            onClick={() => handle(true)}
            style={{
              flex: 1, padding: '10px 0', borderRadius: 8,
              border: 'none',
              background: confirm.danger ? '#dc2626' : '#16a34a',
              fontSize: 13, fontWeight: 700, cursor: 'pointer',
              color: '#fff', transition: 'all .15s',
              boxShadow: confirm.danger
                ? '0 4px 14px rgba(220,38,38,.35)'
                : '0 4px 14px rgba(22,163,74,.35)',
            }}
            onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={e => e.currentTarget.style.opacity = '1'}
          >
            {confirm.confirmLabel ?? 'Confirmer'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Provider ──────────────────────────────────────────────────
let _id = 0

export function ToastProvider({ children }) {
  const [toasts,  setToasts]  = useState([])
  const [confirm, setConfirm] = useState(null)
  const resolveRef = useRef(null)

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const toast = useCallback((type, title, message, duration = 4000) => {
    const id = ++_id
    setToasts(prev => [...prev, { id, type, title, message, duration }])
    return id
  }, [])

  const success = useCallback((title, message, duration) =>
    toast('success', title, message, duration), [toast])

  const error = useCallback((title, message, duration) =>
    toast('error', title, message, duration), [toast])

  const warning = useCallback((title, message, duration) =>
    toast('warning', title, message, duration), [toast])

  const info = useCallback((title, message, duration) =>
    toast('info', title, message, duration), [toast])

  // Confirmation async
  const confirmDialog = useCallback((options) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve
      setConfirm(options)
    })
  }, [])

  const handleConfirmResolve = useCallback((result) => {
    setConfirm(null)
    resolveRef.current?.(result)
  }, [])

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info, confirm: confirmDialog }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal confirm={confirm} onResolve={handleConfirmResolve} />
    </ToastContext.Provider>
  )
}