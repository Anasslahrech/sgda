// src/pages/comptable/BonsCommande.jsx
import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'
import { useToast } from '../../components/UI/Toast'
import { emitComptableRefresh } from '../../utils/dashboardEvents' 

// ── helpers ───────────────────────────────────────────────────────
const fmt     = v => Number(v || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })
const fmtDate = v => { try { return v ? new Date(v).toLocaleDateString('fr-FR') : '—' } catch { return '—' } }

function numToWords(n) {
  if (!n || isNaN(n)) return ''
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
    'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
  const tens  = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt']
  const conv  = n => {
    if (n === 0)  return ''
    if (n < 20)   return units[n]
    if (n < 100) {
      const t = Math.floor(n / 10), u = n % 10
      if (t === 7) return 'soixante-' + (u === 1 ? 'et-onze' : units[10 + u])
      if (t === 9) return 'quatre-vingt-' + (u === 0 ? 's' : units[10 + u])
      return tens[t] + (u === 1 && t !== 8 ? ' et ' : u ? '-' : '') + (u ? units[u] : (t === 8 ? 's' : ''))
    }
    if (n < 1000) {
      const c = Math.floor(n / 100)
      return (c === 1 ? 'cent' : conv(c) + ' cent') + (n % 100 ? ' ' + conv(n % 100) : '')
    }
    if (n < 1_000_000) {
      const m = Math.floor(n / 1000)
      return (m === 1 ? 'mille' : conv(m) + ' mille') + (n % 1000 ? ' ' + conv(n % 1000) : '')
    }
    return n.toLocaleString('fr-FR')
  }
  const parts = Math.abs(n).toFixed(2).split('.')
  const d = parseInt(parts[0]), c = parseInt(parts[1])
  let r = conv(d) + (d > 1 ? ' dirhams' : ' dirham')
  if (c > 0) r += ' et ' + conv(c) + (c > 1 ? ' centimes' : ' centime')
  return r.charAt(0).toUpperCase() + r.slice(1)
}

// ── Modal overlay base ────────────────────────────────────────────
function Overlay({ children, onClose }) {
  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 1000, overflowY: 'auto', padding: 16 }}
    >
      {children}
    </div>
  )
}

function DialogBox({ children, width = 680 }) {
  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: 24, width,
      maxWidth: '96vw', maxHeight: '96vh', overflowY: 'auto',
      boxShadow: '0 24px 80px rgba(0,0,0,.22)', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {children}
    </div>
  )
}

const INPUT = {
  width: '100%', boxSizing: 'border-box', border: '1px solid #d1d5db',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none',
  background: '#f9fafb', color: '#111827',
}
const LABEL = {
  fontSize: 11, fontWeight: 600, color: '#374151',
  textTransform: 'uppercase', letterSpacing: '.06em',
  display: 'block', marginBottom: 5,
}

