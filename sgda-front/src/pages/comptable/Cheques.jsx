import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'

// ─── Design tokens (same as dashboards) ───────────────────────────────────────

const STATUS = {
  en_attente: { label: 'En attente', bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
  encaisse:   { label: 'Encaissé',   bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  rejete:     { label: 'Rejeté',     bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
}

const KPI = {
  blue:   { bg: '#eff6ff', val: '#1d4ed8', sub: '#2563eb', border: '#bfdbfe' },
  amber:  { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  green:  { bg: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
  red:    { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
}

// ─── Shared primitives ────────────────────────────────────────────────────────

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
        <p style={{ fontSize: 22, fontWeight: 800, color: c.val, letterSpacing: '-.05em', lineHeight: 1 }}>{value ?? '—'}</p>
        {sub && <p style={{ fontSize: 10, color: c.sub, marginTop: 3 }}>{sub}</p>}
      </div>
    </div>
  )
}

function FormField({ label, required, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em' }}>
        {label}{required && ' *'}
      </label>
      {children}
    </div>
  )
}

const inputStyle = {
  width: '100%', border: '1px solid #e2e8f0', borderRadius: 8,
  padding: '7px 10px', fontSize: 12, color: '#0f172a', outline: 'none', background: '#fff',
}

function Modal({ open, onClose, title, size = 'md', children }) {
  if (!open) return null
  const w = size === 'lg' ? 640 : 380
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 50, backdropFilter: 'blur(2px)',
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, padding: 24,
        width: w, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,.15)',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {title}
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, width: 26, height: 26, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  paiement_id: '', numero_cheque: '', banque: '',
  beneficiaire: '', montant: '', date_emission: '', date_echeance: '',
}

export default function ComptableCheques() {
  const [cheques,    setCheques]    = useState([])
  const [paiements,  setPaiements]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [filter,     setFilter]     = useState('all')   // 'all' | 'en_attente' | 'encaisse'
  const [search,     setSearch]     = useState('')
  const [modal,      setModal]      = useState(false)
  const [detail,     setDetail]     = useState(null)
  const [encaissId,  setEncaissId]  = useState(null)
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState('')
  const [form,       setForm]       = useState(EMPTY_FORM)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, p] = await Promise.all([api.get('/cheques'), api.get('/paiements')])
      const payload = c.data?.data
      setCheques(payload?.data || payload || [])
      const all = p.data?.data || []
      setPaiements(all.filter(x => x.type_paiement === 'cheque'))
    } catch {
      setCheques([]); setPaiements([])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const resetForm = () => setForm(EMPTY_FORM)

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      await api.post('/cheques', form)
      setModal(false); resetForm(); load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création')
    } finally { setSaving(false) }
  }

  const encaisser = async () => {
    try {
      await api.post(`/cheques/${encaissId}/encaisser`)
      setEncaissId(null); load()
    } catch (e) {
      alert(e.response?.data?.message || 'Erreur')
    }
  }

  // Stats
  const stats = {
    total:    cheques.length,
    attente:  cheques.filter(c => c.statut === 'en_attente').length,
    encaisse: cheques.filter(c => c.statut === 'encaisse').length,
    montant:  cheques.filter(c => c.statut === 'en_attente').reduce((s, c) => s + Number(c.montant || 0), 0),
  }

  // Filtered rows
  const now = new Date()
  const rows = cheques.filter(c => {
    if (filter !== 'all' && c.statut !== filter) return false
    if (search) {
      const q = search.toLowerCase()
      return [c.numero_cheque, c.banque, c.beneficiaire].some(v => v?.toLowerCase().includes(q))
    }
    return true
  })

  // ─── Filter button style ────────────────────────────────────────────────────
  const filterStyle = (key) => ({
    background: filter === key ? '#fffbeb' : '#fff',
    border: `1px solid ${filter === key ? '#fde68a' : '#e2e8f0'}`,
    color: filter === key ? '#92400e' : '#64748b',
    borderRadius: 8, padding: '5px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer',
  })

  return (
    <div style={{
      height: '100%', display: 'grid',
      gridTemplateRows: 'auto auto auto 1fr',
      gap: 10, overflow: 'hidden',
    }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>Chèques</h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>Gestion et encaissement des chèques</p>
        </div>
        <span style={{
          fontSize: 10, fontWeight: 600, color: 'var(--green-darker)',
          background: 'var(--green-pale)', border: '1px solid var(--border-mid)',
          padding: '4px 10px', borderRadius: 7,
        }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
      </div>

      {/* ── KPIs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        <Kpi label="Total chèques"   value={stats.total}    sub="enregistrés"  color="blue"
          icon="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        <Kpi label="En attente"      value={stats.attente}  sub="à encaisser"  color="amber"
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="Encaissés"       value={stats.encaisse} sub="traités"      color="green"
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi
          label="Montant en att."
          value={stats.montant > 0 ? `${(stats.montant / 1000).toFixed(0)}k` : '0'}
          sub="MAD"
          color="red"
          icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </div>

      {/* ── Toolbar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Search */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '5px 10px',
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="N° chèque, banque, bénéficiaire…"
              style={{ border: 'none', outline: 'none', fontSize: 12, color: '#0f172a', background: 'transparent', width: 200 }}
            />
          </div>
          {/* Filters */}
          <button style={filterStyle('all')}        onClick={() => setFilter('all')}>Tous</button>
          <button style={filterStyle('en_attente')} onClick={() => setFilter('en_attente')}>En attente</button>
          <button style={filterStyle('encaisse')}   onClick={() => setFilter('encaisse')}>Encaissés</button>
        </div>
        <button
          onClick={() => { resetForm(); setError(''); setModal(true) }}
          style={{
            background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8,
            padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          Nouveau chèque
        </button>
      </div>

      {/* ── Table ── */}
      <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
        {/* Head */}
        <table style={{ width: '100%', borderCollapse: 'collapse', flexShrink: 0 }}>
          <thead style={{ background: 'var(--green-pale)', borderBottom: '1px solid var(--border-light)' }}>
            <tr>
              {['N° Chèque', 'Banque', 'Bénéficiaire', 'Montant', 'Émission', 'Échéance', 'Statut', ''].map(h => (
                <th key={h} style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.06em', padding: '9px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
        </table>
        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>Chargement…</div>
          ) : !rows.length ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>Aucun chèque trouvé</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {rows.map((r, i) => {
                  const late = r.date_echeance && new Date(r.date_echeance) < now && r.statut === 'en_attente'
                  return (
                    <tr key={r.id} style={{ borderBottom: i < rows.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                      <td style={{ padding: '9px 14px', fontFamily: 'monospace', fontSize: 11, color: '#475569' }}>{r.numero_cheque}</td>
                      <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>{r.banque}</td>
                      <td style={{ padding: '9px 14px', fontSize: 12, color: 'var(--text-1)' }}>{r.beneficiaire}</td>
                      <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>{Number(r.montant).toLocaleString('fr-FR')} MAD</td>
                      <td style={{ padding: '9px 14px', fontSize: 12, color: 'var(--text-3)' }}>
                        {r.date_emission ? new Date(r.date_emission).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td style={{ padding: '9px 14px', fontSize: 12, color: late ? '#b91c1c' : 'var(--text-1)', fontWeight: late ? 600 : 400 }}>
                        {r.date_echeance ? new Date(r.date_echeance).toLocaleDateString('fr-FR') : '—'}{late ? ' ⚠️' : ''}
                      </td>
                      <td style={{ padding: '9px 14px' }}><Badge statut={r.statut} /></td>
                      <td style={{ padding: '9px 14px' }}>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            onClick={() => setDetail(r)}
                            style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '3px 9px', fontSize: 10, fontWeight: 600, color: '#475569', cursor: 'pointer' }}
                          >👁 Voir</button>
                          {r.statut === 'en_attente' && (
                            <button
                              onClick={() => setEncaissId(r.id)}
                              style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '3px 9px', fontSize: 10, fontWeight: 600, color: '#15803d', cursor: 'pointer' }}
                            >✓ Encaisser</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Modal: Créer ── */}
      <Modal open={modal} onClose={() => { setModal(false); setError('') }} title="Nouveau chèque" size="lg">
        <form onSubmit={handleCreate}>
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', fontSize: 11, color: '#b91c1c', marginBottom: 12 }}>
              {error}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <FormField label="Paiement associé (chèque)" required>
              <select value={form.paiement_id} onChange={f('paiement_id')} required style={inputStyle}>
                <option value="">Sélectionner un paiement</option>
                {paiements.length === 0
                  ? <option disabled>Aucun paiement de type chèque disponible</option>
                  : paiements.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.reference_paiement || `Paiement #${p.id}`} — {Number(p.montant).toLocaleString('fr-FR')} MAD
                    </option>
                  ))
                }
              </select>
            </FormField>
            <FormField label="N° Chèque" required>
              <input style={inputStyle} value={form.numero_cheque} onChange={f('numero_cheque')} placeholder="Ex: 0012345678" required />
            </FormField>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <FormField label="Banque" required>
              <input style={inputStyle} value={form.banque} onChange={f('banque')} placeholder="CIH Bank, Attijariwafa…" required />
            </FormField>
            <FormField label="Bénéficiaire" required>
              <input style={inputStyle} value={form.beneficiaire} onChange={f('beneficiaire')} placeholder="Nom du bénéficiaire" required />
            </FormField>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
            <FormField label="Montant (MAD)" required>
              <input style={inputStyle} type="number" value={form.montant} onChange={f('montant')} placeholder="0.00" required min="0" step="0.01" />
            </FormField>
            <FormField label="Date d'émission" required>
              <input style={inputStyle} type="date" value={form.date_emission} onChange={f('date_emission')} required />
            </FormField>
            <FormField label="Date d'échéance">
              <input style={inputStyle} type="date" value={form.date_echeance} onChange={f('date_echeance')} />
            </FormField>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
            <button type="button" onClick={() => { setModal(false); setError('') }}
              style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 600, color: '#64748b', cursor: 'pointer' }}>
              Annuler
            </button>
            <button type="submit" disabled={saving}
              style={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: saving ? .6 : 1 }}>
              {saving ? 'Enregistrement…' : 'Enregistrer le chèque'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Détail ── */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Chèque N° ${detail?.numero_cheque}`}>
        {detail && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              {[
                ['N° Chèque',     <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{detail.numero_cheque}</span>],
                ['Statut',        <Badge statut={detail.statut} />],
                ['Banque',        detail.banque],
                ['Bénéficiaire',  detail.beneficiaire],
                ['Montant',       <span style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{Number(detail.montant).toLocaleString('fr-FR')} MAD</span>],
                ['Date émission', detail.date_emission ? new Date(detail.date_emission).toLocaleDateString('fr-FR') : '—'],
                ['Échéance',      detail.date_echeance ? new Date(detail.date_echeance).toLocaleDateString('fr-FR') : '—'],
                ['Paiement lié',  detail.paiement?.reference_paiement || `Paiement #${detail.paiement_id}` || '—'],
              ].map(([label, val]) => (
                <div key={label} style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 12px' }}>
                  <p style={{ fontSize: 10, color: '#94a3b8', marginBottom: 3 }}>{label}</p>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>{val}</div>
                </div>
              ))}
            </div>
            {detail.statut === 'en_attente' && (
              <button
                onClick={() => { setDetail(null); setEncaissId(detail.id) }}
                style={{ background: '#15803d', color: '#fff', border: 'none', borderRadius: 8, padding: '9px', fontSize: 12, fontWeight: 600, cursor: 'pointer', width: '100%' }}
              >
                ✓ Encaisser ce chèque
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* ── Modal: Confirmer encaissement ── */}
      <Modal open={!!encaissId} onClose={() => setEncaissId(null)} title="Encaisser le chèque">
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 18, lineHeight: 1.5 }}>
          Confirmez-vous l'encaissement de ce chèque ? Cette action est irréversible.
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={() => setEncaissId(null)}
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 600, color: '#64748b', cursor: 'pointer' }}>
            Annuler
          </button>
          <button onClick={encaisser}
            style={{ background: '#15803d', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
            ✓ Encaisser
          </button>
        </div>
      </Modal>

    </div>
  )
}