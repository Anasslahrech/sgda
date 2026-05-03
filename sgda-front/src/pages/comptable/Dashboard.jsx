import { useEffect, useState } from 'react'
import api from '../../api/axios'

const STATUS = {
  en_attente: { label: 'En attente', bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
  partiel:    { label: 'Partiel',    bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  regle:      { label: 'Réglé',      bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
}

const KPI = {
  amber:  { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  red:    { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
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
  if (!items.length) return <p style={{ fontSize: 11, color: 'var(--text-4)' }}>Aucune donnée</p>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {items.map(item => {
        const key = item.statut ?? item.mode ?? item.nom
        const color = colorMap[key] ?? '#64748b'
        const label = labelMap ? (labelMap[key] ?? key) : key
        return (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 10, color: 'var(--text-3)', minWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
            <div style={{ flex: 1, height: 5, background: '#f0fdf4', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.round(item.total / max * 100)}%`, background: color, borderRadius: 3 }} />
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color, minWidth: 18, textAlign: 'right' }}>{item.total}</span>
          </div>
        )
      })}
    </div>
  )
}

export default function ComptableDashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/comptable/stats')
      .then(r => setStats(r.data.data))
      .catch(() => {})
  }, [])

  if (!stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
      Chargement…
    </div>
  )

  const { factures_impayees, cheques_attente, paiements_valides, montant_en_attente, recent_factures, modes_paiement, statuts_paiements } = stats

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
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>Tableau de bord — Comptable</h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>Suivi des paiements, factures et chèques</p>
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
        <Kpi label="Factures en attente" value={factures_impayees}  sub="à régler"        color="amber"
          icon="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
        <Kpi label="Chèques à encaisser" value={cheques_attente}    sub="en portefeuille"  color="red"
          icon="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        <Kpi label="Paiements validés"   value={paiements_valides}  sub="ce mois"          color="green"
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi
          label="Montant en attente"
          value={montant_en_attente != null ? `${(montant_en_attente / 1000).toFixed(0)}k` : '—'}
          sub="MAD"
          color="blue"
          icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </div>

      {/* Contenu */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10, overflow: 'hidden', minHeight: 0 }}>

        {/* Factures en attente */}
        <Card title="Factures en attente de règlement" count={recent_factures?.length}>
          {!recent_factures?.length
            ? <EmptyRow msg="Aucune facture en attente 🎉" />
            : recent_factures.map((f, i) => {
                const echo = new Date(f.echeance).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
                return (
                  <div key={f.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 16px',
                    borderBottom: i < recent_factures.length - 1 ? '1px solid var(--border-light)' : 'none',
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
                      <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.reference}</p>
                      <p style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                        {f.fournisseur} · {Number(f.montant).toLocaleString('fr-FR')} MAD · Éch. {echo}
                      </p>
                    </div>
                    <Badge statut={f.statut} />
                  </div>
                )
              })
          }
        </Card>

        {/* Colonne droite */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden', minHeight: 0 }}>

          {/* Chèques highlight */}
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
                <path d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#92400e', letterSpacing: '-.05em', lineHeight: 1 }}>{cheques_attente ?? '—'}</p>
              <p style={{ fontSize: 11, fontWeight: 600, color: '#d97706', marginTop: 3 }}>Chèques à encaisser</p>
            </div>
          </div>

          {/* Modes de paiement */}
          <div style={{
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '12px 16px', flex: 1, overflow: 'hidden',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Modes de paiement</p>
            <BarList
              items={modes_paiement ?? []}
              colorMap={{ cheque: '#d97706', virement: '#1d4ed8', especes: '#15803d' }}
              labelMap={{ cheque: 'Chèque', virement: 'Virement', especes: 'Espèces' }}
            />
          </div>

          {/* Statuts paiements */}
          <div style={{
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '12px 16px', flex: 1, overflow: 'hidden',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', marginBottom: 10 }}>Statuts paiements</p>
            <BarList
              items={statuts_paiements ?? []}
              colorMap={{ en_attente: '#d97706', approuve: '#15803d', rejete: '#b91c1c' }}
              labelMap={{ en_attente: 'En attente', approuve: 'Approuvé', rejete: 'Rejeté' }}
            />
          </div>

        </div>
      </div>
    </div>
  )
}