// ── Visuel chèque ─────────────────────────────────────────────────
function ChequeVisuel({ form }) {
  const lettres = numToWords(parseFloat(form.montant))
  return (
    <div style={{ border: '2px solid #1a5276', borderRadius: 8, overflow: 'hidden',
      fontFamily: "'Courier New',monospace", background: '#fdfcf8', marginBottom: 14 }}>
      <div style={{ background: '#1a6b3c', padding: '6px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: '#fff', borderRadius: '50%', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, color: '#1a6b3c', fontFamily: 'sans-serif' }}>CB</div>
          <div>
            <div style={{ color: '#fff', fontSize: 13, fontWeight: 700, fontFamily: 'sans-serif', letterSpacing: 1 }}>CHAABI BANK</div>
            <div style={{ color: '#a8d5b5', fontSize: 9, fontFamily: 'sans-serif' }}>Banque Populaire du Maroc</div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: '#a8d5b5', fontSize: 9, fontFamily: 'sans-serif' }}>N° Chèque</div>
          <div style={{ color: '#fff', fontSize: 13, letterSpacing: 3 }}>
            {form.numero_cheque ? form.numero_cheque.split('').join(' ') : '_ _ _ _ _ _ _ _'}
          </div>
        </div>
      </div>
      <div style={{ padding: '12px 18px', backgroundImage: 'repeating-linear-gradient(0deg,transparent,transparent 23px,rgba(26,107,60,.04) 24px)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10, borderBottom: '1px solid #ccc', paddingBottom: 6 }}>
          <span style={{ fontSize: 10, color: '#555', fontFamily: 'sans-serif', whiteSpace: 'nowrap' }}>Payez contre ce chèque à l'ordre de</span>
          <span style={{ borderBottom: '1px solid #aaa', flex: 1, fontSize: 13, fontWeight: 700, color: '#1a2744', fontFamily: 'sans-serif' }}>
            {form.beneficiaire || '___________________________'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
          <span style={{ fontSize: 10, color: '#555', fontFamily: 'sans-serif', whiteSpace: 'nowrap' }}>La somme de</span>
          <span style={{ borderBottom: '1px solid #aaa', flex: 1, fontSize: 11, fontStyle: 'italic', color: '#1a2744', fontFamily: 'sans-serif' }}>
            {lettres || '____________________________________'}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 10, color: '#555', fontFamily: 'sans-serif' }}>À {form.ville || '__________'} le</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#1a2744', borderBottom: '1px solid #aaa', minWidth: 90, fontFamily: 'sans-serif' }}>
              {form.date_emission ? new Date(form.date_emission).toLocaleDateString('fr-FR') : '__/__/____'}
            </span>
          </div>
          <div style={{ border: '2px solid #1a5276', borderRadius: 4, padding: '4px 14px', textAlign: 'center', minWidth: 130 }}>
            <div style={{ fontSize: 9, color: '#666', fontFamily: 'sans-serif' }}>MONTANT</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#1a2744', letterSpacing: 1 }}>
              {form.montant ? Number(form.montant).toLocaleString('fr-MA', { minimumFractionDigits: 2 }) : '_ _ _ , _ _'}
            </div>
            <div style={{ fontSize: 9, color: '#666', fontFamily: 'sans-serif' }}>DIRHAMS</div>
          </div>
        </div>
      </div>
      <div style={{ background: '#f0f0f0', borderTop: '1px dashed #bbb', padding: '5px 16px', display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 9, letterSpacing: 2, color: '#555' }}>⑆ 280 00001 0000000000 00 ⑆</span>
        <span style={{ fontSize: 9, color: '#888', fontFamily: 'sans-serif' }}>CMC7</span>
      </div>
    </div>
  )
}

// ── Modal Chèque ──────────────────────────────────────────────────
function ModalCheque({ bc, onClose, onSuccess }) {
  const [form, setForm] = useState({
    numero_cheque: '',
    banque:        'Chaabi Bank',
    beneficiaire:  bc.fournisseur || '',
    date_emission: new Date().toISOString().split('T')[0],
    date_echeance: '',
    montant:       bc.montant_ttc || '',
    ville:         'Casablanca',
  })
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState('')
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async () => {
    if (!form.numero_cheque || !form.beneficiaire || !form.montant) {
      setError('Numéro de chèque, bénéficiaire et montant sont obligatoires.')
      return
    }
    setSaving(true); setError('')
    try {
      const res = await api.post(`/comptable/bons-commande/${bc.id}/cheque`, form)
      onSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur serveur.')
    } finally { setSaving(false) }
  }

  return (
    <Overlay onClose={onClose}>
      <DialogBox>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>📑 Émettre un chèque — {bc.reference}</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: 22, cursor: 'pointer', color: '#9ca3af' }}>×</button>
        </div>

        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
          <strong>{bc.fournisseur}</strong> &nbsp;·&nbsp;
          <strong style={{ color: '#15803d' }}>Montant TTC : {fmt(bc.montant_ttc)} MAD</strong><br />
          <span style={{ color: '#15803d', fontSize: 11 }}>✅ Facture + Bon de Livraison générés automatiquement à l'émission.</span>
        </div>

        <ChequeVisuel form={form} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            ['numero_cheque', 'N° Chèque *', 'text', 'Ex: 1234567'],
            ['banque',        'Banque *',    'text', ''],
            ['beneficiaire',  'Bénéficiaire *', 'text', ''],
            ['ville',         'Ville', 'text', 'Casablanca'],
            ['date_emission', 'Date d\'émission *', 'date', ''],
            ['date_echeance', 'Date d\'échéance',   'date', ''],
          ].map(([k, label, type, ph]) => (
            <div key={k}>
              <label style={LABEL}>{label}</label>
              <input type={type} placeholder={ph} value={form[k]} onChange={f(k)} style={INPUT} />
            </div>
          ))}
          <div>
            <label style={LABEL}>Montant (MAD) *</label>
            <input type="number" step="0.01" value={form.montant} onChange={f('montant')} style={INPUT} />
          </div>
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c' }}>{error}</div>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', color: '#374151', fontSize: 13, cursor: 'pointer' }}>Annuler</button>
          <button onClick={handleSubmit} disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1d4ed8', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: saving ? .7 : 1 }}>
            {saving ? 'Émission…' : '📑 Émettre le chèque'}
          </button>
        </div>
      </DialogBox>
    </Overlay>
  )
}

