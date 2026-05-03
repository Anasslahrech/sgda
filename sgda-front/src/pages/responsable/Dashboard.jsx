import { useEffect, useState } from 'react'
import api from '../../api/axios'

const STATUS = {
  brouillon:  { label: 'Brouillon',  bg: '#f8fafc', color: '#475569', border: '#e2e8f0' },
  soumis:     { label: 'Soumis',     bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  valide:     { label: 'Validé',     bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  rejete:     { label: 'Rejeté',     bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  en_attente: { label: 'En attente', bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
}

const KPI = {
  amber:  { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  green:  { bg: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
  red:    { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
  purple: { bg: '#f5f3ff', val: '#6d28d9', sub: '#7c3aed', border: '#ddd6fe' },
  blue:   { bg: '#eff6ff', val: '#1d4ed8', sub: '#2563eb', border: '#bfdbfe' },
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

function Kpi({ label, value, sub, color, icon }) {
  const c = KPI[color]
  return (
    <div style={{
      background: c.bg, border: `1px solid ${c.border}`,
      borderRadius: 12, padding: '12px 16px',
      display: 'flex', alignItems: 'center', gap: 12,
    }}>
      <div style={{
        width: 38, height: 38, borderRadius: 10,
        background: '#fff', border: `1px solid ${c.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke={c.val} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 10, fontWeight: 600, color: c.sub, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 2 }}>{label}</p>
        <p style={{ fontSize: 24, fontWeight: 800, color: c.val, letterSpacing: '-.05em', lineHeight: 1 }}>{value ?? '—'}</p>
        {sub && <p style={{ fontSize: 10, color: c.sub, marginTop: 3 }}>{sub}</p>}
      </div>
    </div>
  )
}

function Card({ title, count, children }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid var(--border)',
      borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{
        padding: '11px 16px', borderBottom: '1px solid var(--border-light)',
        background: 'var(--green-pale)', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)' }}>{title}</p>
        {count !== undefined && (
          <span style={{ fontSize: 10, color: 'var(--text-3)' }}>{count} élément(s)</span>
        )}
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>{children}</div>
    </div>
  )
}

function EmptyRow({ msg }) {
  return (
    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-4)', fontSize: 12 }}>{msg}</div>
  )
}

export default function ResponsableDashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/stats/responsable')
      .then(r => setStats(r.data))
      .catch(() => {})
  }, [])

  if (!stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
      Chargement…
    </div>
  )

  const { kpis, statuts_paiements, statuts_bl } = stats

  return (
    <div style={{
      height: '100%',
      display: 'grid',
      gridTemplateRows: 'auto auto 1fr',
      gap: 10,
      overflow: 'hidden',
    }}>

      {/* Titre */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>Tableau de bord — Responsable</h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>Validation et approbation des demandes</p>
        </div>
        <span style={{
          fontSize: 10, fontWeight: 600, color: 'var(--green-darker)',
          background: 'var(--green-pale)', border: '1px solid var(--border-mid)',
          padding: '4px 10px', borderRadius: 7,
        }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        <Kpi label="À valider"          value={kpis.a_valider}             sub="demandes en attente" color="amber"
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="Validées ce mois"   value={kpis.validees_ce_mois}      color="green"
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="Rejetées ce mois"   value={kpis.rejetees_ce_mois}      color="red"
          icon="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="Paiements à approuver" value={kpis.paiements_a_approuver} color="purple"
          sub={kpis.montant_a_approuver ? `${(kpis.montant_a_approuver/1000).toFixed(0)}k MAD` : ''}
          icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </div>

      {/* Contenu */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10, overflow: 'hidden', minHeight: 0 }}>

        {/* Demandes urgentes */}
        <Card title="Demandes urgentes à valider" count={kpis.a_valider}>
          {!stats.recent_demandes?.length
            ? <EmptyRow msg="Aucune demande en attente 🎉" />
            : stats.recent_demandes.map((d, i) => (
              <div key={d.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 16px',
                borderBottom: i < stats.recent_demandes.length - 1 ? '1px solid var(--border-light)' : 'none',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: '#fffbeb', border: '1px solid #fde68a',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, fontSize: 13, fontWeight: 700, color: '#92400e',
                }}>
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.objet}</p>
                  <p style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                    {d.demandeur?.name} · {Number(d.montant_estime).toLocaleString('fr-FR')} MAD
                  </p>
                </div>
                <Badge statut={d.statut} />
              </div>
            ))
          }
        </Card>

        {/* Colonne droite */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* BL à débloquer */}
          <div style={{
            background: '#fffbeb', border: '1px solid #fde68a',
            borderRadius: 12, padding: '16px', flex: '0 0 auto',
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: 12,
              background: '#fff', border: '1px solid #fde68a',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#92400e', letterSpacing: '-.05em', lineHeight: 1 }}>{kpis.bls_a_debloquer}</p>
              <p style={{ fontSize: 11, fontWeight: 600, color: '#d97706', marginTop: 3 }}>BL à débloquer</p>
            </div>
          </div>

          {/* Statuts paiements */}
          <div style={{
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '12px 16px', flex: 1, overflow: 'hidden',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Statuts paiements</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {statuts_paiements?.map(p => {
                const colors = { en_attente: '#d97706', approuve: '#15803d', rejete: '#b91c1c' }
                const labels = { en_attente: 'En attente', approuve: 'Approuvé', rejete: 'Rejeté' }
                const max = Math.max(...statuts_paiements.map(x => x.total), 1)
                return (
                  <div key={p.statut} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-3)', minWidth: 68 }}>{labels[p.statut] ?? p.statut}</span>
                    <div style={{ flex: 1, height: 5, background: '#f0fdf4', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.round(p.total / max * 100)}%`, background: colors[p.statut] ?? '#64748b', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: colors[p.statut] ?? '#64748b', minWidth: 18, textAlign: 'right' }}>{p.total}</span>
                  </div>
                )
              })}
              {!statuts_paiements?.length && <p style={{ fontSize: 11, color: 'var(--text-4)' }}>Aucun paiement</p>}
            </div>
          </div>

          {/* Statuts BL */}
          <div style={{
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '12px 16px', flex: 1, overflow: 'hidden',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Statuts livraisons</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {statuts_bl?.map(b => {
                const colors = { bloque: '#b91c1c', debloque: '#d97706', recu: '#15803d' }
                const labels = { bloque: 'Bloqué', debloque: 'Débloqué', recu: 'Reçu' }
                const max = Math.max(...statuts_bl.map(x => x.total), 1)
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
              {!statuts_bl?.length && <p style={{ fontSize: 11, color: 'var(--text-4)' }}>Aucune livraison</p>}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}