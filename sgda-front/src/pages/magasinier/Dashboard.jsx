import { useEffect, useState } from 'react'
import api from '../../api/axios'

const STATUS = {
  bloque:   { label: 'Bloqué',   bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  debloque: { label: 'Débloqué', bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
  recu:     { label: 'Reçu',     bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
}

const KPI = {
  red:    { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
  amber:  { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  green:  { bg: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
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

function BarList({ items, colorMap, labelMap }) {
  const max = Math.max(...items.map(x => x.total), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {items.map(item => {
        const key = item.statut ?? item.nom
        const color = colorMap[key] ?? '#64748b'
        const label = labelMap ? (labelMap[key] ?? key) : key
        return (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, color: 'var(--text-3)', minWidth: 68, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
            <div style={{ flex: 1, height: 5, background: '#f0fdf4', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.round(item.total / max * 100)}%`, background: color, borderRadius: 3 }} />
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color, minWidth: 18, textAlign: 'right' }}>{item.total}</span>
          </div>
        )
      })}
      {!items.length && <p style={{ fontSize: 11, color: 'var(--text-4)' }}>Aucune donnée</p>}
    </div>
  )
}

export default function MagasinierDashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/dashboard')
      .then(r => setStats(r.data))
      .catch(() => {})
  }, [])

  if (!stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
      Chargement…
    </div>
  )

  const { bls_bloques, bls_debloques, bls_recus, bls_recus_ce_mois, recent_bls, statuts_bl, top_fournisseurs } = stats

  const fournisseurColors = ['#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd']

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
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>Tableau de bord — Magasinier</h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>Réception et suivi des bons de livraison</p>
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
        <Kpi label="BL bloqués"   value={bls_bloques}   sub="à débloquer"     color="red"
          icon="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
        <Kpi label="BL débloqués" value={bls_debloques} sub="à réceptionner"  color="amber"
          icon="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        <Kpi label="BL reçus"     value={bls_recus}     sub="réceptionnés"    color="green"
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="En stock"     value="—"             sub="articles actifs" color="blue"
          icon="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
      </div>

      {/* Contenu */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10, overflow: 'hidden', minHeight: 0 }}>

        {/* Liste BL récents */}
        <Card title="Derniers bons de livraison" count={recent_bls?.length}>
          {!recent_bls?.length
            ? <EmptyRow msg="Aucun bon de livraison récent 🎉" />
            : recent_bls.map((bl, i) => (
              <div key={bl.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 16px',
                borderBottom: i < recent_bls.length - 1 ? '1px solid var(--border-light)' : 'none',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: '#f0fdf4', border: '1px solid #bbf7d0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, fontSize: 13, fontWeight: 700, color: '#15803d',
                }}>
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{bl.reference}</p>
                  <p style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                    {bl.fournisseur} · BC: {bl.bon_commande?.reference}
                  </p>
                </div>
                <Badge statut={bl.statut} />
              </div>
            ))
          }
        </Card>

        {/* Colonne droite */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* BL reçus ce mois */}
          <div style={{
            background: '#f0fdf4', border: '1px solid #bbf7d0',
            borderRadius: 12, padding: '16px', flex: '0 0 auto',
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: 12,
              background: '#fff', border: '1px solid #bbf7d0',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#15803d', letterSpacing: '-.05em', lineHeight: 1 }}>{bls_recus_ce_mois ?? '—'}</p>
              <p style={{ fontSize: 11, fontWeight: 600, color: '#16a34a', marginTop: 3 }}>BL reçus ce mois</p>
            </div>
          </div>

          {/* Statuts livraisons */}
          <div style={{
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '12px 16px', flex: 1, overflow: 'hidden',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Statuts livraisons</p>
            <BarList
              items={statuts_bl ?? []}
              colorMap={{ bloque: '#b91c1c', debloque: '#d97706', recu: '#15803d' }}
              labelMap={{ bloque: 'Bloqué', debloque: 'Débloqué', recu: 'Reçu' }}
            />
          </div>

          {/* Top fournisseurs */}
          <div style={{
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '12px 16px', flex: 1, overflow: 'hidden',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Top fournisseurs</p>
            <BarList
              items={(top_fournisseurs ?? []).map((f, i) => ({ ...f, statut: f.nom, _color: fournisseurColors[i] ?? '#64748b' }))}
              colorMap={Object.fromEntries((top_fournisseurs ?? []).map((f, i) => [f.nom, fournisseurColors[i] ?? '#64748b']))}
              labelMap={null}
            />
          </div>

        </div>
      </div>
    </div>
  )
}