// ── Modal Virement ────────────────────────────────────────────────
function ModalVirement({ bc, onClose, onSuccess }) {
  const [beneficiaires, setBeneficiaires] = useState([])
  const [selected,      setSelected]      = useState(null)    // bénéficiaire choisi
  const [form, setForm] = useState({
    montant:            bc.montant_ttc || '',
    numero_compte:      '',
    banque:             '',
    beneficiaire_nom:   bc.fournisseur || '',
    motif:              `Règlement BC ${bc.reference}`,
    reference_virement: '',
    date_virement:      new Date().toISOString().split('T')[0],
  })
  const [saving,    setSaving]    = useState(false)
  const [error,     setError]     = useState('')
  const [newBenef,  setNewBenef]  = useState(false)
  const [newForm,   setNewForm]   = useState({ nom: '', numero_compte: '', banque: '' })

  const f  = k => e => setForm(p => ({ ...p, [k]: e.target.value }))
  const nf = k => e => setNewForm(p => ({ ...p, [k]: e.target.value }))

  useEffect(() => {
    api.get('/virements/beneficiaires')
      .then(r => setBeneficiaires(r.data ?? []))
      .catch(() => {})
  }, [])

  const choisirBeneficiaire = b => {
    setSelected(b)
    setForm(p => ({
      ...p,
      beneficiaire_nom: b.nom,
      numero_compte:    b.numero_compte,
      banque:           b.banque,
    }))
  }

  const ajouterBeneficiaire = async () => {
    if (!newForm.nom || !newForm.numero_compte || !newForm.banque) return
    try {
      const res = await api.post('/virements/beneficiaires', newForm)
      setBeneficiaires(p => [res.data, ...p])
      choisirBeneficiaire(res.data)
      setNewBenef(false)
      setNewForm({ nom: '', numero_compte: '', banque: '' })
    } catch {}
  }

  const handleSubmit = async () => {
    if (!form.montant || !form.beneficiaire_nom || !form.numero_compte || !form.banque) {
      setError('Montant, bénéficiaire, n° de compte et banque sont obligatoires.')
      return
    }
    setSaving(true); setError('')
    try {
      const res = await api.post(`/comptable/bons-commande/${bc.id}/virement`, form)
      onSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur serveur.')
    } finally { setSaving(false) }
  }

  return (
    <Overlay onClose={onClose}>
      <DialogBox width={720}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>🏦 Virement bancaire — {bc.reference}</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: 22, cursor: 'pointer', color: '#9ca3af' }}>×</button>
        </div>

        <div style={{ background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
          <strong>{bc.fournisseur}</strong> &nbsp;·&nbsp;
          <strong style={{ color: '#c0392b' }}>Montant TTC : {fmt(bc.montant_ttc)} MAD</strong><br />
          <span style={{ color: '#c0392b', fontSize: 11 }}>🏦 Facture + Bon de Livraison générés automatiquement à l'enregistrement.</span>
        </div>

        {/* Liste bénéficiaires */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '.06em' }}>
              Bénéficiaires enregistrés
            </span>
            <button
              onClick={() => setNewBenef(p => !p)}
              style={{ fontSize: 11, padding: '4px 12px', borderRadius: 6, border: '1px solid #c0392b',
                background: '#fff5f5', color: '#c0392b', cursor: 'pointer', fontWeight: 600 }}>
              + Nouveau
            </button>
          </div>

          {newBenef && (
            <div style={{ background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, padding: 12, marginBottom: 10, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, alignItems: 'end' }}>
              {[['nom', 'Nom'], ['numero_compte', 'N° Compte'], ['banque', 'Banque']].map(([k, lbl]) => (
                <div key={k}>
                  <label style={{ ...LABEL, fontSize: 10 }}>{lbl}</label>
                  <input value={newForm[k]} onChange={nf(k)} style={{ ...INPUT, padding: '6px 10px', fontSize: 12 }} />
                </div>
              ))}
              <button onClick={ajouterBeneficiaire} style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: '#c0392b', color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                ✓ Ajouter
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {beneficiaires.length === 0 ? (
              <span style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic' }}>Aucun bénéficiaire — créez-en un ci-dessus</span>
            ) : beneficiaires.map(b => {
              const isSelected = selected?.id === b.id
              return (
                <button key={b.id} onClick={() => choisirBeneficiaire(b)} style={{
                  padding: '7px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600,
                  border: `2px solid ${isSelected ? '#c0392b' : '#e5e7eb'}`,
                  background: isSelected ? '#fff5f5' : '#fff',
                  color: isSelected ? '#c0392b' : '#374151',
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2,
                }}>
                  <span>{b.nom}</span>
                  <span style={{ fontSize: 10, fontWeight: 400, color: '#9ca3af' }}>{b.banque} · {b.numero_compte}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: '#f3f4f6' }} />

        {/* Champs virement */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={LABEL}>Bénéficiaire *</label>
            <input value={form.beneficiaire_nom} onChange={f('beneficiaire_nom')} style={INPUT} placeholder="Nom du bénéficiaire" />
          </div>
          <div>
            <label style={LABEL}>N° de compte *</label>
            <input value={form.numero_compte} onChange={f('numero_compte')} style={INPUT} placeholder="RIB / IBAN" />
          </div>
          <div>
            <label style={LABEL}>Banque *</label>
            <input value={form.banque} onChange={f('banque')} style={INPUT} placeholder="Chaabi Bank…" />
          </div>
          <div>
            <label style={LABEL}>Montant (MAD) *</label>
            <input type="number" step="0.01" value={form.montant} onChange={f('montant')} style={INPUT} />
          </div>
          <div>
            <label style={LABEL}>Date du virement *</label>
            <input type="date" value={form.date_virement} onChange={f('date_virement')} style={INPUT} />
          </div>
          <div>
            <label style={LABEL}>Référence virement</label>
            <input value={form.reference_virement} onChange={f('reference_virement')} style={INPUT} placeholder="Auto-générée si vide" />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={LABEL}>Motif</label>
            <input value={form.motif} onChange={f('motif')} style={INPUT} placeholder="Motif du virement" />
          </div>
        </div>

        {/* Récapitulatif visuel */}
        {form.beneficiaire_nom && form.montant && (
          <div style={{ background: 'linear-gradient(135deg, #1a5276 0%, #1a6b3c 100%)', borderRadius: 10, padding: '14px 18px', color: '#fff' }}>
            <div style={{ fontSize: 10, opacity: .7, marginBottom: 2 }}>ORDRE DE VIREMENT</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{form.beneficiaire_nom}</div>
                <div style={{ fontSize: 11, opacity: .8 }}>{form.banque} · {form.numero_compte || '—'}</div>
                <div style={{ fontSize: 10, opacity: .7, marginTop: 4 }}>{form.motif}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{fmt(form.montant)}</div>
                <div style={{ fontSize: 10, opacity: .7 }}>MAD · {fmtDate(form.date_virement)}</div>
              </div>
            </div>
          </div>
        )}

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c' }}>{error}</div>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', color: '#374151', fontSize: 13, cursor: 'pointer' }}>Annuler</button>
          <button onClick={handleSubmit} disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#c0392b', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: saving ? .7 : 1 }}>
            {saving ? 'Enregistrement…' : '🏦 Valider le virement'}
          </button>
        </div>
      </DialogBox>
    </Overlay>
  )
}

// ── Modal Espèces ─────────────────────────────────────────────────
function ModalEspeces({ bc, onClose, onSuccess }) {
  const [form,   setForm]   = useState({ montant: bc.montant_ttc || '', notes: '', date_paiement: new Date().toISOString().split('T')[0] })
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState('')
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async () => {
    if (!form.montant) { setError('Le montant est obligatoire.'); return }
    setSaving(true); setError('')
    try {
      const res = await api.post(`/comptable/bons-commande/${bc.id}/especes`, form)
      onSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur serveur.')
    } finally { setSaving(false) }
  }

  return (
    <Overlay onClose={onClose}>
      <DialogBox width={480}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>💵 Paiement espèces — {bc.reference}</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: 22, cursor: 'pointer', color: '#9ca3af' }}>×</button>
        </div>

        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
          <strong>{bc.fournisseur}</strong> &nbsp;·&nbsp;
          <strong style={{ color: '#15803d' }}>Montant TTC : {fmt(bc.montant_ttc)} MAD</strong><br />
          <span style={{ color: '#15803d', fontSize: 11 }}>💵 Facture + Bon de Livraison générés automatiquement.</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={LABEL}>Montant (MAD) *</label>
            <input type="number" step="0.01" value={form.montant} onChange={f('montant')} style={INPUT} />
            {form.montant && <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4, fontStyle: 'italic' }}>{numToWords(parseFloat(form.montant))}</div>}
          </div>
          <div>
            <label style={LABEL}>Date de paiement *</label>
            <input type="date" value={form.date_paiement} onChange={f('date_paiement')} style={INPUT} />
          </div>
          <div>
            <label style={LABEL}>Notes / Observations</label>
            <textarea value={form.notes} onChange={f('notes')} rows={3}
              style={{ ...INPUT, resize: 'vertical' }} placeholder="Reçu N°, remarques…" />
          </div>
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c' }}>{error}</div>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', color: '#374151', fontSize: 13, cursor: 'pointer' }}>Annuler</button>
          <button onClick={handleSubmit} disabled={saving} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: saving ? .7 : 1 }}>
            {saving ? 'Enregistrement…' : '💵 Valider le paiement'}
          </button>
        </div>
      </DialogBox>
    </Overlay>
  )
}

