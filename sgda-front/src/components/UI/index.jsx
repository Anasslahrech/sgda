import { useState, useEffect, useCallback } from 'react'

// ─── StatusBadge ───────────────────────────────────────────
export function StatusBadge({ statut }) {
  const map = {
    brouillon:  ['Brouillon',  'bg-gray-100 text-gray-600'],
    soumis:     ['Soumis',     'bg-blue-100 text-blue-700'],
    valide:     ['Validé',     'bg-green-100 text-green-700'],
    rejete:     ['Rejeté',     'bg-red-100 text-red-700'],
    en_cours:   ['En cours',   'bg-blue-100 text-blue-700'],
    livre:      ['Livré',      'bg-green-100 text-green-700'],
    annule:     ['Annulé',     'bg-gray-100 text-gray-500'],
    bloque:     ['Bloqué',     'bg-red-100 text-red-700'],
    debloque:   ['Débloqué',   'bg-amber-100 text-amber-700'],
    recu:       ['Reçu',       'bg-green-100 text-green-700'],
    en_attente: ['En attente', 'bg-amber-100 text-amber-700'],
    approuve:   ['Approuvé',   'bg-green-100 text-green-700'],
    payee:      ['Payée',      'bg-green-100 text-green-700'],
    en_retard:  ['En retard',  'bg-red-100 text-red-700'],
    encaisse:   ['Encaissé',   'bg-green-100 text-green-700'],
  }
  const [label, cls] = map[statut] ?? [statut, 'bg-gray-100 text-gray-500']
  return <span className={`inline-block px-2 py-0.5 text-xs rounded-full font-medium ${cls}`}>{label}</span>
}

// ─── DataTable ─────────────────────────────────────────────
export function DataTable({ columns, data, loading, emptyMessage = 'Aucune donnée' }) {
  if (loading) return (
    <div className="card p-8 text-center text-sm text-gray-400 animate-pulse">Chargement...</div>
  )
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              {columns.map(c => (
                <th key={c.key} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-gray-400">{emptyMessage}</td></tr>
            ) : data.map((row, i) => (
              <tr key={row.id ?? i} className="hover:bg-gray-50/50 transition-colors">
                {columns.map(c => (
                  <td key={c.key} className="px-4 py-3 text-gray-700 whitespace-nowrap">
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── StatCard ──────────────────────────────────────────────
const colorMap = {
  blue:   ['bg-blue-50',   'text-blue-600',   'text-blue-800'],
  green:  ['bg-green-50',  'text-green-600',  'text-green-800'],
  amber:  ['bg-amber-50',  'text-amber-600',  'text-amber-800'],
  red:    ['bg-red-50',    'text-red-600',    'text-red-800'],
  purple: ['bg-purple-50', 'text-purple-600', 'text-purple-800'],
  gray:   ['bg-gray-50',   'text-gray-500',   'text-gray-700'],
}

export function StatCard({ label, value, sub, color = 'blue' }) {
  const [bg, ic, val] = colorMap[color] ?? colorMap.blue
  return (
    <div className={`${bg} rounded-2xl p-5 flex flex-col gap-1`}>
      <p className={`text-xs font-medium ${ic} opacity-75`}>{label}</p>
      <p className={`text-3xl font-semibold ${val} leading-none`}>{value ?? '—'}</p>
      {sub && <p className={`text-xs ${ic} opacity-60 mt-1`}>{sub}</p>}
    </div>
  )
}

// ─── Modal ─────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, size = 'md' }) {
  if (!open) return null
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className={`bg-white rounded-2xl w-full ${sizes[size]} border border-gray-100 shadow-xl`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 text-lg">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

// ─── Form helpers ──────────────────────────────────────────
export function FormField({ label, error, required, children }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-medium text-gray-600 mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}

export function Input({ className = '', ...props }) {
  return <input {...props} className={`input-base ${className}`} />
}

export function Select({ children, className = '', ...props }) {
  return (
    <select {...props} className={`input-base bg-white ${className}`}>
      {children}
    </select>
  )
}

export function Textarea({ className = '', ...props }) {
  return <textarea rows={3} {...props} className={`input-base resize-none ${className}`} />
}

// ─── Button ────────────────────────────────────────────────
const btnVariants = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm',
  success: 'bg-green-600 text-white hover:bg-green-700 shadow-sm',
  danger:  'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  amber:   'bg-amber-500 text-white hover:bg-amber-600 shadow-sm',
  outline: 'border border-gray-200 text-gray-700 hover:bg-gray-50',
  ghost:   'text-gray-600 hover:bg-gray-100',
}

export function Button({ variant = 'primary', loading, className = '', children, ...props }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`px-4 py-2 text-sm rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${btnVariants[variant]} ${className}`}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          Chargement...
        </span>
      ) : children}
    </button>
  )
}

// ─── Pagination ────────────────────────────────────────────
export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <div className="flex items-center justify-between text-sm text-gray-500 mt-4 px-1">
      <span className="text-xs">{meta.total} résultat(s) — page {meta.current_page}/{meta.last_page}</span>
      <div className="flex gap-2">
        <Button variant="outline" className="py-1 text-xs" onClick={() => onPageChange(meta.current_page - 1)} disabled={meta.current_page === 1}>← Préc.</Button>
        <Button variant="outline" className="py-1 text-xs" onClick={() => onPageChange(meta.current_page + 1)} disabled={meta.current_page === meta.last_page}>Suiv. →</Button>
      </div>
    </div>
  )
}

// ─── Alert ─────────────────────────────────────────────────
export function Alert({ type = 'error', message }) {
  if (!message) return null
  const styles = {
    error:   'bg-red-50 border-red-100 text-red-700',
    success: 'bg-green-50 border-green-100 text-green-700',
    warning: 'bg-amber-50 border-amber-100 text-amber-700',
  }
  return <div className={`mb-4 p-3 rounded-xl border text-sm ${styles[type]}`}>{message}</div>
}

// ─── PageHeader ────────────────────────────────────────────
export function PageHeader({ title, description, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

// ─── useApi hook ───────────────────────────────────────────
export function useApi(fn, deps = []) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const run = useCallback(async (...args) => {
    setLoading(true); setError(null)
    try {
      const res = await fn(...args)
      setData(res.data)
      return res.data
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur')
      throw e
    } finally { setLoading(false) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => { run() }, [run])
  return { data, loading, error, reload: run }
}

// ─── ConfirmDialog ─────────────────────────────────────────
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirmer', variant = 'danger' }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-gray-600 mb-5">{message}</p>
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onClose}>Annuler</Button>
        <Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

// ─── ExportImport ──────────────────────────────────────────
// Re-export depuis son propre fichier pour centraliser les imports UI
export { default as ExportImport } from './ExportImport'