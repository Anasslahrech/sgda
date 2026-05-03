import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'

const LOG_LABELS = {
  demandes:  { label: 'Demandes',        icon: '📋' },
  commandes: { label: 'Bons de commande', icon: '📦' },
  paiements: { label: 'Paiements',        icon: '💰' },
  default:   { label: 'Système',          icon: '⚙️' },
}

const ACTION_CLS = {
  créée:    'badge-green',
  validée:  'badge-blue',
  rejetée:  'badge-red',
  modifiée: 'badge-amber',
  supprimée:'badge-red',
}

function getActionBadge(description) {
  const word = Object.keys(ACTION_CLS).find(k => description?.toLowerCase().includes(k))
  return word ? ACTION_CLS[word] : 'badge-gray'
}

export default function Audit() {
  const [logs,       setLogs]       = useState([])
  const [users,      setUsers]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [page,       setPage]       = useState(1)
  const [lastPage,   setLastPage]   = useState(1)
  const [total,      setTotal]      = useState(0)
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [filters,    setFilters]    = useState({
    search:     '',
    log_name:   '',
    causer_id:  '',
    date_debut: '',
    date_fin:   '',
  })

  const load = useCallback(async (p = 1) => {
    setLoading(true)
    try {
      const params = { page: p, ...filters }
      Object.keys(params).forEach(k => !params[k] && delete params[k])
      const { data } = await api.get('/admin/audit', { params })
      setLogs(data.data || [])
      setLastPage(data.last_page || 1)
      setTotal(data.total || 0)
      setPage(p)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { load(1) }, [load])

  useEffect(() => {
    api.get('/admin/users').then(r => setUsers(r.data.data || []))
  }, [])

  const f = k => e => setFilters(p => ({ ...p, [k]: e.target.value }))

  const resetFilters = () => {
    setFilters({ search: '', log_name: '', causer_id: '', date_debut: '', date_fin: '' })
  }

  const hasFilters = Object.values(filters).some(Boolean)

  const openDetail = log => { setSelected(log); setModal('detail') }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Journal d'audit</h1>
          <p>{total} action(s) enregistrée(s)</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="filter-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="search-wrap">
          <input
            className="search-inp"
            placeholder="Rechercher une action..."
            value={filters.search}
            onChange={f('search')}
          />
        </div>

        <select className="filter-sel" value={filters.log_name} onChange={f('log_name')}>
          <option value="">Tous les modules</option>
          {Object.entries(LOG_LABELS).filter(([k]) => k !== 'default').map(([k, v]) => (
            <option key={k} value={k}>{v.icon} {v.label}</option>
          ))}
        </select>

        <select className="filter-sel" value={filters.causer_id} onChange={f('causer_id')}>
          <option value="">Tous les utilisateurs</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>

        <input
          type="date"
          className="filter-sel"
          value={filters.date_debut}
          onChange={f('date_debut')}
          title="Date début"
        />
        <input
          type="date"
          className="filter-sel"
          value={filters.date_fin}
          onChange={f('date_fin')}
          title="Date fin"
        />

        {hasFilters && (
          <button className="btn-action ghost" onClick={resetFilters}>✕ Reset</button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-state">Chargement...</div>
      ) : (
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
                <th>Détail</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={7} className="empty-state">Aucun log trouvé</td></tr>
              ) : logs.map(log => {
                const mod = LOG_LABELS[log.log_name] || LOG_LABELS.default
                return (
                  <tr key={log.id}>
                    <td><span className="id-chip">{log.id}</span></td>
                    <td>
                      <span className="badge badge-gray">
                        {mod.icon} {mod.label}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getActionBadge(log.description)}`}>
                        {log.description}
                      </span>
                    </td>
                    <td>
                      {log.causer ? (
                        <div className="user-info">
                          <div className="avatar">{log.causer.name?.charAt(0).toUpperCase()}</div>
                          <strong>{log.causer.name}</strong>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Système</span>
                      )}
                    </td>
                    <td>
                      <code style={{ fontSize: 11 }}>
                        {log.properties?.ip || '—'}
                      </code>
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
                      <button className="ic-btn" title="Voir le détail" onClick={() => openDetail(log)}>
                        👁
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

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

      {/* Modal détail */}
      {modal === 'detail' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog">
            <div className="dialog-head">
              <h3>Détail du log #{selected.id}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Module',      (LOG_LABELS[selected.log_name] || LOG_LABELS.default).label],
                  ['Action',      selected.description],
                  ['Effectué par', selected.causer?.name || 'Système'],
                  ['IP',          selected.properties?.ip || '—'],
                  ['Date',        new Date(selected.created_at).toLocaleString('fr-FR')],
                ].map(([k, v]) => (
                  <div key={k} className="detail-row">
                    <span>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>

              {/* Propriétés JSON */}
              {selected.properties && Object.keys(selected.properties).length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8 }}>
                    DONNÉES ENREGISTRÉES
                  </p>
                  <pre style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                    padding: '12px',
                    fontSize: 12,
                    overflowX: 'auto',
                    color: '#334155',
                  }}>
                    {JSON.stringify(selected.properties, null, 2)}
                  </pre>
                </div>
              )}

              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}