// ── Modal résultat succès ─────────────────────────────────────────
function ModalSucces({ result, onClose }) {
  if (!result) return null
  return (
    <Overlay onClose={onClose}>
      <DialogBox width={520}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>✅ Paiement enregistré !</h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: 22, cursor: 'pointer', color: '#9ca3af' }}>×</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {result.cheque && (
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 14px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#1d4ed8', marginBottom: 6 }}>📑 Chèque créé</p>
              <div style={{ fontSize: 11 }}>
                N° <code>{result.cheque.numero_cheque}</code> — {result.cheque.banque} — <strong>{fmt(result.cheque.montant)} MAD</strong>
              </div>
            </div>
          )}
          {result.paiement && (
            <div style={{ background: result.paiement.type_paiement === 'virement' ? '#fff5f5' : '#f0fdf4', border: `1px solid ${result.paiement.type_paiement === 'virement' ? '#fecaca' : '#bbf7d0'}`, borderRadius: 8, padding: '12px 14px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: result.paiement.type_paiement === 'virement' ? '#c0392b' : '#15803d', marginBottom: 6 }}>
                {result.paiement.type_paiement === 'virement' ? '🏦 Virement enregistré' : '💵 Espèces enregistrées'}
              </p>
              <div style={{ fontSize: 11 }}>
                Réf : <code>{result.paiement.reference_paiement}</code> — <strong>{fmt(result.paiement.montant)} MAD</strong>
              </div>
            </div>
          )}
          {result.facture && (
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 14px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#1d4ed8', marginBottom: 4 }}>🧾 Facture générée automatiquement</p>
              <div style={{ fontSize: 11 }}><code>{result.facture.numero_facture}</code> — <strong>{fmt(result.facture.montant_ttc)} MAD</strong></div>
            </div>
          )}
          {result.bon_livraison && (
            <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 8, padding: '12px 14px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#6d28d9', marginBottom: 4 }}>📦 Bon de Livraison généré</p>
              <div style={{ fontSize: 11 }}><code>{result.bon_livraison.reference}</code> — <span className="badge badge-red">Bloqué</span></div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 4 }}>Le chef de chantier devra le débloquer à la réception.</div>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: '#0f172a', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Fermer</button>
        </div>
      </DialogBox>
    </Overlay>
  )
}

