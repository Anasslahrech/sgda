// src/components/CalendrierMarocain.jsx
import { useState } from 'react'

// ── Données calendaires (synchronisées avec PrevisionController.php) ─────────
const FERIES_FIXE = {
  1:  [{ jour: 1,  label: 'Nouvel An' }, { jour: 11, label: 'Manifeste de l\'Indépendance' }],
  3:  [{ jour: 3,  label: 'Fête du Trône' }],
  5:  [{ jour: 1,  label: 'Fête du Travail' }, { jour: 23, label: 'Fête Nationale' }],
  7:  [{ jour: 30, label: 'Fête du Trône' }],
  8:  [{ jour: 14, label: 'Oued Ed-Dahab' }, { jour: 20, label: 'Révolution du Roi' }],
  11: [{ jour: 6,  label: 'Marche Verte' }, { jour: 18, label: 'Fête de l\'Indépendance' }],
}

const HIJRI = {
  2025: {
    ramadan:  { debut: [3, 1],  fin: [3, 29] },
    aid_fitr: { debut: [3, 30], fin: [4, 1]  },
    aid_adha: { debut: [6, 6],  fin: [6, 8]  },
  },
  2026: {
    ramadan:  { debut: [2, 18], fin: [3, 19] },
    aid_fitr: { debut: [3, 20], fin: [3, 22] },
    aid_adha: { debut: [5, 27], fin: [5, 29] },
  },
  2027: {
    ramadan:  { debut: [2, 8],  fin: [3, 8]  },
    aid_fitr: { debut: [3, 9],  fin: [3, 11] },
    aid_adha: { debut: [5, 16], fin: [5, 18] },
  },
}

const MOIS_FR    = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
const MOIS_SHORT = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']
const JOURS_COURT = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']

// ── Helpers ───────────────────────────────────────────────────────────────────
function getDayInfo(day, month, year) {
  const feries = (FERIES_FIXE[month] || []).filter(f => f.jour === day)
  const tags   = feries.map(f => ({ type: 'ferie', label: f.label }))

  const h = HIJRI[year]
  if (h) {
    const cur = month * 100 + day
    const check = (key, type, label) => {
      if (!h[key]) return
      const { debut, fin } = h[key]
      if (cur >= debut[0] * 100 + debut[1] && cur <= fin[0] * 100 + fin[1])
        tags.push({ type, label })
    }
    check('ramadan',  'ramadan',  'Ramadan')
    check('aid_fitr', 'aid_fitr', 'Aïd Al Fitr')
    check('aid_adha', 'aid_adha', 'Aïd Al Adha')
  }
  return tags
}

function monthHasEvent(month, year) {
  if (FERIES_FIXE[month]?.length) return true
  const h = HIJRI[year]
  if (!h) return false
  return ['ramadan', 'aid_fitr', 'aid_adha'].some(k => {
    if (!h[k]) return false
    const { debut, fin } = h[k]
    return month >= debut[0] && month <= fin[0]
  })
}

// ── Styles inline constants ───────────────────────────────────────────────────
const TAG_STYLES = {
  ferie:    { background: 'rgba(37,99,235,.12)',  color: '#1d4ed8', border: '1px solid rgba(37,99,235,.25)' },
  ramadan:  { background: 'rgba(217,119,6,.12)',  color: '#92400e', border: '1px solid rgba(217,119,6,.25)' },
  aid_fitr: { background: 'rgba(22,163,74,.12)',  color: '#15803d', border: '1px solid rgba(22,163,74,.25)' },
  aid_adha: { background: 'rgba(212,83,126,.12)', color: '#9f1239', border: '1px solid rgba(212,83,126,.25)' },
}

