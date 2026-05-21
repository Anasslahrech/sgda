import { useEffect, useState } from 'react'
import api from '../../api/axios'

const STATUS = {
  brouillon:  { label: 'Brouillon',  bg: '#f8fafc', color: '#475569', border: '#e2e8f0' },
  soumis:     { label: 'Soumis',     bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  valide:     { label: 'Validé',     bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  rejete:     { label: 'Rejeté',     bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  en_attente: { label: 'En attente', bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
}

const KPI_COLORS = {
  blue:   { bg: '#eff6ff', val: '#1d4ed8', sub: '#3b82f6', border: '#bfdbfe' },
  green:  { bg: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
  amber:  { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  purple: { bg: '#f5f3ff', val: '#6d28d9', sub: '#7c3aed', border: '#ddd6fe' },
  red:    { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
}

function Badge({ statut }) {
  const s = STATUS[statut] ?? { label: statut, bg: '#f8fafc', color: '#475569', border: '#e2e8f0' }
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em',
      padding: '3px 9px', borderRadius: 99,
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>{s.label}</span>
  )
}

function Kpi({ label, value, sub, color = 'blue', icon }) {
  const c = KPI_COLORS[color]
  return (
    <div style={{
      background: c.bg, border: `1px solid ${c.border}`,
      borderRadius: 12, padding: '12px 16px',
      display: 'flex', alignItems: 'center', gap: 12,
    }}>
      <div style={{
        width: 38, height: 38, borderRadius: 10, background: '#fff',
        border: `1px solid ${c.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke={c.val} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 10, fontWeight: 600, color: c.sub, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 2 }}>{label}</p>
        <p style={{ fontSize: 22, fontWeight: 800, color: c.val, letterSpacing: '-.05em', lineHeight: 1 }}>{value ?? '—'}</p>
        {sub && <p style={{ fontSize: 10, color: c.sub, marginTop: 3 }}>{sub}</p>}
      </div>
    </div>
  )
}

function SectionTitle({ children }) {
  return (
    <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0 6px' }}>
      {children}
    </p>
  )
}

export default function ChefChantierDashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/stats/chef-chantier')
      .then(r => setStats(r.data))
      .catch(() => {})
  }, [])

  if (!stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
      Chargement…
    </div>
  )

  const { kpis, statuts_demandes, statuts_bl } = stats
  const maxStatut = Math.max(...(statuts_demandes?.map(s => s.total) ?? [1]), 1)

  return (
    <div style={{ display: 'grid', gridTemplateRows: 'auto auto 1fr', gap: 12, height: '100%', overflow: 'hidden' }}>

      {/* En-tête */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>
            Tableau de bord — Chef de Chantier
          </h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
            Achats et livraisons
          </p>
        </div>
        <span style={{
          fontSize: 10, fontWeight: 600, color: 'var(--green-darker)',
          background: 'var(--green-pale)', border: '1px solid var(--border-mid)',
          padding: '4px 10px', borderRadius: 7,
        }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
      </div>

      {/* KPIs — Mes demandes */}
      <div>
        <SectionTitle>Mes demandes</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          <Kpi label="Mes demandes"   value={kpis.mes_demandes}        color="blue"
            icon="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5l5 5v11a2 2 0 01-2 2z" />
          <Kpi label="Validées"       value={kpis.demandes_validees}   color="green"
            sub={kpis.mes_demandes ? `${Math.round(kpis.demandes_validees / kpis.mes_demandes * 100)}%` : ''}
            icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          <Kpi label="En attente"     value={kpis.demandes_en_attente} color="amber"
            icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          <Kpi label="Montant engagé" value={`${((kpis.montant_engage || 0) / 1000).toFixed(0)}k`} sub="MAD TTC" color="purple"
            icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </div>
      </div>

      {/* Contenu bas */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, overflow: 'hidden', minHeight: 0 }}>

        {/* Mes dernières demandes */}
        <div style={{
          background: '#fff', border: '1px solid var(--border)',
          borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <div style={{
            padding: '11px 16px', borderBottom: '1px solid var(--border-light)',
            background: 'var(--green-pale)', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)' }}>Mes dernières demandes</p>
            <span style={{ fontSize: 10, color: 'var(--text-3)' }}>{stats.recent_demandes?.length ?? 0} récentes</span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {!stats.recent_demandes?.length ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-4)', fontSize: 12 }}>Aucune demande récente</div>
            ) : stats.recent_demandes.map((d, i) => (
              <div key={d.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px',
                borderBottom: i < stats.recent_demandes.length - 1 ? '1px solid var(--border-light)' : 'none',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8, background: 'var(--green-pale)',
                  border: '1px solid var(--border)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', flexShrink: 0, fontSize: 12, fontWeight: 700, color: 'var(--green-darker)',
                }}>
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.objet}</p>
                  <p style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                    {d.reference} · {Number(d.montant_estime).toLocaleString('fr-FR')} MAD
                  </p>
                </div>
                <Badge statut={d.statut} />
              </div>
            ))}
          </div>
        </div>

        {/* Colonne droite */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* Statuts demandes */}
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 16px', flex: 1 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Statuts de mes demandes</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {statuts_demandes?.map(s => {
                const st = STATUS[s.statut] ?? { label: s.statut, color: '#64748b' }
                return (
                  <div key={s.statut} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-3)', minWidth: 68 }}>{st.label}</span>
                    <div style={{ flex: 1, height: 5, background: '#f0fdf4', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.round(s.total / maxStatut * 100)}%`, background: st.color, borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: st.color, minWidth: 18, textAlign: 'right' }}>{s.total}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Statuts BL */}
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 16px', flex: 1 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Livraisons</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {statuts_bl?.map(b => {
                const colors = { bloque: '#b91c1c', debloque: '#d97706', recu: '#15803d' }
                const labels = { bloque: 'Bloqué', debloque: 'Débloqué', recu: 'Reçu' }
                const max    = Math.max(...(statuts_bl?.map(x => x.total) ?? [1]), 1)
                return (
                  <div key={b.statut} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-3)', minWidth: 68 }}>{labels[b.statut] ?? b.statut}</span>
                    <div style={{ flex: 1, height: 5, background: '#f0fdf4', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.round(b.total / max * 100)}%`, background: colors[b.statut] ?? '#64748b', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: colors[b.statut] ?? '#64748b', minWidth: 18, textAlign: 'right' }}>{b.total}</span>
                  </div>
                )
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}