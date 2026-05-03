
import { useEffect, useRef } from 'react'

// ── Couleurs SGDA ─────────────────────────────────────────────
export const COLORS = {
  blue:   { bg: 'rgba(37,99,235,.15)',  border: '#2563eb' },
  green:  { bg: 'rgba(22,163,74,.15)',  border: '#16a34a' },
  red:    { bg: 'rgba(220,38,38,.15)',  border: '#dc2626' },
  amber:  { bg: 'rgba(217,119,6,.15)', border: '#d97706' },
  purple: { bg: 'rgba(124,58,237,.15)', border: '#7c3aed' },
  gray:   { bg: 'rgba(100,116,139,.15)',border: '#64748b' },
}

const MONTHS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

// ── Hook pour Chart.js ────────────────────────────────────────
function useChart(canvasRef, config, deps) {
  useEffect(() => {
    if (!canvasRef.current || !window.Chart) return
    const ctx   = canvasRef.current.getContext('2d')
    const chart = new window.Chart(ctx, config)
    return () => chart.destroy()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

// ── LineChart ─────────────────────────────────────────────────
export function LineChart({ title, labels = MONTHS, datasets = [], height = 220 }) {
  const ref = useRef(null)

  useChart(ref, {
    type: 'line',
    data: {
      labels,
      datasets: datasets.map(d => ({
        label:           d.label,
        data:            d.data,
        borderColor:     d.color?.border || COLORS.blue.border,
        backgroundColor: d.color?.bg     || COLORS.blue.bg,
        borderWidth:     2,
        pointRadius:     3,
        pointHoverRadius:5,
        tension:         0.4,
        fill:            d.fill !== false,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
        tooltip: { mode: 'index', intersect: false },
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 11 } } },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,.05)' },
          ticks: {
            font: { size: 11 },
            callback: v => datasets[0]?.unit === 'MAD'
              ? (v >= 1000 ? (v/1000).toFixed(0)+'k' : v)
              : v,
          },
        },
      },
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
    },
  }, [JSON.stringify(datasets)])

  return (
    <div className="chart-card">
      {title && <p className="chart-title">{title}</p>}
      <div style={{ height: height+'px', position:'relative' }}>
        <canvas ref={ref} />
      </div>
    </div>
  )
}

// ── BarChart ──────────────────────────────────────────────────
export function BarChart({ title, labels = MONTHS, datasets = [], height = 220, horizontal = false }) {
  const ref = useRef(null)

  useChart(ref, {
    type: 'bar',
    data: {
      labels,
      datasets: datasets.map(d => ({
        label:           d.label,
        data:            d.data,
        backgroundColor: d.color?.bg     || COLORS.blue.bg,
        borderColor:     d.color?.border || COLORS.blue.border,
        borderWidth:     1.5,
        borderRadius:    4,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: horizontal ? 'y' : 'x',
      plugins: {
        legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } },
        tooltip: { mode: 'index', intersect: false },
      },
      scales: {
        x: { grid: { display: horizontal }, ticks: { font: { size: 11 } }, stacked: datasets.length > 1 },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,.05)', display: !horizontal },
          ticks: { font: { size: 11 } },
          stacked: datasets.length > 1,
        },
      },
    },
  }, [JSON.stringify(datasets)])

  return (
    <div className="chart-card">
      {title && <p className="chart-title">{title}</p>}
      <div style={{ height: height+'px', position:'relative' }}>
        <canvas ref={ref} />
      </div>
    </div>
  )
}

// ── DoughnutChart ─────────────────────────────────────────────
export function DoughnutChart({ title, labels = [], data = [], colors = [], height = 200 }) {
  const ref  = useRef(null)
  const defaultColors = [
    COLORS.blue.border, COLORS.green.border, COLORS.amber.border,
    COLORS.red.border,  COLORS.purple.border, COLORS.gray.border,
  ]

  useChart(ref, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.length ? colors : defaultColors.slice(0, data.length),
        borderWidth:     2,
        borderColor:     '#fff',
        hoverOffset:     4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 10, font: { size: 11 }, padding: 10 } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const total = ctx.dataset.data.reduce((a,b)=>a+b, 0)
              const pct   = total ? Math.round(ctx.parsed / total * 100) : 0
              return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`
            },
          },
        },
      },
    },
  }, [JSON.stringify({ labels, data })])

  return (
    <div className="chart-card">
      {title && <p className="chart-title">{title}</p>}
      <div style={{ height: height+'px', position:'relative' }}>
        <canvas ref={ref} />
      </div>
    </div>
  )
}

// ── KpiCard ───────────────────────────────────────────────────
export function KpiCard({ label, value, sub, color = 'blue', icon, trend }) {
  const cls = {
    blue:   'kpi-blue',
    green:  'kpi-green',
    amber:  'kpi-amber',
    red:    'kpi-red',
    purple: 'kpi-purple',
    gray:   'kpi-gray',
  }
  return (
    <div className={`kpi-card ${cls[color] || ''}`}>
      <div className="kpi-top">
        {icon && <span className="kpi-icon">{icon}</span>}
        <span className="kpi-label">{label}</span>
      </div>
      <div className="kpi-value">{value ?? '—'}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
      {trend !== undefined && (
        <div className={`kpi-trend ${trend >= 0 ? 'up' : 'down'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </div>
      )}
    </div>
  )
}

// ── YearSelector ──────────────────────────────────────────────
export function YearSelector({ value, onChange }) {
  const currentYear = new Date().getFullYear()
  const years = [currentYear, currentYear-1, currentYear-2, currentYear-3]
  return (
    <select
      value={value}
      onChange={e => onChange(Number(e.target.value))}
      className="year-select"
    >
      {years.map(y => <option key={y} value={y}>{y}</option>)}
    </select>
  )
}

// ── LoadingChart ──────────────────────────────────────────────
export function LoadingChart({ height = 220 }) {
  return (
    <div className="chart-card">
      <div className="chart-loading" style={{ height: height+'px' }}>
        <div className="chart-spinner" />
      </div>
    </div>
  )
}

// ── ChartGrid ─────────────────────────────────────────────────
export function ChartGrid({ children, cols = 2 }) {
  return (
    <div className={`chart-grid chart-grid-${cols}`}>
      {children}
    </div>
  )
}