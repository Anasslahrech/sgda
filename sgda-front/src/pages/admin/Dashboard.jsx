import { useEffect, useState, useRef } from 'react'
import api from '../../api/axios'

const COLORS_HEX = {
  blue:   { border: '#2563eb', bg: 'rgba(37,99,235,.12)' },
  green:  { border: '#16a34a', bg: 'rgba(22,163,74,.12)' },
  red:    { border: '#dc2626', bg: 'rgba(220,38,38,.12)' },
  amber:  { border: '#d97706', bg: 'rgba(217,119,6,.12)' },
  purple: { border: '#7c3aed', bg: 'rgba(124,58,237,.12)' },
  gray:   { border: '#64748b', bg: 'rgba(100,116,139,.12)' },
}

const PALETTE = ['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#64748b']

const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

function useChart(ref, config, deps) {
  useEffect(() => {
    if (!ref.current || !window.Chart) return
    const chart = new window.Chart(ref.current.getContext('2d'), config)
    return () => chart.destroy()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

function LineChart({ data, color, unit }) {
  const ref = useRef()
  useChart(ref, {
    type: 'line',
    data: {
      labels: MOIS,
      datasets: [{
        data,
        borderColor: color.border,
        backgroundColor: color.bg,
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.4,
        fill: true,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 9 }, color: '#9ca3af' } },
        y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,.04)' },
          ticks: { font: { size: 9 }, color: '#9ca3af',
            callback: v => unit === 'MAD' ? (v >= 1000 ? (v/1000).toFixed(0)+'k' : v) : v
          }
        }
      }
    }
  }, [JSON.stringify(data)])
  return <canvas ref={ref} role="img" aria-label="graphique évolution" />
}

function DoughnutChart({ labels, data }) {
  const ref = useRef()
  useChart(ref, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: PALETTE.slice(0, data.length),
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 3,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'right',
          labels: { font: { size: 9 }, boxWidth: 8, padding: 6, color: '#374151' }
        },
        tooltip: {
          callbacks: {
            label: ctx => {
              const tot = ctx.dataset.data.reduce((a,b)=>a+b,0)
              return ` ${ctx.label}: ${ctx.parsed} (${Math.round(ctx.parsed/tot*100)}%)`
            }
          }
        }
      }
    }
  }, [JSON.stringify({ labels, data })])
  return <canvas ref={ref} role="img" aria-label="graphique répartition" />
}

function BarChart({ labels, data, color, horizontal }) {
  const ref = useRef()
  useChart(ref, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: color.bg,
        borderColor: color.border,
        borderWidth: 1.5,
        borderRadius: 3,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      indexAxis: horizontal ? 'y' : 'x',
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: horizontal }, ticks: { font: { size: 9 }, color: '#9ca3af' } },
        y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,.04)', display: !horizontal },
          ticks: { font: { size: 9 }, color: '#9ca3af',
            callback: v => v >= 1000 ? (v/1000).toFixed(0)+'k' : v
          }
        }
      }
    }
  }, [JSON.stringify(data)])
  return <canvas ref={ref} role="img" aria-label="graphique barres" />
}

const KPI_COLORS = {
  blue:   { card: '#eff6ff', val: '#1d4ed8', sub: '#3b82f6' },
  purple: { card: '#f5f3ff', val: '#6d28d9', sub: '#7c3aed' },
  green:  { card: '#f0fdf4', val: '#15803d', sub: '#16a34a' },
  red:    { card: '#fef2f2', val: '#b91c1c', sub: '#dc2626' },
  amber:  { card: '#fffbeb', val: '#92400e', sub: '#d97706' },
  gray:   { card: '#f8fafc', val: '#334155', sub: '#64748b' },
}

function Kpi({ label, value, sub, color = 'blue' }) {
  const c = KPI_COLORS[color]
  return (
    <div style={{
      background: c.card,
      borderRadius: 10,
      padding: '10px 14px',
      border: '1px solid rgba(0,0,0,.06)',
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</span>
      <span style={{ fontSize: 20, fontWeight: 800, color: c.val, letterSpacing: '-.04em', lineHeight: 1 }}>{value ?? '—'}</span>
      {sub && <span style={{ fontSize: 10, color: c.sub, marginTop: 1 }}>{sub}</span>}
    </div>
  )
}

function Card({ title, children, style = {} }) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #d1fae5',
      borderRadius: 12,
      padding: '10px 14px',
      display: 'flex', flexDirection: 'column',
      ...style
    }}>
      {title && <p style={{ fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 8, letterSpacing: '-.01em' }}>{title}</p>}
      {children}
    </div>
  )
}

