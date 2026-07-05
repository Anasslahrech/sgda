// src/pages/admin/Dashboard.jsx
import { useEffect, useState, useRef } from 'react'
import api from '../../api/axios'
import { previsionAPI } from '../../api/prevision'
import CalendrierMarocain from '../../components/CalendrierMarocain'

const COLORS_HEX = {
  blue:   { border: '#2563eb', bg: 'rgba(37,99,235,.12)' },
  green:  { border: '#16a34a', bg: 'rgba(22,163,74,.12)' },
  red:    { border: '#dc2626', bg: 'rgba(220,38,38,.12)' },
  amber:  { border: '#d97706', bg: 'rgba(217,119,6,.12)' },
  purple: { border: '#7c3aed', bg: 'rgba(124,58,237,.12)' },
  gray:   { border: '#64748b', bg: 'rgba(100,116,139,.12)' },
}

const PALETTE = ['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#64748b']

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
  const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']
  useChart(ref, {
    type: 'line',
    data: {
      labels: MOIS,
      datasets: [{
        data,
        borderColor: color.border,
        backgroundColor: color.bg,
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: color.border,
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
        hoverOffset: 4,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'right',
          labels: { font: { size: 9 }, boxWidth: 8, padding: 8, color: '#374151' }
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

function PrevisionChart({ historique, previsions, ligneRegression }) {
  const ref = useRef()
  const allLabels = [...historique.map(p => p.label), ...previsions.map(p => p.label)]
  const dataHist = [...historique.map(p => p.valeur), ...previsions.map(() => null)]
  const dataPrev = [
    ...historique.map((_, i) => i === historique.length - 1 ? historique[i].valeur : null),
    ...previsions.map(p => p.valeur),
  ]
  const dataReg = [...ligneRegression, ...previsions.map(() => null)]

  useChart(ref, {
    type: 'line',
    data: {
      labels: allLabels,
      datasets: [
        {
          label: 'Historique',
          data: dataHist,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37,99,235,.08)',
          borderWidth: 2.5,
          pointRadius: 3,
          pointBackgroundColor: '#2563eb',
          tension: 0.3,
          fill: true,
          spanGaps: false,
        },
        {
          label: 'Prévision IA',
          data: dataPrev,
          borderColor: '#d97706',
          backgroundColor: 'rgba(217,119,6,.10)',
          borderWidth: 2.5,
          borderDash: [6, 4],
          pointRadius: 5,
          pointBackgroundColor: '#d97706',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          tension: 0.3,
          fill: true,
          spanGaps: false,
        },
        {
          label: 'Tendance (régression)',
          data: dataReg,
          borderColor: '#7c3aed',
          borderWidth: 1.5,
          borderDash: [3, 3],
          pointRadius: 0,
          tension: 0,
          fill: false,
          spanGaps: false,
        },
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { font: { size: 10 }, boxWidth: 12, padding: 12, color: '#374151' }
        },
        tooltip: {
          callbacks: {
            label: ctx => {
              if (ctx.raw === null) return null
              const val = ctx.raw >= 1000
                ? (ctx.raw / 1000).toFixed(1) + 'k MAD'
                : ctx.raw.toFixed(0) + ' MAD'
              return ` ${ctx.dataset.label}: ${val}`
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 9 }, color: '#9ca3af', maxRotation: 45 },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,.04)' },
          ticks: {
            font: { size: 9 }, color: '#9ca3af',
            callback: v => v >= 1000 ? (v/1000).toFixed(0) + 'k' : v
          }
        }
      }
    }
  }, [JSON.stringify({ historique, previsions, ligneRegression })])

  return <canvas ref={ref} role="img" aria-label="graphique prévision budgétaire IA" />
}

// ── KPI_COLORS ────────────────────────────────────────────────────────────────
const KPI_COLORS = {
  blue:   { card: 'linear-gradient(135deg,#eff6ff,#dbeafe)', val: '#1d4ed8', sub: '#3b82f6', icon: '#93c5fd', border: '#bfdbfe' },
  purple: { card: 'linear-gradient(135deg,#f5f3ff,#ede9fe)', val: '#6d28d9', sub: '#7c3aed', icon: '#c4b5fd', border: '#ddd6fe' },
  green:  { card: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', val: '#15803d', sub: '#16a34a', icon: '#86efac', border: '#bbf7d0' },
  red:    { card: 'linear-gradient(135deg,#fef2f2,#fee2e2)', val: '#b91c1c', sub: '#dc2626', icon: '#fca5a5', border: '#fecaca' },
  amber:  { card: 'linear-gradient(135deg,#fffbeb,#fef3c7)', val: '#92400e', sub: '#d97706', icon: '#fcd34d', border: '#fde68a' },
  gray:   { card: 'linear-gradient(135deg,#f8fafc,#f1f5f9)', val: '#334155', sub: '#64748b', icon: '#cbd5e1', border: '#e2e8f0' },
}

const KPI_ICONS = {
  blue:   '📋',
  purple: '📦',
  green:  '💰',
  red:    '🧾',
  amber:  '🏦',
  gray:   '👥',
}

function Kpi({ label, value, sub, color = 'blue' }) {
  const c = KPI_COLORS[color]
  return (
    <div style={{
      background: c.card,
      borderRadius: 14,
      padding: '12px 16px',
      border: `1px solid ${c.border}`,
      display: 'flex', flexDirection: 'column', gap: 4,
      position: 'relative',
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0,0,0,.06)',
      transition: 'transform .15s, box-shadow .15s',
    }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.10)' }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)';    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,.06)' }}
    >
      <span style={{
        position: 'absolute', right: 10, top: 8,
        fontSize: 28, opacity: .15, userSelect: 'none', lineHeight: 1,
      }}>{KPI_ICONS[color]}</span>
      <span style={{ fontSize: 9, fontWeight: 700, color: c.sub, textTransform: 'uppercase', letterSpacing: '.08em' }}>{label}</span>
      <span style={{ fontSize: 22, fontWeight: 800, color: c.val, letterSpacing: '-.04em', lineHeight: 1 }}>{value ?? '—'}</span>
      {sub && <span style={{ fontSize: 10, color: c.sub, marginTop: 2, fontWeight: 500 }}>{sub}</span>}
    </div>
  )
}

// ── Card ──────────────────────────────────────────────────────────────────────
function Card({ title, children, style = {}, badge, icon }) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e2e8f0',
      borderRadius: 16,
      padding: '14px 16px',
      display: 'flex', flexDirection: 'column',
      boxShadow: '0 1px 4px rgba(0,0,0,.06)',
      ...style
    }}>
      {title && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {icon && <span style={{ fontSize: 14 }}>{icon}</span>}
            <p style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', letterSpacing: '-.01em', margin: 0 }}>{title}</p>
          </div>
          {badge}
        </div>
      )}
      {children}
    </div>
  )
}

