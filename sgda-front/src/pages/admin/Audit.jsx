import { useState, useEffect, useCallback, useRef } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import api from '../../api/axios'

// ── Constantes ────────────────────────────────────────────────────────────────

const LOG_LABELS = {
  demandes:  { label: 'Demandes',         color: '#639922' },
  commandes: { label: 'Bons de commande', color: '#378ADD' },
  paiements: { label: 'Paiements',        color: '#BA7517' },
  default:   { label: 'Système',          color: '#888780' },
}

const ACTION_PATTERNS = [
  { key: 'creees',     pattern: /créé|créée|ajout/i,  label: 'Créées',     color: '#639922', cls: 'badge-green' },
  { key: 'validees',   pattern: /valid/i,              label: 'Validées',   color: '#378ADD', cls: 'badge-blue'  },
  { key: 'rejetees',   pattern: /rejet/i,              label: 'Rejetées',   color: '#E24B4A', cls: 'badge-red'   },
  { key: 'modifiees',  pattern: /modifi|mis à jour/i,  label: 'Modifiées',  color: '#BA7517', cls: 'badge-amber' },
  { key: 'supprimees', pattern: /supprim/i,            label: 'Supprimées', color: '#E24B4A', cls: 'badge-red'   },
]

function getAction(desc = '') {
  return ACTION_PATTERNS.find(({ pattern }) => pattern.test(desc))
    || { label: 'Autre', color: '#888780', cls: 'badge-gray' }
}

// ── Sous-composants ───────────────────────────────────────────────────────────

function MetricCard({ label, value, sub, color }) {
  return (
    <div style={{
      background: 'var(--bg-2)', borderRadius: 8,
      padding: '1rem', flex: 1, minWidth: 120,
    }}>
      <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: color || 'var(--text-1)' }}>
        {value ?? '—'}
      </div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{sub}</div>}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--bg-1)', border: '0.5px solid var(--border-1)',
      borderRadius: 8, padding: '8px 12px', fontSize: 12,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>{p.name} : {p.value}</div>
      ))}
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────────────────────