export default function AdminDashboard() {
  const [data, setData]     = useState(null)
  const [year, setYear]     = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get(`/stats/admin?year=${year}`)
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [year])

  if (loading || !data) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%', color:'#9ca3af', fontSize:13 }}>
      Chargement…
    </div>
  )

  const { kpis, mois_labels: _, demandes_data, montants_data,
          statuts_demandes, users_par_role, top_fournisseurs } = data

  const maxF = Math.max(...top_fournisseurs.map(f => f.total), 1)

  return (
    <div style={{
      height: '100%',
      display: 'grid',
      gridTemplateRows: 'auto auto 1fr 1fr',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: 10,
      overflow: 'hidden',
    }}>

      {/* ── Ligne 1 : titre + année ── */}
      <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', letterSpacing: '-.03em' }}>
          Tableau de bord — Administration
        </h1>
        <select
          value={year}
          onChange={e => setYear(Number(e.target.value))}
          style={{ fontSize: 12, padding: '4px 10px', border: '1px solid #bbf7d0', borderRadius: 8, background: '#f0fdf4', color: '#166534', cursor: 'pointer' }}
        >
          {[2026,2025,2024,2023].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* ── Ligne 2 : 6 KPIs ── */}
      <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 8 }}>
        <Kpi label="Demandes totales"   value={kpis.total_demandes}    sub={`${kpis.demandes_validees} validées`} color="blue" />
        <Kpi label="Bons de commande"   value={kpis.total_commandes}   color="purple" />
        <Kpi label="Montant total TTC"  value={`${(kpis.montant_total/1000).toFixed(0)}k`} sub="MAD TTC" color="green" />
        <Kpi label="Factures impayées"  value={kpis.factures_impayees} sub={`${(kpis.montant_impaye/1000).toFixed(0)}k MAD`} color="red" />
        <Kpi label="Chèques en attente" value={kpis.cheques_en_attente} color="amber" />
        <Kpi label="Utilisateurs"       value={kpis.total_users}        color="gray" />
      </div>

      {/* ── Ligne 3 col 1 : Évolution demandes ── */}
      <Card title="Évolution des demandes" style={{ gridColumn: '1', overflow: 'hidden' }}>
        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <LineChart data={demandes_data} color={COLORS_HEX.blue} />
        </div>
      </Card>

      {/* ── Ligne 3 col 2 : Montants ── */}
      <Card title="Montants engagés (MAD)" style={{ gridColumn: '2', overflow: 'hidden' }}>
        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <LineChart data={montants_data} color={COLORS_HEX.green} unit="MAD" />
        </div>
      </Card>

      {/* ── Ligne 3 col 3 : Statuts demandes ── */}
      <Card title="Statuts des demandes" style={{ gridColumn: '3', overflow: 'hidden' }}>
        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <DoughnutChart
            labels={statuts_demandes.map(s => s.statut)}
            data={statuts_demandes.map(s => s.total)}
          />
        </div>
      </Card>

      {/* ── Ligne 4 col 1+2 : Top fournisseurs ── */}
      <Card title="Top 5 fournisseurs (MAD TTC)" style={{ gridColumn: '1 / 3', overflow: 'hidden' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 6 }}>
          {top_fournisseurs.map(f => (
            <div key={f.fournisseur} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10, color: '#374151', minWidth: 110, maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.fournisseur}</span>
              <div style={{ flex: 1, height: 6, background: '#f0fdf4', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.round(f.total/maxF*100)}%`, background: '#7c3aed', borderRadius: 3 }} />
              </div>
              <span style={{ fontSize: 10, color: '#6b7280', minWidth: 55, textAlign: 'right' }}>{(f.total/1000).toFixed(0)}k MAD</span>
              <span style={{ fontSize: 10, color: '#9ca3af', minWidth: 30 }}>{f.nb} BC</span>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Ligne 4 col 3 : Utilisateurs par rôle ── */}
      <Card title="Utilisateurs par rôle" style={{ gridColumn: '3', overflow: 'hidden' }}>
        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <DoughnutChart
            labels={users_par_role.map(r => r.role)}
            data={users_par_role.map(r => r.total)}
          />
        </div>
      </Card>

    </div>
  )
}