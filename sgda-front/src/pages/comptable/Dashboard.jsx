// src/pages/comptable/Dashboard.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import api from '../../api/axios'
import { COMPTABLE_REFRESH_EVENT } from '../../utils/dashboardEvents'

// ── Palette ────────────────────────────────────────────────────
const C = {
  green:  '#16a34a',
  greenL: '#dcfce7',
  amber:  '#d97706',
  amberL: '#fef9c3',
  red:    '#dc2626',
  redL:   '#fee2e2',
  blue:   '#2563eb',
  blueL:  '#dbeafe',
  gray:   '#6b7280',
  grayL:  '#f3f4f6',
}

const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

// ── Helpers ────────────────────────────────────────────────────
const fmt    = (v) => Number(v || 0).toLocaleString('fr-FR')
const fmtK   = (v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : fmt(v)
const fmtMAD = (v) => `${fmt(v)} MAD`

// ── Composants UI ──────────────────────────────────────────────
function KpiCard({ label, value, sub, bg, color, border, icon, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: bg, border: `1px solid ${border}`,
        borderRadius: 12, padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform .1s, box-shadow .1s',
      }}
      onMouseEnter={e => { if (onClick) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.08)' } }}
      onMouseLeave={e => { if (onClick) { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' } }}
    >
      <div style={{
        width: 40, height: 40, borderRadius: 10,
        background: '#fff', border: `1px solid ${border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 18, flexShrink: 0,
      }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 10, fontWeight: 600, color, textTransform: 'uppercase', letterSpacing: '.06em', margin: 0 }}>{label}</p>
        <p style={{ fontSize: 22, fontWeight: 800, color, letterSpacing: '-.04em', lineHeight: 1.1, margin: '2px 0 0' }}>{value ?? '—'}</p>
        {sub && <p style={{ fontSize: 10, color, opacity: .7, margin: '2px 0 0' }}>{sub}</p>}
      </div>
    </div>
  )
}

function SectionCard({ title, badge, children, style = {}, onClick }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e5e7eb',
      borderRadius: 12, display: 'flex', flexDirection: 'column',
      overflow: 'hidden', ...style,
    }}>
      <div
        onClick={onClick}
        style={{
          padding: '10px 16px', borderBottom: '1px solid #f3f4f6',
          background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0, cursor: onClick ? 'pointer' : 'default',
        }}
      >
        <p style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', margin: 0 }}>
          {title}{onClick && <span style={{ fontSize: 10, color: '#16a34a', marginLeft: 6 }}>↗</span>}
        </p>
        {badge !== undefined && (
          <span style={{ fontSize: 10, color: '#6b7280', background: '#fff', padding: '2px 8px', borderRadius: 6, border: '1px solid #e5e7eb' }}>
            {badge}
          </span>
        )}
      </div>
      <div style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
        {children}
      </div>
    </div>
  )
}

// Tooltip personnalisé pour recharts
function CustomTooltip({ active, payload, label, suffix = 'MAD' }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#fff', border: '1px solid #e5e7eb',
      borderRadius: 8, padding: '8px 12px',
      boxShadow: '0 4px 12px rgba(0,0,0,.08)', fontSize: 12,
    }}>
      <p style={{ fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, margin: '2px 0', fontWeight: 600 }}>
          {p.name} : {Number(p.value).toLocaleString('fr-FR')} {suffix}
        </p>
      ))}
    </div>
  )
}

function EmptyState({ msg = 'Aucune donnée' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 12, padding: '2rem' }}>
      {msg}
    </div>
  )
}

// ── Sélecteur d'année ──────────────────────────────────────────
function YearSelect({ year, onChange }) {
  const current = new Date().getFullYear()
  return (
    <select
      value={year}
      onChange={e => onChange(Number(e.target.value))}
      style={{
        border: '1px solid #bbf7d0', borderRadius: 8, padding: '5px 10px',
        fontSize: 12, background: '#f0fdf4', color: '#166534',
        fontWeight: 600, cursor: 'pointer', outline: 'none',
      }}
    >
      {[current - 1, current].map(y => (
        <option key={y} value={y}>{y}</option>
      ))}
    </select>
  )
}

// ── Page principale ────────────────────────────────────────────
export default function ComptableDashboard() {
  const navigate = useNavigate()
  const [stats, setStats]   = useState(null)
  const [year, setYear]     = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    api.get(`/stats/comptable?year=${year}`)
      .then(r => setStats(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [year])

  useEffect(() => { load() }, [load])

  // ── Auto-refresh quand une action comptable se produit ailleurs ──
  useEffect(() => {
    const handler = () => load()
    window.addEventListener(COMPTABLE_REFRESH_EVENT, handler)
    return () => window.removeEventListener(COMPTABLE_REFRESH_EVENT, handler)
  }, [load])

  // ── Refresh aussi quand l'onglet redevient actif ──
  useEffect(() => {
    const onFocus = () => load()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [load])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
      Chargement…
    </div>
  )

  if (!stats) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#ef4444', fontSize: 13 }}>
      Erreur de chargement des statistiques.
    </div>
  )

  const {
    kpis,
    mois_labels,
    payees_data   = [],
    impayees_data = [],
    cheques_data  = [],
    types_paiements = [],
    statuts_cheques = [],
  } = stats

  const facturesChartData = mois_labels.map((m, i) => ({
    mois: m,
    'Payées':    payees_data[i]   ?? 0,
    'En attente': impayees_data[i] ?? 0,
  }))

  const chequesChartData = mois_labels.map((m, i) => ({
    mois: m,
    'Chèques': cheques_data[i] ?? 0,
  }))

  const PIE_COLORS = ['#16a34a', '#2563eb', '#d97706', '#9333ea', '#ef4444']
  const typesData = types_paiements.map(t => ({
    name: t.type_paiement ?? t.mode ?? '—',
    value: Number(t.total || 0),
    montant: Number(t.montant || 0),
  }))

  const chequesStatutsData = statuts_cheques.map(c => ({
    statut: c.statut,
    total: Number(c.total || 0),
    montant: Number(c.montant || 0),
  }))

  const totalPayees   = (payees_data || []).reduce((a, b) => a + b, 0)
  const totalImpayees = (impayees_data || []).reduce((a, b) => a + b, 0)
  const totalCheques  = (cheques_data || []).reduce((a, b) => a + b, 0)

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>

      {/* ── En-tête ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Tableau de bord — Comptable
          </h1>
          <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
            Suivi des factures, chèques et paiements · {year}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <YearSelect year={year} onChange={setYear} />
          <button
            onClick={load}
            style={{
              padding: '5px 12px', borderRadius: 8, border: '1px solid #bbf7d0',
              background: '#f0fdf4', color: '#166534', fontSize: 12, cursor: 'pointer',
            }}
          >↻</button>
        </div>
      </div>

      {/* ── KPIs (cliquables) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, flexShrink: 0 }}>
        <KpiCard
          label="Factures en attente"
          value={kpis?.factures_total - kpis?.factures_payees || 0}
          sub={`sur ${kpis?.factures_total ?? 0} au total`}
          bg={C.amberL} color={C.amber} border="#fde68a" icon="🧾"
          onClick={() => navigate('/comptable/factures?statut=en_attente')}
        />
        <KpiCard
          label="Montant encaissé"
          value={fmtK(kpis?.montant_encaisse ?? 0)}
          sub="MAD — factures payées"
          bg={C.greenL} color={C.green} border="#bbf7d0" icon="✅"
          onClick={() => navigate('/comptable/factures?statut=payee')}
        />
        <KpiCard
          label="Montant impayé"
          value={fmtK(kpis?.montant_impaye ?? 0)}
          sub="MAD — à recouvrer"
          bg={C.redL} color={C.red} border="#fca5a5" icon="⚠️"
          onClick={() => navigate('/comptable/factures?statut=en_attente')}
        />
        <KpiCard
          label="Chèques en attente"
          value={kpis?.cheques_en_attente ?? 0}
          sub={`${fmtK(kpis?.montant_cheques ?? 0)} MAD`}
          bg={C.blueL} color={C.blue} border="#bfdbfe" icon="📑"
          onClick={() => navigate('/comptable/cheques?statut=en_attente')}
        />
      </div>

      {/* ── Graphiques (ligne 1) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, flexShrink: 0 }}>

        <SectionCard
          title="Factures — Payées vs En attente"
          badge={`Total payé : ${fmtK(totalPayees)} MAD`}
          style={{ height: 240 }}
          onClick={() => navigate('/comptable/factures')}
        >
          {facturesChartData.every(d => d['Payées'] === 0 && d['En attente'] === 0)
            ? <EmptyState msg="Aucune facture sur cette année" />
            : (
              <div style={{ padding: '8px 8px 0', height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={facturesChartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={C.green} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={C.green} stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="gradAmber" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={C.amber} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={C.amber} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" />
                    <XAxis dataKey="mois" tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtK} tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={36} />
                    <Tooltip content={<CustomTooltip suffix="MAD" />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
                    <Area type="monotone" dataKey="Payées"     stroke={C.green} fill="url(#gradGreen)" strokeWidth={2} dot={false} />
                    <Area type="monotone" dataKey="En attente" stroke={C.amber} fill="url(#gradAmber)" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )
          }
        </SectionCard>

        <SectionCard
          title="Chèques émis par mois"
          badge={`Total : ${fmtK(totalCheques)} MAD`}
          style={{ height: 240 }}
          onClick={() => navigate('/comptable/cheques')}
        >
          {chequesChartData.every(d => d['Chèques'] === 0)
            ? <EmptyState msg="Aucun chèque sur cette année" />
            : (
              <div style={{ padding: '8px 8px 0', height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chequesChartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0fdf4" vertical={false} />
                    <XAxis dataKey="mois" tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtK} tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={36} />
                    <Tooltip content={<CustomTooltip suffix="MAD" />} />
                    <Bar dataKey="Chèques" fill={C.blue} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          }
        </SectionCard>
      </div>

      {/* ── Graphiques (ligne 2) ── */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, minHeight: 0, overflow: 'hidden' }}>

        <SectionCard title="Types de paiement" onClick={() => navigate('/comptable/paiements')}>
          {!typesData.length
            ? <EmptyState />
            : (
              <div style={{ padding: '8px', height: '100%', display: 'flex', flexDirection: 'column', gap: 8, overflow: 'auto' }}>
                <div style={{ height: 130 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={typesData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={32}
                        outerRadius={52}
                        paddingAngle={3}
                      >
                        {typesData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v, name) => [`${v} paiements`, name]}
                        contentStyle={{ fontSize: 11, borderRadius: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {typesData.map((t, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, padding: '4px 0', borderBottom: '1px solid #f3f4f6' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: 99, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span style={{ color: '#374151', fontWeight: 600, textTransform: 'capitalize' }}>{t.name}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontWeight: 700, color: '#111827' }}>{t.value}</span>
                      <span style={{ color: '#9ca3af', fontSize: 10, marginLeft: 4 }}>— {fmtK(t.montant)} MAD</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </SectionCard>

        <SectionCard title="Statuts des chèques" onClick={() => navigate('/comptable/cheques')}>
          {!chequesStatutsData.length
            ? <EmptyState />
            : (
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10, overflow: 'auto', height: '100%' }}>
                {chequesStatutsData.map((c, i) => {
                  const cfg = {
                    en_attente: { label: 'En attente', color: C.amber, bg: C.amberL },
                    encaisse:   { label: 'Encaissé',   color: C.green, bg: C.greenL },
                    rejete:     { label: 'Rejeté',      color: C.red,   bg: C.redL  },
                  }[c.statut] ?? { label: c.statut, color: C.gray, bg: C.grayL }

                  const maxT = Math.max(...chequesStatutsData.map(x => x.total), 1)
                  return (
                    <div key={i}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 11 }}>
                        <span style={{ fontWeight: 600, color: cfg.color, background: cfg.bg, padding: '2px 8px', borderRadius: 99, fontSize: 10 }}>
                          {cfg.label}
                        </span>
                        <span style={{ fontWeight: 700, color: '#111827' }}>
                          {c.total} · {fmtK(c.montant)} MAD
                        </span>
                      </div>
                      <div style={{ height: 6, background: '#f3f4f6', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${Math.round(c.total / maxT * 100)}%`,
                          background: cfg.color,
                          borderRadius: 3,
                          transition: 'width .4s ease',
                        }} />
                      </div>
                    </div>
                  )
                })}

                <div style={{
                  marginTop: 'auto', paddingTop: 10,
                  borderTop: '1px solid #f3f4f6',
                  fontSize: 11, color: '#6b7280',
                  display: 'flex', justifyContent: 'space-between',
                }}>
                  <span>Total chèques</span>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>
                    {chequesStatutsData.reduce((a, c) => a + c.total, 0)} ·{' '}
                    {fmtK(chequesStatutsData.reduce((a, c) => a + c.montant, 0))} MAD
                  </span>
                </div>
              </div>
            )
          }
        </SectionCard>

        <SectionCard title="Taux de recouvrement" onClick={() => navigate('/comptable/factures')}>
          <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
            {(() => {
              const total   = (kpis?.montant_encaisse ?? 0) + (kpis?.montant_impaye ?? 0)
              const taux    = total > 0 ? Math.round((kpis?.montant_encaisse ?? 0) / total * 100) : 0
              const color   = taux >= 70 ? C.green : taux >= 40 ? C.amber : C.red
              return (
                <>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 44, fontWeight: 800, color, letterSpacing: '-.05em', lineHeight: 1 }}>
                      {taux}%
                    </div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>taux de recouvrement</div>
                  </div>
                  <div style={{ height: 10, background: '#f3f4f6', borderRadius: 5, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', width: `${taux}%`,
                      background: color, borderRadius: 5,
                      transition: 'width .6s ease',
                    }} />
                  </div>
                </>
              )
            })()}

            {[
              { label: 'Encaissé',   value: fmtMAD(kpis?.montant_encaisse ?? 0), color: C.green, bg: C.greenL },
              { label: 'Impayé',     value: fmtMAD(kpis?.montant_impaye   ?? 0), color: C.red,   bg: C.redL   },
              { label: 'Chèques en portefeuille', value: fmtMAD(kpis?.montant_cheques ?? 0), color: C.blue, bg: C.blueL },
            ].map(r => (
              <div key={r.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '6px 10px', borderRadius: 8,
                background: r.bg, fontSize: 11,
              }}>
                <span style={{ color: r.color, fontWeight: 600 }}>{r.label}</span>
                <span style={{ fontWeight: 700, color: r.color }}>{r.value}</span>
              </div>
            ))}

            <div style={{
              display: 'flex', justifyContent: 'space-between', fontSize: 11,
              padding: '6px 0', borderTop: '1px solid #f3f4f6', color: '#6b7280',
            }}>
              <span>Factures payées / total</span>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>
                {kpis?.factures_payees ?? 0} / {kpis?.factures_total ?? 0}
              </span>
            </div>
          </div>
        </SectionCard>

      </div>
    </div>
  )
}