export default function Audit() {
  const [logs,      setLogs]      = useState([])
  const [users,     setUsers]     = useState([])
  const [stats,     setStats]     = useState(null)   // ← données du dashboard (serveur)
  const [loading,   setLoading]   = useState(true)
  const [exporting, setExporting] = useState(false)
  const [view,      setView]      = useState('dashboard') // 'dashboard' | 'table'
  const [page,      setPage]      = useState(1)
  const [lastPage,  setLastPage]  = useState(1)
  const [total,     setTotal]     = useState(0)
  const [modal,     setModal]     = useState(null)
  const [selected,  setSelected]  = useState(null)
  const [filters,   setFilters]   = useState({
    search: '', log_name: '', causer_id: '', date_debut: '', date_fin: '',
  })

  const filtersRef   = useRef(filters)
  filtersRef.current = filters

  // ── Chargement de la liste paginée (vue Table) ─────────────────────────────

  const load = useCallback(async (p = 1) => {
    setLoading(true)
    try {
      const params = { page: p, per_page: 20, ...filtersRef.current }
      Object.keys(params).forEach(k => !params[k] && delete params[k])
      const { data } = await api.get('/admin/audit', { params })
      setLogs(data.data     || [])
      setLastPage(data.last_page || 1)
      setTotal(data.total   || 0)
      setPage(p)
    } finally {
      setLoading(false)
    }
  }, [])

  // ── Chargement des statistiques globales (vue Dashboard) ──────────────────

  const loadStats = useCallback(async () => {
    try {
      const params = { ...filtersRef.current }
      Object.keys(params).forEach(k => !params[k] && delete params[k])
      const { data } = await api.get('/admin/audit/stats', { params })
      setStats(data)
      setTotal(data.total || 0)
    } catch {
      // silencieux — le tableau de bord affichera des tirets
    }
  }, [])

  // ── Déclenchement unique à chaque changement de filtre ────────────────────

  const searchTimer = useRef(null)

  useEffect(() => {
    clearTimeout(searchTimer.current)
    const delay = filters.search ? 400 : 0
    searchTimer.current = setTimeout(() => {
      load(1)
      loadStats()
    }, delay)
    return () => clearTimeout(searchTimer.current)
  }, [filters, load, loadStats])

  // ── Chargement de la liste d'utilisateurs pour le filtre ──────────────────

  useEffect(() => {
    api.get('/admin/users', { params: { per_page: 999 } })
      .then(r => setUsers(r.data.data || []))
  }, [])

  // ── Helpers filtres ───────────────────────────────────────────────────────

  const f          = k => e => setFilters(p => ({ ...p, [k]: e.target.value }))
  const resetFilters = () =>
    setFilters({ search: '', log_name: '', causer_id: '', date_debut: '', date_fin: '' })
  const hasFilters = Object.values(filters).some(Boolean)

  // ── Export ────────────────────────────────────────────────────────────────

  const handleExport = async (format = 'xlsx') => {
    setExporting(true)
    try {
      const params = { format, ...filtersRef.current }
      Object.keys(params).forEach(k => !params[k] && delete params[k])
      const response = await api.get('/admin/audit/export', {
        params,
        responseType: 'blob',
      })
      const ext  = format === 'csv' ? 'csv' : 'xlsx'
      const url  = URL.createObjectURL(response.data)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.${ext}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toastError("Erreur export", "Erreur lors de l'export.")
    } finally {
      setExporting(false)
    }
  }

  // ── Données graphiques dérivées des stats serveur ─────────────────────────

  const moduleStats = Object.entries(LOG_LABELS)
    .filter(([k]) => k !== 'default')
    .map(([key, meta]) => ({
      name:  meta.label,
      count: stats?.module_stats?.[key] ?? 0,
      color: meta.color,
    }))

  const actionStats = ACTION_PATTERNS
    .map(ap => ({
      name:  ap.label,
      count: stats?.action_stats?.[ap.key] ?? 0,
      color: ap.color,
    }))
    .filter(a => a.count > 0)

  const timelineStats = stats?.timeline ?? []

  // ── Rendu ─────────────────────────────────────────────────────────────────

  return (
    <div className="crud-page">

      {/* En-tête */}
      <div className="crud-header">
        <div>
          <h1>Journal d'audit</h1>
          <p>{total} action(s) enregistrée(s)</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn-action ${view === 'dashboard' ? 'primary' : 'ghost'}`}
            onClick={() => setView('dashboard')}
          >
            📊 Dashboard
          </button>
          <button
            className={`btn-action ${view === 'table' ? 'primary' : 'ghost'}`}
            onClick={() => setView('table')}
          >
            📋 Journal
          </button>

          {/* Boutons export */}
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="btn-action ghost"
              onClick={() => handleExport('xlsx')}
              disabled={exporting}
              title="Exporter en Excel"
            >
              {exporting ? '⏳' : '⬇'} Excel
            </button>
            <button
              className="btn-action ghost"
              onClick={() => handleExport('csv')}
              disabled={exporting}
              title="Exporter en CSV"
            >
              {exporting ? '⏳' : '⬇'} CSV
            </button>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="filter-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="search-wrap">
          <input
            className="search-inp"
            placeholder="Rechercher..."
            value={filters.search}
            onChange={f('search')}
          />
        </div>
        <select className="filter-sel" value={filters.log_name} onChange={f('log_name')}>
          <option value="">Tous les modules</option>
          {Object.entries(LOG_LABELS)
            .filter(([k]) => k !== 'default')
            .map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
        </select>
        <select className="filter-sel" value={filters.causer_id} onChange={f('causer_id')}>
          <option value="">Tous les utilisateurs</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <input
          type="date" className="filter-sel"
          value={filters.date_debut} onChange={f('date_debut')}
          title="Date début"
        />
        <input
          type="date" className="filter-sel"
          value={filters.date_fin} onChange={f('date_fin')}
          title="Date fin"
        />
        {hasFilters && (
          <button className="btn-action ghost" onClick={resetFilters}>✕ Reset</button>
        )}
      </div>

      {/* Contenu principal */}
      {loading ? (
        <div className="loading-state">Chargement...</div>
      ) : view === 'dashboard' ? (

        /* ─── VUE DASHBOARD ─── */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>

          {/* Métriques — chiffres réels depuis le serveur */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <MetricCard
              label="Total actions"
              value={stats?.total}
              sub="toutes périodes"
            />
            <MetricCard
              label="Validations"
              value={stats?.validations}
              sub="approuvées"
              color="#3B6D11"
            />
            <MetricCard
              label="Rejets"
              value={stats?.rejets}
              sub="rejetées"
              color="#A32D2D"
            />
            <MetricCard
              label="Utilisateurs actifs"
              value={stats?.unique_users}
              sub="ont agi"
              color="#185FA5"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

            {/* Barres par module */}
            <div style={{
              background: 'var(--bg-1)', border: '0.5px solid var(--border-1)',
              borderRadius: 12, padding: '1.25rem',
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)', marginBottom: 16 }}>
                Actions par module
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={moduleStats} barSize={28}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(128,128,128,0.1)"
                    vertical={false}
                  />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Actions" radius={[6, 6, 0, 0]}>
                    {moduleStats.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Donut par type d'action */}
            <div style={{
              background: 'var(--bg-1)', border: '0.5px solid var(--border-1)',
              borderRadius: 12, padding: '1.25rem',
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)', marginBottom: 8 }}>
                Types d'actions
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {actionStats.map(a => (
                  <span key={a.name} style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    fontSize: 11, color: 'var(--text-2)',
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: a.color }} />
                    {a.name} ({a.count})
                  </span>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie
                    data={actionStats} dataKey="count" nameKey="name"
                    cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2}
                  >
                    {actionStats.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Timeline */}
          <div style={{
            background: 'var(--bg-1)', border: '0.5px solid var(--border-1)',
            borderRadius: 12, padding: '1.25rem',
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)', marginBottom: 16 }}>
              Activité — 7 derniers jours
            </div>
            <ResponsiveContainer width="100%" height={130}>
              <LineChart data={timelineStats}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(128,128,128,0.1)"
                  vertical={false}
                />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone" dataKey="count" name="Actions"
                  stroke="#378ADD" strokeWidth={2}
                  dot={{ r: 4, fill: '#378ADD' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Feed activité récente — utilise les logs paginés */}
          <div style={{
            background: 'var(--bg-1)', border: '0.5px solid var(--border-1)',
            borderRadius: 12, padding: '1.25rem',
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)', marginBottom: 12 }}>
              Activité récente
            </div>
            {logs.length === 0 && (
              <div style={{ color: 'var(--text-3)', fontSize: 13 }}>Aucune activité.</div>
            )}
            {logs.slice(0, 8).map(log => {
              const act = getAction(log.description)
              const mod = LOG_LABELS[log.log_name] || LOG_LABELS.default
              return (
                <div
                  key={log.id}
                  onClick={() => { setSelected(log); setModal('detail') }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 0', borderBottom: '0.5px solid var(--border-1)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%',
                    background: mod.color + '22', color: mod.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, fontWeight: 600, flexShrink: 0,
                  }}>
                    {log.causer?.name?.charAt(0)?.toUpperCase() || 'S'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }}>
                      {log.description}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>
                      {log.causer?.name || 'Système'} · {mod.label}
                    </div>
                  </div>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
                    background: act.color + '22', color: act.color, flexShrink: 0,
                  }}>
                    {act.label}
                  </span>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', flexShrink: 0 }}>
                    {new Date(log.created_at).toLocaleTimeString('fr-FR', {
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      ) : (

        /* ─── VUE TABLE ─── */
        <>
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Module</th>
                  <th>Action</th>
                  <th>Effectué par</th>
                  <th>IP</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0
                  ? <tr><td colSpan={7} className="empty-state">Aucun log trouvé</td></tr>
                  : logs.map(log => {
                    const mod = LOG_LABELS[log.log_name] || LOG_LABELS.default
                    const act = getAction(log.description)
                    return (
                      <tr key={log.id}>
                        <td><span className="id-chip">{log.id}</span></td>
                        <td><span className="badge badge-gray">{mod.label}</span></td>
                        <td><span className={`badge ${act.cls}`}>{log.description}</span></td>
                        <td>
                          {log.causer
                            ? (
                              <div className="user-info">
                                <div className="avatar">
                                  {log.causer.name?.charAt(0).toUpperCase()}
                                </div>
                                <strong>{log.causer.name}</strong>
                              </div>
                            )
                            : <span style={{ color: '#94a3b8' }}>Système</span>}
                        </td>
                        <td>
                          <code style={{ fontSize: 11 }}>{log.properties?.ip || '—'}</code>
                        </td>
                        <td>
                          <div style={{ fontSize: 12 }}>
                            {new Date(log.created_at).toLocaleDateString('fr-FR')}
                          </div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>
                            {new Date(log.created_at).toLocaleTimeString('fr-FR')}
                          </div>
                        </td>
                        <td>
                          <button
                            className="ic-btn"
                            onClick={() => { setSelected(log); setModal('detail') }}
                          >
                            👁
                          </button>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {lastPage > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
              <button
                className="btn-action ghost"
                disabled={page === 1}
                onClick={() => load(page - 1)}
              >
                ← Précédent
              </button>
              <span style={{ lineHeight: '34px', fontSize: 13, color: '#64748b' }}>
                Page {page} / {lastPage}
              </span>
              <button
                className="btn-action ghost"
                disabled={page === lastPage}
                onClick={() => load(page + 1)}
              >
                Suivant →
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal détail */}
      {modal === 'detail' && selected && (
        <div
          className="overlay"
          onClick={e => e.target === e.currentTarget && setModal(null)}
        >
          <div className="dialog">
            <div className="dialog-head">
              <h3>Détail log #{selected.id}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Module',       (LOG_LABELS[selected.log_name] || LOG_LABELS.default).label],
                  ['Action',       selected.description],
                  ['Effectué par', selected.causer?.name || 'Système'],
                  ['IP',           selected.properties?.ip || '—'],
                  ['Date',         new Date(selected.created_at).toLocaleString('fr-FR')],
                ].map(([k, v]) => (
                  <div key={k} className="detail-row">
                    <span>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>

              {selected.properties && Object.keys(selected.properties).length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8 }}>
                    DONNÉES
                  </p>
                  <pre style={{
                    background: '#f8fafc', border: '1px solid #e2e8f0',
                    borderRadius: 8, padding: 12, fontSize: 12,
                    overflowX: 'auto', color: '#334155',
                    maxHeight: 300, overflowY: 'auto',
                  }}>
                    {JSON.stringify(selected.properties, null, 2)}
                  </pre>
                </div>
              )}

              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