const DAY_BG = {
  ramadan:  'rgba(217,119,6,.06)',
  aid_fitr: 'rgba(22,163,74,.06)',
  aid_adha: 'rgba(212,83,126,.06)',
  ferie:    'rgba(37,99,235,.06)',
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function CalendrierMarocain({ defaultYear, defaultMonth, onClose }) {
  const today        = new Date()
  const [year, setYear]   = useState(defaultYear ?? today.getFullYear())
  const [month, setMonth] = useState(defaultMonth ?? today.getMonth() + 1)

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  // Calcul des jours du mois
  const firstDOW    = new Date(year, month - 1, 1).getDay()
  const startOffset = firstDOW === 0 ? 6 : firstDOW - 1
  const daysInMonth = new Date(year, month, 0).getDate()

  const cells = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e2e8f0',
      borderRadius: 16,
      padding: '14px 16px',
      boxShadow: '0 1px 4px rgba(0,0,0,.06)',
      gridColumn: '1 / -1',
    }}>

      {/* ── En-tête ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>📅</span>
          <p style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', margin: 0 }}>
            Calendrier marocain — Fêtes &amp; Jours fériés
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Sélecteur année */}
          <select
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            style={{ fontSize: 11, padding: '4px 8px', border: '1.5px solid #e2e8f0', borderRadius: 8, background: '#f8fafc', color: '#374151', cursor: 'pointer', fontWeight: 600, outline: 'none' }}
          >
            {[2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {onClose && (
            <button
              onClick={onClose}
              style={{ fontSize: 10, padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc', color: '#64748b', cursor: 'pointer' }}
            >
              ✕ Fermer
            </button>
          )}
        </div>
      </div>

      {/* ── Onglets mois ── */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
        {MOIS_SHORT.map((label, i) => {
          const m       = i + 1
          const active  = m === month
          const hasEvt  = monthHasEvent(m, year)
          return (
            <button
              key={m}
              onClick={() => setMonth(m)}
              style={{
                fontSize: 10,
                padding: '3px 9px',
                borderRadius: 20,
                cursor: 'pointer',
                fontWeight: 600,
                border: '1.5px solid',
                borderColor: active ? (hasEvt ? '#d97706' : '#2563eb') : (hasEvt ? '#fde68a' : '#e2e8f0'),
                background:  active ? (hasEvt ? '#d97706' : '#2563eb') : (hasEvt ? '#fffbeb' : '#fff'),
                color:       active ? '#fff' : (hasEvt ? '#92400e' : '#64748b'),
                transition: 'all .12s',
              }}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* ── Navigation + titre du mois ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <button
          onClick={prevMonth}
          style={{ fontSize: 13, padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', color: '#374151' }}
        >
          ‹
        </button>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>
          {MOIS_FR[month - 1]} {year}
        </span>
        <button
          onClick={nextMonth}
          style={{ fontSize: 13, padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', color: '#374151' }}
        >
          ›
        </button>
      </div>

      {/* ── Grille jours de la semaine ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, marginBottom: 3 }}>
        {JOURS_COURT.map(j => (
          <div key={j} style={{ fontSize: 9, fontWeight: 700, color: '#9ca3af', textAlign: 'center', padding: '2px 0', textTransform: 'uppercase', letterSpacing: '.06em' }}>
            {j}
          </div>
        ))}
      </div>

      {/* ── Grille des jours ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3 }}>
        {cells.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} />

          const tags    = getDayInfo(day, month, year)
          const isToday = day === today.getDate() && month === today.getMonth() + 1 && year === today.getFullYear()

          // Couleur de fond prioritaire
          const bgType = tags.find(t => t.type !== 'ferie')?.type || (tags.length ? 'ferie' : null)
          const bg     = bgType ? DAY_BG[bgType] : '#fafafa'

          return (
            <div
              key={day}
              style={{
                minHeight: 52,
                background: bg,
                borderRadius: 8,
                border: isToday ? '2px solid #2563eb' : '1px solid #e2e8f0',
                padding: '4px 5px',
                position: 'relative',
                transition: 'box-shadow .12s',
              }}
            >
              <span style={{
                fontSize: 11,
                fontWeight: isToday ? 800 : 600,
                color: isToday ? '#1d4ed8' : '#374151',
                lineHeight: 1,
              }}>
                {day}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 3 }}>
                {tags.map((tag, ti) => (
                  <span
                    key={ti}
                    style={{
                      fontSize: 8,
                      fontWeight: 700,
                      padding: '1px 4px',
                      borderRadius: 6,
                      lineHeight: 1.3,
                      ...TAG_STYLES[tag.type],
                    }}
                  >
                    {tag.label}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Légende ── */}
      <div style={{
        marginTop: 12,
        padding: '8px 12px',
        background: '#f8fafc',
        borderRadius: 8,
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
      }}>
        {[
          { type: 'ferie',    label: 'Jour férié' },
          { type: 'ramadan',  label: 'Ramadan' },
          { type: 'aid_fitr', label: 'Aïd Al Fitr' },
          { type: 'aid_adha', label: 'Aïd Al Adha' },
        ].map(({ type, label }) => (
          <span key={type} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: TAG_STYLES[type].color }}>
            <span style={{
              width: 10, height: 10, borderRadius: 3, display: 'inline-block', flexShrink: 0,
              background: TAG_STYLES[type].background,
              border: TAG_STYLES[type].border,
            }} />
            {label}
          </span>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 10, color: '#94a3b8' }}>
          Données hijri synchronisées avec le backend PHP
        </span>
      </div>
    </div>
  )
}