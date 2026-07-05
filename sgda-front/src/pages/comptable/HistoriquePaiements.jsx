// src/pages/comptable/HistoriquePaiements.jsx
import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'

// ── Config ────────────────────────────────────────────────────────
const MODE_CFG = {
  espece:   { label: 'Espèces',  icon: '💵', bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0', accent: '#16a34a' },
  virement: { label: 'Virement', icon: '🏦', bg: '#fff5f5', color: '#c0392b', border: '#fecaca', accent: '#c0392b' },
  cheque:   { label: 'Chèque',   icon: '📑', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', accent: '#1d4ed8' },
}

const ST_CFG = {
  en_attente: { label: 'En attente', bg: '#fffbeb', color: '#92400e', dot: '#f59e0b' },
  approuve:   { label: 'Approuvé',   bg: '#f0fdf4', color: '#15803d', dot: '#22c55e' },
  rejete:     { label: 'Rejeté',     bg: '#fef2f2', color: '#b91c1c', dot: '#ef4444' },
}

const TABS = [
  { key: '',         label: 'Tous les paiements', icon: '📋' },
  { key: 'espece',   label: 'Espèces',             icon: '💵' },
  { key: 'cheque',   label: 'Chèques',             icon: '📑' },
  { key: 'virement', label: 'Virements',            icon: '🏦' },
]

const fmt     = v => Number(v || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })
const fmtDate = v => { try { return v ? new Date(v).toLocaleDateString('fr-FR') : '—' } catch { return '—' } }

// ── Badges ────────────────────────────────────────────────────────
function ModeBadge({ type }) {
  const c = MODE_CFG[type] ?? { label: type, icon: '💳', bg: '#f3f4f6', color: '#6b7280', border: '#e5e7eb' }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 700,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '3px 10px', borderRadius: 20 }}>
      {c.icon} {c.label}
    </span>
  )
}

function StatutBadge({ statut }) {
  const c = ST_CFG[statut] ?? { label: statut, bg: '#f3f4f6', color: '#6b7280', dot: '#9ca3af' }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '.05em', padding: '3px 9px', borderRadius: 99, background: c.bg, color: c.color }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, flexShrink: 0 }} />
      {c.label}
    </span>
  )
}