// ── Page principale ────────────────────────────────────────────────
export default function BonsCommande() {
  const { toastSuccess, toastError } = useToast()
  const [bcs,      setBcs]      = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [modal,    setModal]    = useState(null)   // 'cheque' | 'virement' | 'especes' | 'succes'
  const [selected, setSelected] = useState(null)
  const [result,   setResult]   = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get('/comptable/bons-commande', { params: { search } })
      const raw = r.data
      // bonsCommande retourne toujours paginate() => {data:[...], meta:...}
      if (Array.isArray(raw?.data)) {
        setBcs(raw.data)
      } else if (Array.isArray(raw)) {
        setBcs(raw)
      } else {
        setBcs([])
      }
    } catch { setBcs([]) } finally { setLoading(false) }
  }, [search])

  useEffect(() => { load() }, [load])

  const openModal = (type, bc) => { setSelected(bc); setModal(type) }
  const closeModal = () => { setModal(null); setSelected(null) }
const handleSuccess = data => {
  closeModal()
  setResult(data)
  setModal('succes')
  load()
  emitComptableRefresh()
  toastSuccess(data.message || 'Paiement enregistré avec succès.')
}

  // Stats KPI
  const total   = bcs.length
  const avecCheque    = bcs.filter(b => b.cheques?.some(c => c.statut !== 'rejete')).length
  const avecPaiement  = bcs.filter(b => b.paiements?.some(p => p.statut !== 'rejete')).length
  const sansAction    = bcs.filter(b =>
    !b.cheques?.some(c => c.statut !== 'rejete') &&
    !b.paiements?.some(p => p.statut !== 'rejete')
  ).length
  const totalTTC = bcs.reduce((s, b) => s + Number(b.montant_ttc || 0), 0)

  const kpis = [
    { label: 'BCs validés',     value: total,       sub: `${fmt(totalTTC)} MAD`, bg: '#f0fdf4', color: '#15803d' },
    { label: 'Chèques émis',    value: avecCheque,  sub: 'En attente d\'encaissement', bg: '#eff6ff', color: '#1d4ed8' },
    { label: 'Virements/Esp.',  value: avecPaiement, sub: 'Paiements enregistrés', bg: '#fff5f5', color: '#c0392b' },
    { label: 'Sans paiement',   value: sansAction,  sub: 'Action requise', bg: '#fffbeb', color: '#b45309' },
  ]

  const filteredBcs = search
    ? bcs.filter(b =>
        b.reference?.toLowerCase().includes(search.toLowerCase()) ||
        b.fournisseur?.toLowerCase().includes(search.toLowerCase()) ||
        b.chantier?.toLowerCase().includes(search.toLowerCase())
      )
    : bcs

  const getBcStatutPaiement = bc => {
    const hasCheque    = bc.cheques?.some(c => c.statut !== 'rejete')
    const hasPaiement  = bc.paiements?.some(p => p.statut !== 'rejete')
    if (hasCheque)   return { label: 'Chèque émis',   icon: '📑', color: '#1d4ed8', bg: '#eff6ff' }
    if (hasPaiement) {
      const p = bc.paiements?.find(p => p.statut !== 'rejete')
      if (p?.type_paiement === 'virement') return { label: 'Virement', icon: '🏦', color: '#c0392b', bg: '#fff5f5' }
      return { label: 'Espèces', icon: '💵', color: '#15803d', bg: '#f0fdf4' }
    }
    return null
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Bons de commande</h1>
          <p style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>
            {total} BC · HT : {fmt(bcs.reduce((s, b) => s + Number(b.montant_ht || 0), 0))} MAD · TTC : {fmt(totalTTC)} MAD
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '6px 14px', fontSize: 11, color: '#15803d', fontWeight: 600 }}>
            📋 Flux comptable : BC validé par magasinier → <strong>Espèces / Chèque / Virement</strong> → Facture + BL générés → Chèque encaissé → BC livré
          </div>
          <button onClick={load} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', fontSize: 13, cursor: 'pointer' }}>↻</button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, flexShrink: 0 }}>
        {kpis.map(k => (
          <div key={k.label} style={{ background: k.bg, borderRadius: 10, padding: '10px 14px', border: '1px solid rgba(0,0,0,.06)' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 2 }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.color, lineHeight: 1.2 }}>{k.value}</div>
            <div style={{ fontSize: 10, color: k.color, opacity: .7, marginTop: 2 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div style={{ flexShrink: 0 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Référence, fournisseur ou chantier…"
          style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #d1fae5', borderRadius: 8, padding: '8px 14px', fontSize: 13, outline: 'none', background: '#f9fafb' }}
        />
      </div>

      {/* Table */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#9ca3af', fontSize: 13 }}>Chargement…</div>
        ) : filteredBcs.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 200, color: '#9ca3af', gap: 8 }}>
            <span style={{ fontSize: 36 }}>📦</span>
            <span style={{ fontSize: 13 }}>Aucun bon de commande validé</span>
          </div>
        ) : (
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                {['Référence', 'Fournisseur', 'Chantier', 'Date BC', 'Montant HT', 'TVA', 'Montant TTC', 'Statut', 'Paiement'].map(h => (
                  <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredBcs.map(bc => {
                const paiementInfo = getBcStatutPaiement(bc)
                const dejaRegle    = !!paiementInfo
                return (
                  <tr key={bc.id} style={{ borderBottom: '1px solid #f3f4f6', transition: 'background .1s' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={e => e.currentTarget.style.background = ''}>
                    <td style={{ padding: '10px 12px', fontWeight: 700 }}><code style={{ fontSize: 11, color: '#1d4ed8' }}>{bc.reference}</code></td>
                    <td style={{ padding: '10px 12px', fontWeight: 600, color: '#0f172a' }}>{bc.fournisseur}</td>
                    <td style={{ padding: '10px 12px', color: '#6b7280' }}>{bc.chantier || '—'}</td>
                    
                    <td style={{ padding: '10px 12px', color: '#6b7280', whiteSpace: 'nowrap' }}>{fmtDate(bc.date_bc)}</td>
                    <td style={{ padding: '10px 12px' }}>{fmt(bc.montant_ht)} MAD</td>
                    <td style={{ padding: '10px 12px', color: '#6b7280' }}>{Number(bc.tva || 0).toFixed(2)}%</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>{fmt(bc.montant_ttc)} MAD</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: '#f0fdf4', color: '#15803d', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                        Validé
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {dejaRegle ? (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 8, background: paiementInfo.bg, color: paiementInfo.color }}>
                          {paiementInfo.icon} {paiementInfo.label}
                        </span>
                      ) : (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                          <button onClick={() => openModal('especes', bc)}
                            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#15803d', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            💵 Espèces
                          </button>
                          <button onClick={() => openModal('cheque', bc)}
                            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            📑 Chèque
                          </button>
                          <button onClick={() => openModal('virement', bc)}
                            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #fecaca', background: '#fff5f5', color: '#c0392b', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            🏦 Virement
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modals */}
      {modal === 'cheque'   && selected && <ModalCheque   bc={selected} onClose={closeModal} onSuccess={handleSuccess} />}
      {modal === 'virement' && selected && <ModalVirement bc={selected} onClose={closeModal} onSuccess={handleSuccess} />}
      {modal === 'especes'  && selected && <ModalEspeces  bc={selected} onClose={closeModal} onSuccess={handleSuccess} />}
      {modal === 'succes'   && <ModalSucces result={result} onClose={() => { setModal(null); setResult(null) }} />}
    </div>
  )
}