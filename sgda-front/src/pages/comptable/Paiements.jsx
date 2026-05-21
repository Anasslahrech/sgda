// src/pages/comptable/Paiements.jsx
import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'
import ExportImport from '../../components/UI/ExportImport'

const STATUS = {
  en_attente: { label: 'En attente', bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
  approuve:   { label: 'Approuvé',   bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  rejete:     { label: 'Rejeté',     bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
}

const KPI = {
  blue:  { bg: '#eff6ff', val: '#1d4ed8', sub: '#2563eb', border: '#bfdbfe' },
  green: { bg: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
  amber: { bg: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  red:   { bg: '#fef2f2', val: '#b91c1c', sub: '#dc2626', border: '#fecaca' },
}

const EMPTY_FORM = {
  bon_commande_id: '',
  montant: '',
  type_paiement: 'virement',
  reference_paiement: '',
  date_paiement: '',
  notes: '',
  // champ chèque
  numero_cheque: '',
  banque: '',
  beneficiaire: '',
  date_emission: '',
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
        <p style={{ fontSize: 22, fontWeight: 800, color: c.val, letterSpacing: '-.05em', lineHeight: 1 }}>{value ?? '—'}</p>
        {sub && <p style={{ fontSize: 10, color: c.sub, marginTop: 3 }}>{sub}</p>}
      </div>
    </div>
  )
}

const MODE_LABEL = { cheque: 'Chèque', virement: 'Virement', espece: 'Espèces' }

const inp = {
  width: '100%', padding: '7px 10px', fontSize: 12,
  border: '1px solid #e2e8f0', borderRadius: 8, outline: 'none',
  boxSizing: 'border-box', background: '#fff', color: '#0f172a',
}
const lbl = { fontSize: 11, fontWeight: 600, color: '#475569', marginBottom: 4, display: 'block' }
const fg   = { display: 'flex', flexDirection: 'column' }

export default function ComptablePaiements() {
  const [paiements,   setPaiements]   = useState([])
  const [bons,        setBons]        = useState([])
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState('')
  const [filterMode,  setFilterMode]  = useState('all')
  const [filterSt,    setFilterSt]    = useState('all')
  const [modal,       setModal]       = useState(false)
  const [form,        setForm]        = useState(EMPTY_FORM)
  const [saving,      setSaving]      = useState(false)
  const [error,       setError]       = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [rP, rB] = await Promise.all([
        api.get('/paiements'),
        api.get('/bons-commande'),
      ])
      const payload = rP.data?.data
      setPaiements(payload?.data || payload || [])
      setBons(rB.data?.data?.data || rB.data?.data || rB.data || [])
    } catch {
      setPaiements([])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const rows = paiements.filter(p => {
    if (filterMode !== 'all' && p.type_paiement !== filterMode) return false
    if (filterSt   !== 'all' && p.statut        !== filterSt)   return false
    if (search) {
      const q = search.toLowerCase()
      return [p.reference_paiement, p.type_paiement, p.createur?.name]
        .some(v => v?.toLowerCase().includes(q))
    }
    return true
  })

  const stats = {
    total:    paiements.length,
    approuve: paiements.filter(p => p.statut === 'approuve').length,
    attente:  paiements.filter(p => p.statut === 'en_attente').length,
    montant:  paiements.filter(p => p.statut === 'approuve')
                       .reduce((s, p) => s + Number(p.montant || 0), 0),
  }

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const openCreate = () => { setForm(EMPTY_FORM); setError(''); setModal(true) }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/paiements', form)
      setModal(false)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création')
    } finally { setSaving(false) }
  }

  const filterBtn = (active) => ({
    background: active ? '#0f172a' : '#fff',
    color:      active ? '#fff'    : '#64748b',
    border:     `1px solid ${active ? '#0f172a' : '#e2e8f0'}`,
    borderRadius: 8, padding: '5px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer',
  })

  // Bon sélectionné → pré-remplir montant
  const handleBonChange = e => {
    const id  = e.target.value
    const bon = bons.find(b => String(b.id) === String(id))
    setForm(p => ({ ...p, bon_commande_id: id, montant: bon ? bon.montant_ttc : '' }))
  }

  return (
    <div style={{
      height: '100%', display: 'grid',
      gridTemplateRows: 'auto auto auto auto 1fr',
      gap: 10, overflow: 'hidden',
    }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>Paiements</h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>Suivi de tous les règlements fournisseurs</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            fontSize: 10, fontWeight: 600, color: 'var(--green-darker)',
            background: 'var(--green-pale)', border: '1px solid var(--border-mid)',
            padding: '4px 10px', borderRadius: 7,
          }}>
            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <button onClick={openCreate} style={{
            background: '#0f172a', color: '#fff', border: 'none',
            borderRadius: 8, padding: '7px 14px', fontSize: 12,
            fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
          }}>
            ＋ Nouveau paiement
          </button>
        </div>
      </div>

      {/* ✅ Export / Import paiements */}
      <ExportImport type="paiements" label="Paiements" />

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        <Kpi label="Total paiements" value={stats.total}    sub="enregistrés" color="blue"
          icon="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        <Kpi label="Approuvés"       value={stats.approuve} sub="validés"     color="green"
          icon="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi label="En attente"      value={stats.attente}  sub="à traiter"   color="amber"
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        <Kpi
          label="Montant approuvé"
          value={stats.montant > 0 ? `${(stats.montant / 1000).toFixed(0)}k` : '0'}
          sub="MAD" color="red"
          icon="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '5px 10px',
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Référence, créateur…"
            style={{ border: 'none', outline: 'none', fontSize: 12, color: '#0f172a', background: 'transparent', width: 180 }}
          />
        </div>

        {['all', 'cheque', 'virement', 'espece'].map(m => (
          <button key={m} style={filterBtn(filterMode === m)} onClick={() => setFilterMode(m)}>
            {m === 'all' ? 'Tous modes' : MODE_LABEL[m]}
          </button>
        ))}

        <div style={{ width: 1, height: 20, background: '#e2e8f0', margin: '0 4px' }} />

        {['all', 'en_attente', 'approuve', 'rejete'].map(s => (
          <button key={s} style={filterBtn(filterSt === s)} onClick={() => setFilterSt(s)}>
            {s === 'all' ? 'Tous statuts' : STATUS[s]?.label ?? s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{
        background: '#fff', border: '1px solid var(--border)',
        borderRadius: 12, display: 'flex', flexDirection: 'column',
        overflow: 'hidden', minHeight: 0,
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', flexShrink: 0 }}>
          <thead style={{ background: 'var(--green-pale)', borderBottom: '1px solid var(--border-light)' }}>
            <tr>
              {['Référence', 'Bon commande', 'Mode', 'Montant', 'Date', 'Soumis par', 'Approuvé par', 'Statut'].map(h => (
                <th key={h} style={{
                  fontSize: 10, fontWeight: 700, color: 'var(--text-3)',
                  textTransform: 'uppercase', letterSpacing: '.06em',
                  padding: '9px 14px', textAlign: 'left', whiteSpace: 'nowrap',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
        </table>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>Chargement…</div>
          ) : !rows.length ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>Aucun paiement trouvé</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} style={{ borderBottom: i < rows.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                    <td style={{ padding: '9px 14px', fontFamily: 'monospace', fontSize: 11, color: '#475569' }}>
                      {r.reference_paiement ?? `#${r.id}`}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 11, color: '#475569' }}>
                      {r.bon_commande?.reference ?? '—'}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>
                      {MODE_LABEL[r.type_paiement] ?? r.type_paiement ?? '—'}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, fontWeight: 700, color: 'var(--text-1)' }}>
                      {Number(r.montant).toLocaleString('fr-FR')} MAD
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: 'var(--text-3)' }}>
                      {r.date_paiement ? new Date(r.date_paiement).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: 'var(--text-1)' }}>
                      {r.createur?.name ?? '—'}
                    </td>
                    <td style={{ padding: '9px 14px', fontSize: 12, color: 'var(--text-3)' }}>
                      {r.approbateur?.name ?? '—'}
                    </td>
                    <td style={{ padding: '9px 14px' }}>
                      <Badge statut={r.statut} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Modal Nouveau Paiement ── */}
      {modal && (
        <div
          onClick={e => e.target === e.currentTarget && setModal(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999,
          }}
        >
          <div style={{
            background: '#fff', borderRadius: 14, width: '100%', maxWidth: 540,
            boxShadow: '0 20px 60px rgba(0,0,0,.2)', display: 'flex', flexDirection: 'column',
            maxHeight: '90vh',
          }}>
            {/* Head */}
            <div style={{
              padding: '14px 20px', borderBottom: '1px solid #f1f5f9',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Nouveau paiement</h3>
              <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#94a3b8' }}>×</button>
            </div>

            {/* Body */}
            <form onSubmit={handleCreate} style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c' }}>
                  {error}
                </div>
              )}

              {/* Bon commande */}
              <div style={fg}>
                <label style={lbl}>Bon de commande *</label>
                <select value={form.bon_commande_id} onChange={handleBonChange} required style={inp}>
                  <option value="">— Sélectionner —</option>
                  {bons.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.reference} — {b.fournisseur} ({Number(b.montant_ttc).toLocaleString('fr-FR')} MAD)
                    </option>
                  ))}
                </select>
              </div>

              {/* Montant + Mode */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={fg}>
                  <label style={lbl}>Montant (MAD) *</label>
                  <input type="number" value={form.montant} onChange={f('montant')} required min="0.01" step="0.01" style={inp} placeholder="0.00" />
                </div>
                <div style={fg}>
                  <label style={lbl}>Mode de paiement *</label>
                  <select value={form.type_paiement} onChange={f('type_paiement')} required style={inp}>
                    <option value="virement">Virement</option>
                    <option value="cheque">Chèque</option>
                    <option value="espece">Espèces</option>
                  </select>
                </div>
              </div>

              {/* Référence + Date */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={fg}>
                  <label style={lbl}>Référence paiement</label>
                  <input value={form.reference_paiement} onChange={f('reference_paiement')} style={inp} placeholder="VIR-2026-001" />
                </div>
                <div style={fg}>
                  <label style={lbl}>Date paiement</label>
                  <input type="date" value={form.date_paiement} onChange={f('date_paiement')} style={inp} />
                </div>
              </div>

              {/* Champs chèque — affichés uniquement si mode = cheque */}
              {form.type_paiement === 'cheque' && (
                <div style={{
                  background: '#fffbeb', border: '1px solid #fde68a',
                  borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 12,
                }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#92400e', marginBottom: 2 }}>Détails du chèque</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={fg}>
                      <label style={lbl}>N° Chèque *</label>
                      <input value={form.numero_cheque} onChange={f('numero_cheque')} required style={inp} placeholder="0012345" />
                    </div>
                    <div style={fg}>
                      <label style={lbl}>Banque *</label>
                      <input value={form.banque} onChange={f('banque')} required style={inp} placeholder="CIH Bank" />
                    </div>
                    <div style={fg}>
                      <label style={lbl}>Bénéficiaire *</label>
                      <input value={form.beneficiaire} onChange={f('beneficiaire')} required style={inp} placeholder="Nom fournisseur" />
                    </div>
                    <div style={fg}>
                      <label style={lbl}>Date émission *</label>
                      <input type="date" value={form.date_emission} onChange={f('date_emission')} required style={inp} />
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div style={fg}>
                <label style={lbl}>Notes</label>
                <textarea value={form.notes} onChange={f('notes')} rows={2} style={{ ...inp, resize: 'vertical' }} placeholder="Remarques éventuelles…" />
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
                <button type="button" onClick={() => setModal(false)} style={{
                  background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8,
                  padding: '7px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#475569',
                }}>Annuler</button>
                <button type="submit" disabled={saving} style={{
                  background: '#0f172a', color: '#fff', border: 'none',
                  borderRadius: 8, padding: '7px 18px', fontSize: 12,
                  fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? .7 : 1,
                }}>
                  {saving ? 'Envoi…' : 'Soumettre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}