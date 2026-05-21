// src/pages/comptable/Cheques.jsx
import { useState, useEffect, useCallback, useRef } from 'react'
import api from '../../api/axios'
import ExportImport from '../../components/UI/ExportImport'

const ST_CLS = { en_attente:'badge-amber', encaisse:'badge-green', rejete:'badge-red' }
const ST_LBL = { en_attente:'En attente', encaisse:'Encaissé', rejete:'Rejeté' }

// ── Conversion montant en lettres (français / MAD) ─────────
function numToWords(n) {
  if (!n || isNaN(n)) return ''
  const units  = ['','un','deux','trois','quatre','cinq','six','sept','huit','neuf',
    'dix','onze','douze','treize','quatorze','quinze','seize','dix-sept','dix-huit','dix-neuf']
  const tens   = ['','','vingt','trente','quarante','cinquante','soixante','soixante','quatre-vingt','quatre-vingt']
  const convert = n => {
    if (n === 0) return ''
    if (n < 20)  return units[n]
    if (n < 100) {
      const t = Math.floor(n/10), u = n%10
      if (t === 7) return 'soixante-' + (u===1?'et-onze':units[10+u])
      if (t === 9) return 'quatre-vingt-' + (u===0?'s':units[10+u])
      return tens[t] + (u===1&&t!==8?' et ':u?'-':'') + (u?units[u]:(t===8?'s':''))
    }
    if (n < 1000) {
      const c = Math.floor(n/100)
      return (c===1?'cent':convert(c)+(c===1?'':' cent'))+(n%100?' '+convert(n%100):'')
    }
    if (n < 1000000) {
      const m = Math.floor(n/1000)
      return (m===1?'mille':convert(m)+' mille')+(n%1000?' '+convert(n%1000):'')
    }
    return n.toLocaleString('fr-FR')
  }
  const parts    = Math.abs(n).toFixed(2).split('.')
  const dirhams  = parseInt(parts[0])
  const centimes = parseInt(parts[1])
  let res = convert(dirhams) + (dirhams > 1 ? ' dirhams' : ' dirham')
  if (centimes > 0) res += ' et ' + convert(centimes) + (centimes > 1 ? ' centimes' : ' centime')
  return res.charAt(0).toUpperCase() + res.slice(1)
}

function fmtMontant(v) {
  const n = parseFloat(v)
  if (isNaN(n)) return '_ _ _ , _ _'
  return n.toLocaleString('fr-MA', { minimumFractionDigits:2, maximumFractionDigits:2 })
}

function fmtDate(v) {
  if (!v) return '__/__/____'
  const [y, m, d] = v.split('-')
  return `${d}/${m}/${y}`
}