// ── Badge R² ─────────────────────────────────────────────────────────────────
function R2Badge({ r2 }) {
  const color = r2 >= 80 ? '#15803d' : r2 >= 50 ? '#d97706' : '#dc2626'
  const bg    = r2 >= 80 ? '#f0fdf4'  : r2 >= 50 ? '#fffbeb'  : '#fef2f2'
  const border= r2 >= 80 ? '#bbf7d0'  : r2 >= 50 ? '#fde68a'  : '#fecaca'
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, color, background: bg,
      border: `1px solid ${border}`, borderRadius: 20,
      padding: '3px 10px', display: 'flex', alignItems: 'center', gap: 4,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, display: 'inline-block' }} />
      Fiabilité R² : {r2}%
    </span>
  )
}

// ── SectionPrevision ─────────────────────────────────────────────────────────
function SectionPrevision() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [annees, setAnnees]   = useState(2)

  useEffect(() => {
    setLoading(true)
    previsionAPI.getPrevision(annees)
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [annees])

  if (loading) return (
    <Card style={{ gridColumn: '1 / -1', minHeight: 80, alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: '#9ca3af', fontSize: 12 }}>Calcul de la prévision IA…</span>
    </Card>
  )

  if (!data || data.historique?.length < 2) return (
    <Card style={{ gridColumn: '1 / -1', minHeight: 80, alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: '#9ca3af', fontSize: 12 }}>Données insuffisantes pour la prévision (minimum 2 mois d'historique).</span>
    </Card>
  )

  const {
    historique, previsions, ligne_regression,
    r2, tendance, prevision_prochain_mois, variation_pct,
  } = data

  const tendanceIcon  = tendance === 'hausse' ? '↗' : tendance === 'baisse' ? '↘' : '→'
  const tendanceColor = tendance === 'hausse' ? 'amber' : tendance === 'baisse' ? 'green' : 'gray'
  const variationStr  = `${variation_pct > 0 ? '+' : ''}${variation_pct}% vs mois dernier`

  return (
    <Card
      title="Prévision budgétaire — Intelligence Artificielle"
      icon="🤖"
      badge={<R2Badge r2={r2} />}
      style={{ gridColumn: '1 / -1' }}
    >
      {/* KPIs IA */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 14 }}>

        {previsions.slice(0, 3).map((p, i) => {
          const ctx = p.contexte ?? {}
          const tags = [
            ctx.ramadan       && '🌙 Ramadan',
            ctx.aid_fitr      && '🎉 Aïd Al Fitr',
            ctx.aid_adha      && '🐑 Aïd Al Adha',
            ctx.nb_feries > 0 && `📅 ${ctx.nb_feries} férié(s)`,
          ].filter(Boolean)
          const sub = [i === 0 && variationStr, ...tags].filter(Boolean).join(' · ') || 'Mois standard'
          return (
            <Kpi
              key={p.label}
              label={`Prévision ${p.label}`}
              value={`${(p.valeur / 1000).toFixed(1)}k MAD`}
              sub={sub}
              color="amber"
            />
          )
        })}

        <Kpi
          label="Tendance détectée"
          value={`${tendanceIcon} ${tendance.charAt(0).toUpperCase() + tendance.slice(1)}`}
          sub="Basé sur l'historique"
          color={tendanceColor}
        />
        <Kpi
          label="Fiabilité modèle R²"
          value={`${r2}%`}
          sub={r2 >= 80 ? 'Très fiable' : r2 >= 50 ? 'Fiable' : 'Indicatif'}
          color={r2 >= 80 ? 'green' : r2 >= 50 ? 'amber' : 'red'}
        />
      </div>

      {/* Sélecteur historique */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, padding: '6px 10px', background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
        <span style={{ fontSize: 10, color: '#6b7280', fontWeight: 600 }}>Historique analysé :</span>
        {[1, 2, 3].map(a => (
          <button
            key={a}
            onClick={() => setAnnees(a)}
            style={{
              fontSize: 10, padding: '4px 12px', borderRadius: 20, cursor: 'pointer',
              border: '1.5px solid',
              borderColor : annees === a ? '#7c3aed' : '#e2e8f0',
              background  : annees === a ? '#7c3aed' : '#fff',
              color       : annees === a ? '#fff'    : '#6b7280',
              fontWeight  : 600,
              transition  : 'all .15s',
            }}
          >
            {a} an{a > 1 ? 's' : ''}
          </button>
        ))}
        <span style={{ fontSize: 10, color: '#9ca3af', marginLeft: 'auto' }}>
          {historique.length} mois d'historique · Algorithme : {data.algorithme ?? 'Random Forest'}
        </span>
      </div>

      {/* Graphique */}
      <div style={{ height: 240, position: 'relative', background: '#fafafa', borderRadius: 10, padding: '8px 4px' }}>
        <PrevisionChart historique={historique} previsions={previsions} ligneRegression={ligne_regression} />
      </div>

      <CalendrierMarocain
  defaultYear={previsions[0]?.annee}
  defaultMonth={previsions[0]?.mois}
/>

      {/* Légende */}
      <div style={{
        marginTop: 10, padding: '8px 14px', background: '#f8fafc',
        borderRadius: 8, border: '1px solid #e2e8f0',
        fontSize: 10, color: '#6b7280',
        display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 3, background: '#2563eb', display: 'inline-block', borderRadius: 2 }} />
          Dépenses réelles
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 3, background: '#d97706', display: 'inline-block', borderRadius: 2 }} />
          Prévisions IA
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 3, background: '#7c3aed', display: 'inline-block', borderRadius: 2 }} />
          Droite de régression
        </span>
        <span style={{ marginLeft: 'auto', color: '#d97706', fontWeight: 600 }}>
          ⚠️ Prévision indicative — basée sur les tendances des bons de commande.
        </span>
      </div>
    </Card>
  )
}

