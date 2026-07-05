// src/pages/chef_chantier/AffectationChantier.jsx
import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'

// ── Helpers ────────────────────────────────────────────────────
const formatDate = (val) => {
  if (!val) return '—'
  try {
    return new Date(val).toLocaleDateString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    })
  } catch { return val }
}

// ── Statut config ──────────────────────────────────────────────
const STATUT_CFG = {
  en_cours:  { label: 'En cours',  bg: '#dcfce7', color: '#15803d' },
  suspendu:  { label: 'Suspendu',  bg: '#fef9c3', color: '#a16207' },
  termine:   { label: 'Terminé',   bg: '#f1f5f9', color: '#475569' },
}

function StatutBadge({ statut }) {
  const s = STATUT_CFG[statut] ?? { label: statut, bg: '#f3f4f6', color: '#6b7280' }
  return (
    <span style={{
      fontSize: 10, fontWeight: 700,
      padding: '3px 10px', borderRadius: 99,
      background: s.bg, color: s.color,
    }}>{s.label}</span>
  )
}

// ── Modal détail chantier ──────────────────────────────────────
function ModalDetailChantier({ chantier, onClose }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: '#fff', borderRadius: 14, padding: 28, width: 480,
        boxShadow: '0 20px 60px rgba(0,0,0,.2)',
        display: 'flex', flexDirection: 'column', gap: 10,
        maxHeight: '85vh', overflow: 'auto',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            🏗️ {chantier.nom}
          </h2>
          <button onClick={onClose} style={{
            border: 'none', background: 'none', fontSize: 20, cursor: 'pointer', color: '#9ca3af',
          }}>✕</button>
        </div>

        <StatutBadge statut={chantier.statut} />

        {/* Infos */}
        {[
          ['Code',         chantier.code || '—'],
          ['Localisation', chantier.localisation || '—'],
          ['Date début',   formatDate(chantier.date_debut)],
          ['Date fin',     formatDate(chantier.date_fin)],
          ['Statut',       STATUT_CFG[chantier.statut]?.label ?? chantier.statut],
        ].map(([l, v]) => (
          <div key={l} style={{
            display: 'flex', justifyContent: 'space-between',
            padding: '6px 0', borderBottom: '1px solid #f3f4f6', fontSize: 13,
          }}>
            <span style={{ color: '#6b7280', flexShrink: 0 }}>{l}</span>
            <span style={{ fontWeight: 600, color: '#111827', textAlign: 'right' }}>{v}</span>
          </div>
        ))}

        {/* Progression date */}
        {chantier.date_debut && chantier.date_fin && (() => {
          const debut = new Date(chantier.date_debut)
          const fin   = new Date(chantier.date_fin)
          const now   = new Date()
          const total = fin - debut
          const ecoule = Math.min(Math.max(now - debut, 0), total)
          const pct   = total > 0 ? Math.round(ecoule / total * 100) : 0
          const reste = Math.max(0, Math.ceil((fin - now) / 86400000))
          return (
            <div style={{ marginTop: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                <span style={{ color: '#6b7280', fontWeight: 600 }}>Progression temporelle</span>
                <span style={{ fontWeight: 700, color: pct >= 100 ? '#15803d' : '#1d4ed8' }}>
                  {pct}% · {reste > 0 ? `${reste} j restants` : 'Délai dépassé'}
                </span>
              </div>
              <div style={{ height: 8, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${pct}%`,
                  background: pct >= 100 ? '#16a34a' : pct >= 75 ? '#f59e0b' : '#2563eb',
                  borderRadius: 4,
                  transition: 'width .4s ease',
                }} />
              </div>
            </div>
          )
        })()}

        <button onClick={onClose} style={{
          marginTop: 8, padding: '8px 20px', borderRadius: 8,
          border: '1px solid #e5e7eb', background: '#f9fafb',
          fontSize: 13, cursor: 'pointer', alignSelf: 'flex-end',
        }}>Fermer</button>
      </div>
    </div>
  )
}

// ── Page principale ────────────────────────────────────────────
export default function ChefChantierAffectation() {
  const [chantiers, setChantiers] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [filterSt,  setFilterSt]  = useState('tous')
  const [detail,    setDetail]    = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    // Charger TOUS les chantiers (le chef voit ceux qui lui sont affectés
    // + les actifs disponibles — l'admin gère l'affectation côté backend)
    api.get('/chantiers/actifs')
      .then(r => setChantiers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  // KPIs
  const enCours  = chantiers.filter(c => c.statut === 'en_cours').length
  const termines = chantiers.filter(c => c.statut === 'termine').length
  const suspendus= chantiers.filter(c => c.statut === 'suspendu').length

  // Filtrage — les chantiers terminés sont visibles mais grisés
  const filtered = chantiers.filter(c => {
    const q = search.toLowerCase()
    const matchQ  = !q || c.nom.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || (c.localisation ?? '').toLowerCase().includes(q)
    const matchSt = filterSt === 'tous' || c.statut === filterSt
    return matchQ && matchSt
  })

  // Séparation actifs / terminés dans la vue par défaut
  const actifs   = filtered.filter(c => c.statut !== 'termine')
  const terminesL= filtered.filter(c => c.statut === 'termine')

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* ── En-tête ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Mes chantiers affectés
          </h1>
          <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
            Vue de vos chantiers actifs et historique
          </p>
        </div>
        <button onClick={load} style={{
          padding: '6px 14px', borderRadius: 8, border: '1px solid #bbf7d0',
          background: '#f0fdf4', color: '#166534', fontSize: 12, cursor: 'pointer',
        }}>↻ Actualiser</button>
      </div>

      {/* ── KPIs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, flexShrink: 0 }}>
        {[
          { label: 'Total',     value: chantiers.length, bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
          { label: 'En cours',  value: enCours,          bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
          { label: 'Suspendus', value: suspendus,        bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
          { label: 'Terminés',  value: termines,         bg: '#f1f5f9', color: '#475569', border: '#e2e8f0' },
        ].map(k => (
          <div key={k.label} style={{
            background: k.bg, borderRadius: 10, padding: '10px 14px',
            border: `1px solid ${k.border}`,
          }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: k.color, textTransform: 'uppercase', letterSpacing: '.06em' }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: k.color, lineHeight: 1.2 }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* ── Filtres ── */}
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher par nom, code ou localisation…"
          style={{
            flex: 1, border: '1px solid #d1fae5', borderRadius: 8,
            padding: '7px 12px', fontSize: 13, outline: 'none', background: '#f9fafb',
          }}
        />
        <select
          value={filterSt}
          onChange={e => setFilterSt(e.target.value)}
          style={{
            border: '1px solid #d1fae5', borderRadius: 8,
            padding: '7px 12px', fontSize: 13, background: '#f9fafb', cursor: 'pointer',
          }}
        >
          <option value="tous">Tous les statuts</option>
          <option value="en_cours">En cours</option>
          <option value="suspendu">Suspendus</option>
          <option value="termine">Terminés</option>
        </select>
      </div>

      {/* ── Contenu ── */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
            Chargement…
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', gap: 8 }}>
            <span style={{ fontSize: 40 }}>🏗️</span>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>Aucun chantier trouvé</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* ── Chantiers actifs ── */}
            {actifs.length > 0 && (
              <div>
                {filterSt === 'tous' && (
                  <div style={{
                    fontSize: 11, fontWeight: 700, color: '#15803d',
                    textTransform: 'uppercase', letterSpacing: '.08em',
                    marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <div style={{ width: 8, height: 8, borderRadius: 99, background: '#16a34a' }} />
                    Chantiers actifs ({actifs.length})
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                  {actifs.map(c => (
                    <ChantierCard key={c.id} chantier={c} onDetail={() => setDetail(c)} />
                  ))}
                </div>
              </div>
            )}

            {/* ── Chantiers terminés (section séparée, grisée) ── */}
            {filterSt === 'tous' && terminesL.length > 0 && (
              <div>
                <div style={{
                  fontSize: 11, fontWeight: 700, color: '#9ca3af',
                  textTransform: 'uppercase', letterSpacing: '.08em',
                  marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: 99, background: '#9ca3af' }} />
                  Chantiers terminés ({terminesL.length})
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10, opacity: 0.6 }}>
                  {terminesL.map(c => (
                    <ChantierCard key={c.id} chantier={c} onDetail={() => setDetail(c)} termine />
                  ))}
                </div>
              </div>
            )}

            {/* Cas filtre "termine" actif */}
            {filterSt === 'termine' && terminesL.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                {terminesL.map(c => (
                  <ChantierCard key={c.id} chantier={c} onDetail={() => setDetail(c)} termine />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Modal ── */}
      {detail && (
        <ModalDetailChantier chantier={detail} onClose={() => setDetail(null)} />
      )}
    </div>
  )
}

// ── Card chantier ──────────────────────────────────────────────
function ChantierCard({ chantier: c, onDetail, termine = false }) {
  // Progression temporelle
  const progression = (() => {
    if (!c.date_debut || !c.date_fin) return null
    const debut = new Date(c.date_debut)
    const fin   = new Date(c.date_fin)
    const now   = new Date()
    const total = fin - debut
    if (total <= 0) return null
    const ecoule = Math.min(Math.max(now - debut, 0), total)
    const pct    = Math.round(ecoule / total * 100)
    const reste  = Math.max(0, Math.ceil((fin - now) / 86400000))
    return { pct, reste }
  })()

  const topColor = {
    en_cours:  '#16a34a',
    suspendu:  '#d97706',
    termine:   '#94a3b8',
  }[c.statut] ?? '#6b7280'

  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e5e7eb',
      borderTop: `3px solid ${topColor}`,
      borderRadius: 12,
      padding: '14px 16px',
      display: 'flex', flexDirection: 'column', gap: 8,
      cursor: 'pointer',
      transition: 'box-shadow .15s',
    }}
      onClick={onDetail}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.08)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {c.nom}
          </div>
          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
            <code style={{ fontSize: 10, background: '#f3f4f6', padding: '1px 5px', borderRadius: 4 }}>{c.code}</code>
            {c.localisation && <span style={{ marginLeft: 6 }}>📍 {c.localisation}</span>}
          </div>
        </div>
        <StatutBadge statut={c.statut} />
      </div>

      {/* Dates */}
      <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#6b7280' }}>
        {c.date_debut && (
          <span>🗓 Début : <strong style={{ color: '#374151' }}>{formatDate(c.date_debut)}</strong></span>
        )}
        {c.date_fin && (
          <span>⏳ Fin : <strong style={{ color: '#374151' }}>{formatDate(c.date_fin)}</strong></span>
        )}
      </div>

      {/* Barre de progression */}
      {progression && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#9ca3af', marginBottom: 4 }}>
            <span>Progression</span>
            <span style={{ fontWeight: 700, color: progression.pct >= 100 ? '#15803d' : '#374151' }}>
              {progression.pct}%
              {progression.reste > 0 && !termine && (
                <span style={{ fontWeight: 400, color: '#9ca3af', marginLeft: 4 }}>
                  · {progression.reste}j restants
                </span>
              )}
            </span>
          </div>
          <div style={{ height: 4, background: '#f3f4f6', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${progression.pct}%`,
              background: termine ? '#94a3b8' :
                progression.pct >= 100 ? '#16a34a' :
                progression.pct >= 75  ? '#f59e0b' : topColor,
              borderRadius: 2,
            }} />
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        display: 'flex', justifyContent: 'flex-end',
        borderTop: '1px solid #f3f4f6', paddingTop: 8, marginTop: 2,
      }}>
        <span style={{ fontSize: 10, color: '#9ca3af' }}>
          👁 Cliquer pour les détails
        </span>
      </div>
    </div>
  )
}