// ── Visuel chèque Chaabi Bank ─────────────────────────────
function ChequeVisuel({ form }) {
  const num     = form.numero_cheque
  const benef   = form.beneficiaire
  const montant = form.montant
  const date    = form.date_emission
  const ville   = form.ville || 'Casablanca'
  const lettres = numToWords(parseFloat(montant))

  const s = {
    wrap: {
      border: '2px solid #1a5276', borderRadius: 8, overflow: 'hidden',
      fontFamily: "'Courier New', monospace", background: '#fdfcf8',
    },
    header: {
      background: '#1a6b3c', padding: '6px 16px',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    },
    logo: { display: 'flex', alignItems: 'center', gap: 10 },
    logoCircle: {
      width: 32, height: 32, background: '#fff', borderRadius: '50%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    },
    body: {
      padding: '16px 20px',
      backgroundImage: 'repeating-linear-gradient(0deg,transparent,transparent 23px,rgba(26,107,60,.04) 24px)',
    },
    underline: { borderBottom: '1px solid #aaa', minHeight: 20, flex: 1 },
    montantBox: {
      border: '2px solid #1a5276', borderRadius: 4,
      padding: '6px 16px', textAlign: 'center', minWidth: 140,
    },
    rib: {
      background: '#f0f0f0', borderTop: '1px dashed #bbb',
      padding: '6px 16px', display: 'flex',
      justifyContent: 'space-between', alignItems: 'center',
    },
  }

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.logo}>
          <div style={s.logoCircle}>
            <span style={{ color:'#1a6b3c', fontWeight:700, fontSize:13, fontFamily:'sans-serif' }}>CB</span>
          </div>
          <div>
            <div style={{ color:'#fff', fontSize:13, fontWeight:700, fontFamily:'sans-serif', letterSpacing:1 }}>CHAABI BANK</div>
            <div style={{ color:'#a8d5b5', fontSize:9, fontFamily:'sans-serif' }}>Banque Populaire du Maroc</div>
          </div>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ color:'#a8d5b5', fontSize:9, fontFamily:'sans-serif' }}>N° Chèque</div>
          <div style={{ color:'#fff', fontSize:13, letterSpacing:3 }}>
            {num ? num.split('').join(' ') : '_ _ _ _ _ _ _ _ _ _'}
          </div>
        </div>
      </div>

      <div style={s.body}>
        <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:14, borderBottom:'1px solid #ccc', paddingBottom:6 }}>
          <span style={{ fontSize:11, color:'#555', fontFamily:'sans-serif', whiteSpace:'nowrap' }}>Payez contre ce chèque à l'ordre de</span>
          <span style={{ ...s.underline, fontSize:14, fontWeight:700, color:'#1a2744', fontFamily:'sans-serif' }}>
            {benef || '_________________________________'}
          </span>
        </div>

        <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:14 }}>
          <span style={{ fontSize:11, color:'#555', fontFamily:'sans-serif', whiteSpace:'nowrap' }}>La somme de</span>
          <span style={{ ...s.underline, fontSize:12, fontWeight:700, color:'#1a2744', fontFamily:'sans-serif', fontStyle:'italic' }}>
            {lettres || '_________________________________'}
          </span>
        </div>

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', marginBottom:16 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <span style={{ fontSize:11, color:'#555', fontFamily:'sans-serif' }}>À</span>
            <span style={{ fontSize:12, fontWeight:600, color:'#1a2744', borderBottom:'1px solid #aaa', minWidth:80, fontFamily:'sans-serif' }}>
              {ville || '__________'}
            </span>
            <span style={{ fontSize:11, color:'#555', fontFamily:'sans-serif' }}>le</span>
            <span style={{ fontSize:12, fontWeight:600, color:'#1a2744', borderBottom:'1px solid #aaa', minWidth:90, fontFamily:'sans-serif' }}>
              {fmtDate(date)}
            </span>
          </div>
          <div style={s.montantBox}>
            <div style={{ fontSize:9, color:'#666', fontFamily:'sans-serif' }}>MONTANT</div>
            <div style={{ fontSize:18, fontWeight:700, color:'#1a2744', letterSpacing:1 }}>
              {montant ? fmtMontant(montant) : '_ _ _ , _ _'}
            </div>
            <div style={{ fontSize:9, color:'#666', fontFamily:'sans-serif' }}>DIRHAMS</div>
          </div>
        </div>

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end' }}>
          <div>
            <div style={{ fontSize:10, color:'#888', fontFamily:'sans-serif', marginBottom:4 }}>Agence / Banque tirée</div>
            <div style={{ fontSize:11, fontWeight:600, color:'#1a5276', fontFamily:'sans-serif' }}>Chaabi Bank — Maroc</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ borderTop:'1px solid #333', width:160, marginLeft:'auto', marginBottom:4 }} />
            <div style={{ fontSize:10, color:'#888', fontFamily:'sans-serif' }}>Signature du tireur</div>
          </div>
        </div>
      </div>

      <div style={s.rib}>
        <span style={{ fontSize:9, fontFamily:"'Courier New',monospace", color:'#555', letterSpacing:2 }}>
          ⑆ 280 00001 0000000000 00 ⑆
        </span>
        <span style={{ fontSize:9, fontFamily:'sans-serif', color:'#888' }}>CMC7 — Ligne magnétique</span>
      </div>
    </div>
  )
}

// ── Modal Émettre Chèque ──────────────────────────────────
const EMPTY_FORM = {
  numero_cheque: '', banque: 'Chaabi Bank',
  beneficiaire: '', date_emission: new Date().toISOString().split('T')[0],
  date_echeance: '', montant: '', ville: 'Casablanca',
}