// ── Modal détail ──────────────────────────────────────────────────
function ModalDetail({ p, onClose }) {
  if (!p) return null
  const mode = MODE_CFG[p.type_paiement] ?? {}
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 560, maxWidth: '96vw',
        maxHeight: '96vh', overflowY: 'auto', boxShadow: '0 24px 80px rgba(0,0,0,.2)' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            {mode.icon} Paiement — {p.reference_paiement ?? `#${p.id}`}
          </h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: 22, cursor: 'pointer', color: '#9ca3af' }}>×</button>
        </div>

        {/* Bandeau mode + montant */}
        <div style={{ background: mode.bg, border: `1px solid ${mode.border}`, borderRadius: 10,
          padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: 14, fontWeight: 700, color: mode.color }}>{mode.icon} {mode.label}</span>
            {p.bon_commande?.reference && (
              <span style={{ fontSize: 11, color: '#6b7280', marginLeft: 10 }}>
                BC : <code style={{ color: '#1d4ed8' }}>{p.bon_commande.reference}</code>
              </span>
            )}
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: mode.color }}>{fmt(p.montant)} MAD</span>
        </div>

        {/* Champs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 16 }}>
          {[
            ['Fournisseur',   p.bon_commande?.fournisseur ?? '—'],
            ['Chantier',      p.bon_commande?.chantier ?? '—'],
            ['Date paiement', fmtDate(p.date_paiement)],
            ['Soumis par',    p.createur?.name ?? '—'],
            ['Approuvé par',  p.approbateur?.name ?? '—'],
            ['Notes',         p.notes ?? '—'],
          ].map(([l, v]) => (
            <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0',
              borderBottom: '1px solid #f3f4f6', fontSize: 13 }}>
              <span style={{ color: '#6b7280', minWidth: 120 }}>{l}</span>
              <span style={{ fontWeight: 600, color: '#111827', textAlign: 'right', maxWidth: '60%', wordBreak: 'break-word' }}>{v}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 13 }}>
            <span style={{ color: '#6b7280' }}>Statut</span>
            <StatutBadge statut={p.statut} />
          </div>
        </div>

        {/* Détails chèque */}
        {p.cheque && (
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 14px', marginBottom: 12 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8', marginBottom: 8 }}>📑 Détails du chèque</p>
            {[
              ['N° Chèque',     p.cheque.numero_cheque],
              ['Banque',        p.cheque.banque],
              ['Bénéficiaire',  p.cheque.beneficiaire],
              ['Date émission', fmtDate(p.cheque.date_emission)],
              ['Date échéance', fmtDate(p.cheque.date_echeance)],
              ['Statut chèque', p.cheque.statut === 'encaisse' ? '✅ Encaissé' : p.cheque.statut === 'rejete' ? '❌ Rejeté' : '⏳ En attente'],
            ].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12,
                padding: '4px 0', borderBottom: '1px solid #dbeafe' }}>
                <span style={{ color: '#6b7280' }}>{l}</span>
                <span style={{ fontWeight: 600, color: '#1e3a5f' }}>{v}</span>
              </div>
            ))}
          </div>
        )}

        {/* Détails virement */}
        {p.type_paiement === 'virement' && p.notes && (
          <div style={{ background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 14px', marginBottom: 12 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: '#c0392b', marginBottom: 8 }}>🏦 Détails du virement</p>
            {p.notes.split(' — ').map((line, i) => (
              <div key={i} style={{ fontSize: 12, color: '#374151', padding: '3px 0' }}>• {line}</div>
            ))}
            {p.reference_paiement && (
              <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 6 }}>Réf : <code>{p.reference_paiement}</code></p>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 20px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', color: '#374151', fontSize: 13, cursor: 'pointer' }}>Fermer</button>
        </div>
      </div>
    </div>
  )
}

// ── Page principale ────────────────────────────────────────────────
export default function HistoriquePaiements() {
  const [paiements,  setPaiements]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [activeTab,  setActiveTab]  = useState('')    // '' = tous
  const [filterSt,   setFilterSt]   = useState('')
  const [detail,     setDetail]     = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get('/paiements')
      const raw = r.data
      if (Array.isArray(raw)) {
        setPaiements(raw)
      } else if (Array.isArray(raw?.data)) {
        setPaiements(raw.data)
      } else {
        setPaiements([])
      }
    } catch { setPaiements([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  // Filtrage
  const rows = paiements.filter(p => {
    if (activeTab && p.type_paiement !== activeTab) return false
    if (filterSt  && p.statut !== filterSt) return false
    if (search) {
      const q = search.toLowerCase()
      return (
        p.reference_paiement?.toLowerCase().includes(q) ||
        p.bon_commande?.reference?.toLowerCase().includes(q) ||
        p.bon_commande?.fournisseur?.toLowerCase().includes(q) ||
        p.createur?.name?.toLowerCase().includes(q) ||
        p.notes?.toLowerCase().includes(q)
      )
    }
    return true
  })

  // Stats globales (sur tous les paiements, pas filtrés)
  const parMode = {
    espece:   paiements.filter(p => p.type_paiement === 'espece'),
    cheque:   paiements.filter(p => p.type_paiement === 'cheque'),
    virement: paiements.filter(p => p.type_paiement === 'virement'),
  }
  const totalParMode = key => parMode[key].reduce((s, p) => s + Number(p.montant || 0), 0)

  // Stats de l'onglet actif (pour le sous-header)
  const activeRows = activeTab ? paiements.filter(p => p.type_paiement === activeTab) : paiements
  const activeTotal = activeRows.reduce((s, p) => s + Number(p.montant || 0), 0)

  // Grouper par date pour timeline
  const grouped = rows.reduce((acc, p) => {
    const d = fmtDate(p.date_paiement)
    ;(acc[d] || (acc[d] = [])).push(p)
    return acc
  }, {})

  const tabBtnStyle = (key) => {
    const isActive = activeTab === key
    const cfg = key ? MODE_CFG[key] : null
    return {
      display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
      borderRadius: '10px 10px 0 0', border: `1px solid ${isActive ? (cfg?.border || '#e5e7eb') : '#e5e7eb'}`,
      borderBottom: isActive ? `2px solid ${cfg?.accent || '#0f172a'}` : '1px solid #e5e7eb',
      background: isActive ? (cfg?.bg || '#fff') : '#f9fafb',
      color: isActive ? (cfg?.color || '#0f172a') : '#6b7280',
      fontSize: 12, fontWeight: isActive ? 700 : 500, cursor: 'pointer',
      transition: 'all .15s', marginBottom: -1, position: 'relative',
    }
  }

  const filterBtnStyle = active => ({
    padding: '4px 12px', borderRadius: 20,
    border: `1px solid ${active ? '#0f172a' : '#e5e7eb'}`,
    background: active ? '#0f172a' : '#fff',
    color: active ? '#fff' : '#6b7280',
    fontSize: 11, fontWeight: 600, cursor: 'pointer',
  })

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Historique des paiements</h1>
          <p style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>
            {paiements.length} paiement(s) · Total : {fmt(paiements.reduce((s, p) => s + Number(p.montant || 0), 0))} MAD
          </p>
        </div>
        <button onClick={load} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', fontSize: 12, cursor: 'pointer' }}>↻</button>
      </div>

      {/* Cards résumé par mode */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, flexShrink: 0 }}>
        {[
          { label: 'Total général',  value: paiements.length, sub: `${fmt(paiements.reduce((s, p) => s + Number(p.montant || 0), 0))} MAD`, bg: '#f8fafc', color: '#0f172a', border: '#e2e8f0' },
          { label: '💵 Espèces',     value: parMode.espece.length, sub: `${fmt(totalParMode('espece'))} MAD`, bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
          { label: '📑 Chèques',     value: parMode.cheque.length, sub: `${fmt(totalParMode('cheque'))} MAD`, bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
          { label: '🏦 Virements',   value: parMode.virement.length, sub: `${fmt(totalParMode('virement'))} MAD`, bg: '#fff5f5', color: '#c0392b', border: '#fecaca' },
        ].map(k => (
          <div key={k.label} onClick={() => {
            const map = { '💵 Espèces': 'espece', '📑 Chèques': 'cheque', '🏦 Virements': 'virement', 'Total général': '' }
            setActiveTab(map[k.label] ?? '')
          }}
            style={{ background: k.bg, borderRadius: 10, padding: '10px 14px', border: `1px solid ${k.border}`, cursor: 'pointer',
              boxShadow: (activeTab === '' && k.label === 'Total général') || (activeTab && k.label.includes(MODE_CFG[activeTab]?.label)) ? '0 0 0 2px ' + k.color : 'none',
              transition: 'box-shadow .15s' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 2 }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.color, lineHeight: 1.2 }}>{k.value}</div>
            <div style={{ fontSize: 10, color: k.color, opacity: .7, marginTop: 2 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e5e7eb' }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={tabBtnStyle(tab.key)}>
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span style={{ fontSize: 10, background: 'rgba(0,0,0,.1)', borderRadius: 99, padding: '1px 6px' }}>
                {tab.key ? parMode[tab.key]?.length : paiements.length}
              </span>
            </button>
          ))}
        </div>

        {/* Sous-bar filtre statut + search */}
        <div style={{ display: 'flex', gap: 8, padding: '10px 0 0', alignItems: 'center', flexWrap: 'wrap' }}>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="BC, fournisseur, référence, notes…"
            style={{ flex: 1, minWidth: 200, border: '1px solid #e5e7eb', borderRadius: 8,
              padding: '6px 12px', fontSize: 12, outline: 'none', background: '#f9fafb' }} />
          {[['', 'Tous statuts'], ['en_attente', '⏳ En attente'], ['approuve', '✅ Approuvé'], ['rejete', '❌ Rejeté']].map(([v, l]) => (
            <button key={v} style={filterBtnStyle(filterSt === v)} onClick={() => setFilterSt(v)}>{l}</button>
          ))}
        </div>

        {/* Sous-total onglet actif */}
        {rows.length > 0 && (
          <div style={{ fontSize: 11, color: '#6b7280', paddingTop: 8 }}>
            {rows.length} résultat(s) · {activeTab ? `${MODE_CFG[activeTab]?.label} : ` : ''}
            <strong style={{ color: '#0f172a' }}>{fmt(rows.reduce((s, p) => s + Number(p.montant || 0), 0))} MAD</strong>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#9ca3af', fontSize: 13 }}>Chargement…</div>
        ) : rows.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, color: '#9ca3af', gap: 8 }}>
            <span style={{ fontSize: 40 }}>{activeTab ? MODE_CFG[activeTab]?.icon : '🧾'}</span>
            <span style={{ fontSize: 13 }}>
              {activeTab ? `Aucun paiement en ${MODE_CFG[activeTab]?.label}` : 'Aucun paiement enregistré'}
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {Object.entries(grouped)
            .sort(([a], [b]) => {
              // Trier les groupes : date la plus récente en premier
              const parse = d => d.split('/').reverse().join('-') // DD/MM/YYYY → YYYY-MM-DD
              return parse(b).localeCompare(parse(a))
            })
            .map(([date, items]) => (
              <div key={date}>
                {/* Séparateur date */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{ height: 1, flex: 1, background: '#e5e7eb' }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280',
                    background: '#f9fafb', padding: '3px 12px', borderRadius: 99, border: '1px solid #e5e7eb' }}>
                    📅 {date} · {items.length} paiement(s)
                  </span>
                  <div style={{ height: 1, flex: 1, background: '#e5e7eb' }} />
                </div>

                {/* Cartes */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {items.map(p => {
                    const mode = MODE_CFG[p.type_paiement] ?? { label: p.type_paiement, icon: '💳', bg: '#f3f4f6', color: '#6b7280', border: '#e5e7eb' }
                    return (
                      <div key={p.id} onClick={() => setDetail(p)}
                        style={{ background: '#fff', border: `1px solid ${mode.border}`, borderRadius: 10,
                          padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14,
                          transition: 'box-shadow .15s, transform .1s', boxShadow: '0 1px 3px rgba(0,0,0,.04)' }}
                        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.1)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
                        onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,.04)'; e.currentTarget.style.transform = '' }}>

                        {/* Icône */}
                        <div style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                          background: mode.bg, border: `1px solid ${mode.border}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                          {mode.icon}
                        </div>

                        {/* Infos */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <span style={{ fontWeight: 700, fontSize: 13, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.bon_commande?.fournisseur ?? '—'}
                            </span>
                            <ModeBadge type={p.type_paiement} />
                            <StatutBadge statut={p.statut} />
                          </div>
                          <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                            {p.bon_commande?.reference && (
                              <span>BC : <code style={{ color: '#1d4ed8', fontSize: 10 }}>{p.bon_commande.reference}</code></span>
                            )}
                            {p.bon_commande?.chantier && <span>📍 {p.bon_commande.chantier}</span>}
                            {p.reference_paiement && <span>Réf : <code style={{ fontSize: 10 }}>{p.reference_paiement}</code></span>}
                            {p.createur?.name && <span>Par : {p.createur.name}</span>}
                            {/* Infos chèque inline */}
                            {p.cheque && (
                              <span style={{ color: '#1d4ed8' }}>
                                📑 {p.cheque.numero_cheque} · {p.cheque.banque}
                                {p.cheque.statut === 'encaisse' && <span style={{ color: '#15803d' }}> · ✅ Encaissé</span>}
                              </span>
                            )}
                            {/* Infos virement inline */}
                            {p.type_paiement === 'virement' && p.notes && (
                              <span style={{ color: '#c0392b' }}>
                                🏦 {p.notes.split(' — ')[0]?.replace('Bénéficiaire: ', '')}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Montant + CTA */}
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 16, fontWeight: 800, color: mode.color }}>
                            {fmt(p.montant)} MAD
                          </div>
                          <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>👁 Détail</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal détail */}
      {detail && <ModalDetail p={detail} onClose={() => setDetail(null)} />}
    </div>
  )
}