// ── SectionAnomalies ──────────────────────────────────────────────────────────
function SectionAnomalies() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [annees, setAnnees]   = useState(2)

  useEffect(() => {
    setLoading(true)
    previsionAPI.getAnomalies(annees)
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [annees])

  if (loading) return (
    <Card style={{ gridColumn: '1 / -1', minHeight: 60, alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: '#9ca3af', fontSize: 12 }}>Analyse des anomalies en cours…</span>
    </Card>
  )

  if (!data) return null

  const aucuneAnomalie = !data.nb_anomalies || data.nb_anomalies === 0

  return (
    <Card
      icon={aucuneAnomalie ? '✅' : '🚨'}
      title={
        aucuneAnomalie
          ? `Anomalies budgétaires — Aucune anomalie détectée`
          : `Anomalies budgétaires — ${data.nb_anomalies} mois suspect${data.nb_anomalies > 1 ? 's' : ''}`
      }
      style={{ gridColumn: '1 / -1' }}
      badge={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Sélecteur années */}
          <div style={{ display: 'flex', gap: 4 }}>
            {[1, 2, 3].map(a => (
              <button
                key={a}
                onClick={() => setAnnees(a)}
                style={{
                  fontSize: 10, padding: '3px 10px', borderRadius: 20, cursor: 'pointer',
                  border: '1.5px solid',
                  borderColor : annees === a ? '#dc2626' : '#e2e8f0',
                  background  : annees === a ? '#dc2626' : '#fff',
                  color       : annees === a ? '#fff'    : '#6b7280',
                  fontWeight  : 600,
                  transition  : 'all .15s',
                }}
              >
                {a} an{a > 1 ? 's' : ''}
              </button>
            ))}
          </div>
          {/* Badge taux */}
          <span style={{
            fontSize: 10, fontWeight: 700,
            background: aucuneAnomalie ? '#f0fdf4' : '#fef2f2',
            color      : aucuneAnomalie ? '#15803d' : '#b91c1c',
            border     : `1px solid ${aucuneAnomalie ? '#bbf7d0' : '#fecaca'}`,
            borderRadius: 20, padding: '3px 10px',
          }}>
            {aucuneAnomalie
              ? `${data.mois_analyses} mois analysés — tout normal`
              : `${data.taux_anomalie}% des mois · ${data.mois_analyses} analysés`
            }
          </span>
        </div>
      }
    >
      {aucuneAnomalie ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}>
          <span style={{ fontSize: 12, color: '#15803d', fontWeight: 500 }}>
            Aucun pic ni chute inhabituelle détecté sur les {data.mois_analyses} derniers mois. Les dépenses suivent une tendance normale.
          </span>
        </div>
      ) : (
        <>
          {/* Résumé KPIs anomalies */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
            <Kpi
              label="Anomalies critiques"
              value={data.anomalies.filter(a => a.severite === 'critique').length}
              sub="Pics ou chutes extrêmes"
              color="red"
            />
            <Kpi
              label="Anomalies warning"
              value={data.anomalies.filter(a => a.severite === 'warning').length}
              sub="Dépenses inhabituelles"
              color="amber"
            />
            <Kpi
              label="Taux d'anomalie"
              value={`${data.taux_anomalie}%`}
              sub={`sur ${data.mois_analyses} mois`}
              color="purple"
            />
          </div>

          {/* Liste détaillée de tous les mois */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {data.resultats.map(r => {
              const bgColor   = r.severite === 'critique' ? '#fef2f2'
                              : r.severite === 'warning'  ? '#fffbeb' : '#f8fafc'
              const bdColor   = r.severite === 'critique' ? '#fecaca'
                              : r.severite === 'warning'  ? '#fde68a' : '#e2e8f0'
              const badgeBg   = r.severite === 'critique' ? '#dc2626'
                              : r.severite === 'warning'  ? '#d97706' : '#16a34a'
              const barWidth  = Math.min(100, Math.abs(r.score) * 400)

              return (
                <div key={r.label} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '8px 12px', borderRadius: 10,
                  background: bgColor,
                  border: `1px solid ${bdColor}`,
                  transition: 'box-shadow .15s',
                }}>
                  {/* Mois */}
                  <span style={{ fontSize: 11, fontWeight: 700, minWidth: 58, color: '#374151' }}>
                    {r.label}
                  </span>

                  {/* Montant */}
                  <span style={{ fontSize: 12, fontWeight: 700, minWidth: 80, color: '#1e293b' }}>
                    {(r.valeur / 1000).toFixed(1)}k MAD
                  </span>

                  {/* Variation */}
                  <span style={{
                    fontSize: 10, fontWeight: 600, minWidth: 64,
                    color: r.variation_pct > 20  ? '#b45309'
                         : r.variation_pct < -20 ? '#15803d' : '#64748b',
                  }}>
                    {r.variation_pct > 0 ? '+' : ''}{r.variation_pct}%
                  </span>

                  {/* Barre de score anomalie */}
                  <div style={{ flex: 1, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${barWidth}%`,
                      background: badgeBg,
                      borderRadius: 3,
                      transition: 'width .6s ease',
                    }} />
                  </div>

                  {/* Score numérique */}
                  <span style={{ fontSize: 10, color: '#94a3b8', minWidth: 52, textAlign: 'right' }}>
                    score {r.score}
                  </span>

                  {/* Badge sévérité */}
                  <span style={{
                    fontSize: 10, fontWeight: 700,
                    padding: '3px 10px', borderRadius: 20,
                    background: badgeBg,
                    color: '#fff',
                    minWidth: 58, textAlign: 'center',
                  }}>
                    {r.severite}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Note bas de page */}
          <div style={{
            marginTop: 10, padding: '6px 12px', background: '#fef2f2',
            borderRadius: 8, border: '1px solid #fecaca',
            fontSize: 10, color: '#b91c1c', fontWeight: 500,
          }}>
            ⚠️ Les anomalies critiques sont enregistrées dans les logs Laravel. Vérifiez les bons de commande de ces mois pour identifier la cause.
          </div>
        </>
      )}
    </Card>
  )
}

// ── Page principale ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [data, setData]       = useState(null)
  const [year, setYear]       = useState(new Date().getFullYear())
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

  const { kpis, demandes_data, montants_data, statuts_demandes, users_par_role, top_fournisseurs } = data
  const maxF = Math.max(...top_fournisseurs.map(f => f.total), 1)

  return (
    <div style={{
      height: '100%',
      display: 'grid',
      gridTemplateRows: 'auto auto auto auto auto auto',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: 12,
      overflow: 'auto',
      padding: '4px 2px 16px',
    }}>

      {/* ── Ligne 1 : titre + année ── */}
      <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', letterSpacing: '-.03em', margin: 0 }}>
            Tableau de bord — Administration
          </h1>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0', fontWeight: 500 }}>Vue globale du système</p>
        </div>
        <select
          value={year}
          onChange={e => setYear(Number(e.target.value))}
          style={{ fontSize: 12, padding: '6px 12px', border: '1.5px solid #bbf7d0', borderRadius: 10, background: '#f0fdf4', color: '#166534', cursor: 'pointer', fontWeight: 600, outline: 'none' }}
        >
          {[2026,2025,2024,2023].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* ── Ligne 2 : 6 KPIs ── */}
      <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 10 }}>
        <Kpi label="Demandes totales"   value={kpis.total_demandes}    sub={`${kpis.demandes_validees} validées`} color="blue" />
        <Kpi label="Bons de commande"   value={kpis.total_commandes}   color="purple" />
        <Kpi label="Montant total TTC"  value={`${(kpis.montant_total/1000).toFixed(0)}k`} sub="MAD TTC" color="green" />
        <Kpi label="Factures impayées"  value={kpis.factures_impayees} sub={`${(kpis.montant_impaye/1000).toFixed(0)}k MAD`} color="red" />
        <Kpi label="Chèques en attente" value={kpis.cheques_en_attente} color="amber" />
        <Kpi label="Utilisateurs"       value={kpis.total_users}        color="gray" />
      </div>

      {/* ── Ligne 3 : 3 graphiques ── */}
      <Card title="Évolution des demandes" icon="📈" style={{ gridColumn: '1' }}>
        <div style={{ height: 160, position: 'relative' }}>
          <LineChart data={demandes_data} color={COLORS_HEX.blue} />
        </div>
      </Card>

      <Card title="Montants engagés (MAD)" icon="💹" style={{ gridColumn: '2' }}>
        <div style={{ height: 160, position: 'relative' }}>
          <LineChart data={montants_data} color={COLORS_HEX.green} unit="MAD" />
        </div>
      </Card>

      <Card title="Statuts des demandes" icon="🥧" style={{ gridColumn: '3' }}>
        <div style={{ height: 160, position: 'relative' }}>
          <DoughnutChart labels={statuts_demandes.map(s => s.statut)} data={statuts_demandes.map(s => s.total)} />
        </div>
      </Card>

      {/* ── Ligne 4 ── */}
      <Card title="Top 5 fournisseurs (MAD TTC)" icon="🏭" style={{ gridColumn: '1 / 3' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {top_fournisseurs.map((f, i) => (
            <div key={f.fournisseur} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{
                fontSize: 9, fontWeight: 800, color: '#fff',
                background: PALETTE[i] || '#94a3b8',
                borderRadius: 6, width: 18, height: 18,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>{i + 1}</span>
              <span style={{ fontSize: 10, color: '#374151', minWidth: 100, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>{f.fournisseur}</span>
              <div style={{ flex: 1, height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${Math.round(f.total/maxF*100)}%`,
                  background: `linear-gradient(90deg, ${PALETTE[i] || '#94a3b8'}, ${PALETTE[i] || '#94a3b8'}99)`,
                  borderRadius: 4,
                  transition: 'width .6s ease',
                }} />
              </div>
              <span style={{ fontSize: 10, color: '#374151', minWidth: 60, textAlign: 'right', fontWeight: 700 }}>{(f.total/1000).toFixed(0)}k MAD</span>
              <span style={{ fontSize: 9, color: '#94a3b8', minWidth: 28, fontWeight: 500 }}>{f.nb} BC</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Utilisateurs par rôle" icon="👥" style={{ gridColumn: '3' }}>
        <div style={{ height: 160, position: 'relative' }}>
          <DoughnutChart labels={users_par_role.map(r => r.role)} data={users_par_role.map(r => r.total)} />
        </div>
      </Card>

      {/* ── Ligne 5 : Prévision IA ── */}
      <SectionPrevision />

      {/* ── Ligne 6 : Anomalies IA ── */}
      <SectionAnomalies />

    </div>
  )
}