function ModalEmettre({ bc, onClose, onSuccess }) {
  const [form, setForm]   = useState({
    ...EMPTY_FORM,
    beneficiaire: bc.fournisseur || '',
    montant:      bc.montant_ttc || '',
  })
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState('')

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async () => {
    if (!form.numero_cheque || !form.beneficiaire || !form.montant) {
      setError('Numéro, bénéficiaire et montant sont obligatoires.')
      return
    }
    setSaving(true); setError('')
    try {
      const res = await api.post(`/comptable/bons-commande/${bc.id}/cheque`, form)
      onSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur serveur.')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: '100%', boxSizing: 'border-box',
    border: '1px solid #d1fae5', borderRadius: 8,
    padding: '7px 11px', fontSize: 13, outline: 'none',
    background: '#f9fafb', color: '#111827',
  }
  const labelStyle = {
    fontSize: 11, fontWeight: 600, color: '#374151',
    textTransform: 'uppercase', letterSpacing: '.06em',
    display: 'block', marginBottom: 4,
  }

  return (
    <div style={{
      position:'fixed', inset:0, background:'rgba(0,0,0,.45)',
      display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, overflowY:'auto',
    }}>
      <div style={{
        background:'#fff', borderRadius:14, padding:24,
        width: 680, maxWidth:'96vw', maxHeight:'96vh', overflowY:'auto',
        boxShadow:'0 24px 80px rgba(0,0,0,.22)',
        display:'flex', flexDirection:'column', gap:16,
      }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <h2 style={{ fontSize:15, fontWeight:700, color:'#0f172a', margin:0 }}>
            💳 Émettre un chèque — {bc.reference}
          </h2>
          <button onClick={onClose} style={{ border:'none', background:'none', fontSize:20, cursor:'pointer', color:'#6b7280' }}>×</button>
        </div>

        <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'10px 14px', fontSize:12 }}>
          <strong>BC :</strong> {bc.reference} &nbsp;·&nbsp;
          <strong>Fournisseur :</strong> {bc.fournisseur} &nbsp;·&nbsp;
          <strong style={{ color:'#15803d' }}>Montant TTC : {Number(bc.montant_ttc).toLocaleString('fr-FR')} MAD</strong>
          <br/>
          <span style={{ color:'#15803d', fontSize:11 }}>
            ✅ La Facture et le Bon de Livraison seront générés automatiquement.
          </span>
        </div>

        <ChequeVisuel form={form} />

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div>
            <label style={labelStyle}>N° Chèque <span style={{ color:'#dc2626' }}>*</span></label>
            <input value={form.numero_cheque} onChange={f('numero_cheque')} placeholder="0012345678" maxLength={10}
              style={{ ...inputStyle, fontFamily:"'Courier New',monospace", letterSpacing:2 }} />
          </div>
          <div>
            <label style={labelStyle}>Banque</label>
            <input value={form.banque} onChange={f('banque')} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Bénéficiaire <span style={{ color:'#dc2626' }}>*</span></label>
            <input value={form.beneficiaire} onChange={f('beneficiaire')} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Ville d'émission</label>
            <input value={form.ville} onChange={f('ville')} placeholder="Casablanca" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Montant (MAD) <span style={{ color:'#dc2626' }}>*</span></label>
            <input type="number" value={form.montant} onChange={f('montant')} placeholder="0.00" min="0" step="0.01"
              style={{ ...inputStyle, fontWeight:700, fontSize:14 }} />
          </div>
          <div>
            <label style={labelStyle}>Montant en lettres</label>
            <input readOnly value={numToWords(parseFloat(form.montant))}
              style={{ ...inputStyle, background:'#f1f5f9', color:'#64748b', fontSize:11, fontStyle:'italic' }} />
          </div>
          <div>
            <label style={labelStyle}>Date d'émission <span style={{ color:'#dc2626' }}>*</span></label>
            <input type="date" value={form.date_emission} onChange={f('date_emission')} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Date d'échéance</label>
            <input type="date" value={form.date_echeance} onChange={f('date_echeance')} style={inputStyle} />
          </div>
        </div>

        {error && (
          <div style={{ background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:8, padding:'8px 12px', fontSize:12, color:'#b91c1c' }}>
            {error}
          </div>
        )}

        <div style={{ display:'flex', justifyContent:'flex-end', gap:10 }}>
          <button onClick={onClose} style={{
            padding:'8px 20px', borderRadius:8, border:'1px solid #e5e7eb',
            background:'#f9fafb', fontSize:13, cursor:'pointer', color:'#374151',
          }}>Annuler</button>
          <button onClick={handleSubmit} disabled={saving} style={{
            padding:'8px 20px', borderRadius:8, border:'none',
            background: saving ? '#86efac' : '#16a34a',
            color:'#fff', fontSize:13, fontWeight:600,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}>
            {saving ? 'Émission…' : '💳 Émettre le chèque'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page principale ───────────────────────────────────────
export default function ComptableCheques() {
  const [cheques,     setCheques]     = useState([])
  const [bonsValides, setBonsValides] = useState([])
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState('')
  const [filterSt,    setFilterSt]    = useState('')
  const [modal,       setModal]       = useState(null)
  const [selected,    setSelected]    = useState(null)
  const [lastResult,  setLastResult]  = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, b] = await Promise.all([
        api.get('/cheques'),
        api.get('/comptable/bons-commande'),
      ])
      setCheques(c.data.data || [])
      setBonsValides(b.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = cheques.filter(c => {
    const ok1 = !search ||
      c.numero_cheque?.toLowerCase().includes(search.toLowerCase()) ||
      c.banque?.toLowerCase().includes(search.toLowerCase()) ||
      c.beneficiaire?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || c.statut === filterSt
    return ok1 && ok2
  })

  const encaisser = async cheque => {
    try {
      await api.post(`/comptable/cheques/${cheque.id}/encaisser`)
      load()
      alert('✅ Chèque encaissé ! La facture associée est maintenant marquée comme payée.')
    } catch (e) { alert(e.response?.data?.message || 'Erreur') }
  }

  const stats = {
    total:    cheques.length,
    attente:  cheques.filter(c => c.statut === 'en_attente').length,
    encaisse: cheques.filter(c => c.statut === 'encaisse').length,
    montant:  cheques.filter(c => c.statut === 'en_attente').reduce((s,c) => s + Number(c.montant||0), 0),
  }

  return (
    <div className="crud-page">

      <div className="crud-header">
        <div>
          <h1>Chèques</h1>
          <p>
            {stats.total} chèque(s) · {stats.attente} en attente ·{' '}
            {stats.encaisse} encaissé(s) · Montant en att.: {stats.montant.toLocaleString('fr-FR')} MAD
          </p>
        </div>
      </div>

      {/* ✅ Export / Import chèques */}
      <ExportImport type="cheques" label="Chèques" />

      {/* Info flux */}
      <div style={{
        background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8,
        padding:'10px 14px', marginBottom:8, fontSize:11, color:'#15803d',
      }}>
        💳 <strong>Flux :</strong> Sélectionner un BC validé → Émettre un chèque →
        <strong> Facture + Bon de Livraison générés automatiquement</strong> →
        Encaisser le chèque → Facture marquée payée
      </div>

      {/* BC validés en attente de chèque */}
      {bonsValides.length > 0 && (
        <div style={{ marginBottom:12 }}>
          <p style={{ fontSize:12, fontWeight:700, color:'var(--text-1)', marginBottom:8 }}>
            📋 Bons de commande validés — en attente de chèque ({bonsValides.length})
          </p>
          <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
            {bonsValides.map(bc => (
              <div key={bc.id} style={{
                background:'#fffbeb', border:'1px solid #fde68a', borderRadius:8,
                padding:'10px 14px', display:'flex', alignItems:'center',
                justifyContent:'space-between', gap:12,
              }}>
                <div>
                  <code style={{ fontSize:11 }}>{bc.reference}</code>
                  <span style={{ fontSize:11, color:'var(--text-3)', marginLeft:8 }}>{bc.fournisseur}</span>
                  <span style={{ fontSize:11, fontWeight:700, color:'#92400e', marginLeft:8 }}>
                    {Number(bc.montant_ttc).toLocaleString('fr-FR')} MAD
                  </span>
                  {bc.demande && (
                    <span style={{ fontSize:10, color:'var(--text-3)', marginLeft:8 }}>· {bc.demande.objet}</span>
                  )}
                </div>
                <button className="btn-action primary sm" onClick={() => { setSelected(bc); setModal('emettre') }}>
                  💳 Émettre chèque
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtres */}
      <div className="filter-row">
        <input className="search-inp" placeholder="N° chèque, banque, bénéficiaire..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(ST_LBL).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search||filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
      </div>

      {/* Tableau */}
      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>N° Chèque</th><th>BC Lié</th><th>Banque</th><th>Bénéficiaire</th>
                <th>Montant</th><th>Émission</th><th>Échéance</th><th>Statut</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={9} className="empty-state">Aucun chèque trouvé</td></tr>
                : filtered.map(c => (
                  <tr key={c.id}>
                    <td><code>{c.numero_cheque}</code></td>
                    <td><code style={{ fontSize:10 }}>{c.bon_commande?.reference || '—'}</code></td>
                    <td><strong>{c.banque}</strong></td>
                    <td>{c.beneficiaire}</td>
                    <td><strong>{Number(c.montant).toLocaleString('fr-FR')} MAD</strong></td>
                    <td>{c.date_emission ? new Date(c.date_emission).toLocaleDateString('fr-FR') : '—'}</td>
                    <td style={{
                      color: c.statut==='en_attente' && c.date_echeance && new Date(c.date_echeance)<new Date()
                        ? '#b91c1c' : 'inherit'
                    }}>
                      {c.date_echeance ? new Date(c.date_echeance).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td><span className={`badge ${ST_CLS[c.statut]}`}>{ST_LBL[c.statut]}</span></td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" onClick={() => { setSelected(c); setModal('view') }}>👁</button>
                        {c.statut === 'en_attente' && (
                          <button className="btn-action success sm" onClick={() => encaisser(c)}>✓ Encaisser</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL ÉMETTRE */}
      {modal === 'emettre' && selected && (
        <ModalEmettre
          bc={selected}
          onClose={() => { setModal(null); setSelected(null) }}
          onSuccess={result => { setLastResult(result); setModal('result'); load() }}
        />
      )}

      {/* RÉSULTAT APRÈS ÉMISSION */}
      {modal === 'result' && lastResult && (
        <div className="overlay" onClick={e => e.target===e.currentTarget && setModal(null)}>
          <div className="dialog dialog-md">
            <div className="dialog-head">
              <h3>✅ Chèque émis avec succès !</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'12px 14px' }}>
                  <p style={{ fontSize:12, fontWeight:700, color:'#15803d', marginBottom:6 }}>💳 Chèque créé</p>
                  <div style={{ fontSize:11, color:'var(--text-2)' }}>
                    N° <code>{lastResult.cheque?.numero_cheque}</code> —
                    Banque : <strong>{lastResult.cheque?.banque}</strong> —
                    Montant : <strong>{Number(lastResult.cheque?.montant).toLocaleString('fr-FR')} MAD</strong>
                    <br/>
                    <em style={{ fontSize:11, color:'#15803d' }}>{numToWords(parseFloat(lastResult.cheque?.montant))}</em>
                  </div>
                </div>
                <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:8, padding:'12px 14px' }}>
                  <p style={{ fontSize:12, fontWeight:700, color:'#1d4ed8', marginBottom:6 }}>🧾 Facture générée automatiquement</p>
                  <div style={{ fontSize:11, color:'var(--text-2)' }}>
                    <code>{lastResult.facture?.numero_facture}</code> —
                    <strong> {Number(lastResult.facture?.montant_ttc).toLocaleString('fr-FR')} MAD</strong>
                  </div>
                </div>
                <div style={{ background:'#f5f3ff', border:'1px solid #ddd6fe', borderRadius:8, padding:'12px 14px' }}>
                  <p style={{ fontSize:12, fontWeight:700, color:'#6d28d9', marginBottom:6 }}>📦 Bon de Livraison généré automatiquement</p>
                  <div style={{ fontSize:11, color:'var(--text-2)' }}>
                    <code>{lastResult.bon_livraison?.reference}</code> — Statut : <span className="badge badge-red">Bloqué</span>
                    <br/>
                    <span style={{ fontSize:10, color:'var(--text-3)' }}>Le chef de chantier devra le débloquer à la réception.</span>
                  </div>
                </div>
              </div>
              <div className="dialog-foot">
                <button className="btn-action primary" onClick={() => setModal(null)}>Fermer</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target===e.currentTarget && setModal(null)}>
          <div className="dialog dialog-md">
            <div className="dialog-head">
              <h3>Chèque N° {selected.numero_cheque}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <ChequeVisuel form={{
                numero_cheque: selected.numero_cheque,
                beneficiaire:  selected.beneficiaire,
                montant:       selected.montant,
                date_emission: selected.date_emission,
                ville:         'Casablanca',
                banque:        selected.banque,
              }} />
              <div className="detail-list" style={{ marginTop:12 }}>
                {[
                  ['BC lié',        selected.bon_commande?.reference || '—'],
                  ['Montant',       `${Number(selected.montant).toLocaleString('fr-FR')} MAD`],
                  ['En lettres',    numToWords(parseFloat(selected.montant))],
                  ['Date émission', selected.date_emission ? new Date(selected.date_emission).toLocaleDateString('fr-FR') : '—'],
                  ['Date échéance', selected.date_echeance ? new Date(selected.date_echeance).toLocaleDateString('fr-FR') : '—'],
                  ['Encaissé le',   selected.date_encaissement ? new Date(selected.date_encaissement).toLocaleDateString('fr-FR') : '—'],
                  ['Encaissé par',  selected.encaisseur?.name || '—'],
                ].map(([k,v],i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>
                </div>
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                {selected.statut === 'en_attente' && (
                  <button className="btn-action success" onClick={() => { encaisser(selected); setModal(null) }}>
                    ✓ Encaisser
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}