// src/pages/magasinier/BonsCommande.jsx
import { useState, useEffect, useCallback, useRef } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import FournisseurSelect from '../../components/UI/FournisseurSelect'
import { imprimerBonCommande } from '../../components/BonCommandePDF'
import api from '../../api/axios'
import { useToast } from '../../components/UI/Toast'

// ── Statuts BC ────────────────────────────────────────────────
const ST_CLS = {
  en_attente: 'badge-amber',
  valide:     'badge-green',
  rejete:     'badge-red',
  en_cours:   'badge-blue',
  livre:      'badge-green',
  annule:     'badge-gray',
}
const ST_LBL = {
  en_attente: 'En attente',
  valide:     'Validé',
  rejete:     'Rejeté',
  en_cours:   'En cours',
  livre:      'Livré',
  annule:     'Annulé',
}

// ── Statuts Demandes ──────────────────────────────────────────
const DA_CLS = { brouillon: 'badge-gray', soumis: 'badge-blue', valide: 'badge-green', rejete: 'badge-red' }
const DA_LBL = { brouillon: 'Brouillon', soumis: 'Soumis', valide: 'Traité', rejete: 'Rejeté' }

// ── Formulaire BC vide ────────────────────────────────────────
const EMPTY_BC = {
  fournisseur_id: '', fournisseur: '', ville_fournisseur: '',
  chantier_id: '', chantier: '',
  tva: '20', date_livraison_prevue: '', notes: '',
  lignes: [],
}

export default function MagasinierBonsCommande() {
  const { error: toastError, success } = useToast()

  // ── Onglet actif : 'demandes' | 'bons' ───────────────────
  const [tab, setTab] = useState('demandes')

  // ── État BCs ──────────────────────────────────────────────
  const [bons,       setBons]       = useState([])
  const [loadingBC,  setLoadingBC]  = useState(true)
  const [searchBC,   setSearchBC]   = useState('')
  const [filterSt,   setFilterSt]   = useState('en_attente')
  const [motif,      setMotif]      = useState('')
  const [processing, setProcessing] = useState(false)
  const [actMsg,     setActMsg]     = useState('')

  // ── État Demandes ─────────────────────────────────────────
  const [demandes,    setDemandes]    = useState([])
  const [loadingDA,   setLoadingDA]   = useState(true)
  const [searchDA,    setSearchDA]    = useState('')
  const [chantiers,   setChantiers]   = useState([])

  // ── Modal ─────────────────────────────────────────────────
  const [modal,    setModal]    = useState(null)   // 'view_bc' | 'rejeter_bc' | 'view_da' | 'creer_bc' | 'rejeter_da'
  const [selected, setSelected] = useState(null)

  // ── Formulaire Créer BC ───────────────────────────────────
  const [bcForm,  setBcForm]  = useState(EMPTY_BC)
  const [saving,  setSaving]  = useState(false)
  const [bcError, setBcError] = useState('')

  // ── Motif rejet demande ───────────────────────────────────
  const [motifDA, setMotifDA] = useState('')

  // ── Chargement BCs ───────────────────────────────────────
  const loadBC = useCallback(async () => {
    setLoadingBC(true)
    try { const r = await api.get('/bons-commande'); setBons(r.data.data || []) }
    finally { setLoadingBC(false) }
  }, [])

  // ── Chargement Demandes soumises ──────────────────────────
  const loadDA = useCallback(async () => {
    setLoadingDA(true)
    try {
      const [d, c] = await Promise.all([
        api.get('/demandes-a-valider'),
        api.get('/chantiers/actifs').catch(() => ({ data: [] })),
      ])
      setDemandes(d.data.data || [])
      setChantiers(Array.isArray(c.data) ? c.data : (c.data.data || []))
    } finally { setLoadingDA(false) }
  }, [])

  useEffect(() => { loadBC(); loadDA() }, [loadBC, loadDA])

  // ── Filtres ───────────────────────────────────────────────
  const filteredBC = bons.filter(b => {
    const ok1 = !searchBC ||
      b.reference?.toLowerCase().includes(searchBC.toLowerCase()) ||
      b.fournisseur?.toLowerCase().includes(searchBC.toLowerCase()) ||
      b.demande?.objet?.toLowerCase().includes(searchBC.toLowerCase())
    const ok2 = !filterSt || b.statut === filterSt
    return ok1 && ok2
  })

  const filteredDA = demandes.filter(d =>
    !searchDA ||
    d.objet?.toLowerCase().includes(searchDA.toLowerCase()) ||
    d.reference?.toLowerCase().includes(searchDA.toLowerCase()) ||
    d.demandeur?.name?.toLowerCase().includes(searchDA.toLowerCase())
  )

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 4000) }

  // ── Actions BC ────────────────────────────────────────────
  const validerBC = async b => {
    setProcessing(true)
    try {
      await api.post(`/bons-commande/${b.id}/valider`)
      flash(`✅ BC ${b.reference} validé ! Le comptable peut maintenant émettre un chèque.`)
      loadBC(); setModal(null)
    } catch (e) { toastError('Erreur', e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  const rejeterBC = async () => {
    if (!motif.trim()) return
    setProcessing(true)
    try {
      await api.post(`/bons-commande/${selected.id}/rejeter`, { motif })
      setModal(null); setMotif(''); loadBC()
      flash(`❌ BC ${selected.reference} rejeté.`)
    } catch (e) { toastError('Erreur', e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  // ── Ouvrir modal Créer BC ─────────────────────────────────
  const openCreerBC = d => {
    setSelected(d)
    setBcForm({
      ...EMPTY_BC,
      chantier_id: d.chantier_id || '',
      chantier:    d.chantier?.nom || d.chantier || '',
      notes:       d.notes || '',
      lignes: d.lignes?.length
        ? d.lignes.map(l => ({ designation: l.designation, unite: l.unite || 'U', quantite: l.quantite || 1, prix_unitaire: '' }))
        : [{ designation: d.objet, unite: 'U', quantite: 1, prix_unitaire: '' }],
    })
    setBcError('')
    setModal('creer_bc')
  }

  // ── Formulaire BC ─────────────────────────────────────────
  const sf = k => e => setBcForm(p => ({ ...p, [k]: e.target.value }))

  const handleFournisseurChange = f => {
    if (!f) { setBcForm(p => ({ ...p, fournisseur_id: '', fournisseur: '', ville_fournisseur: '' })); return }
    setBcForm(p => ({ ...p, fournisseur_id: f.id, fournisseur: f.nom, ville_fournisseur: f.ville || '' }))
  }

  const handleChantierChange = e => {
    const id = e.target.value
    if (!id) { setBcForm(p => ({ ...p, chantier_id: '', chantier: '' })); return }
    const ch = chantiers.find(c => String(c.id) === String(id))
    setBcForm(p => ({ ...p, chantier_id: id, chantier: ch?.nom || ch?.name || '' }))
  }

  const updateLigne    = (idx, key, val) => setBcForm(p => {
    const lignes = [...p.lignes]
    lignes[idx] = { ...lignes[idx], [key]: val }
    return { ...p, lignes }
  })
  const addLigne       = () => setBcForm(p => ({ ...p, lignes: [...p.lignes, { designation: '', unite: 'U', quantite: 1, prix_unitaire: '' }] }))
  const removeLigne    = idx => setBcForm(p => ({ ...p, lignes: p.lignes.filter((_, i) => i !== idx) }))

  const totalHT  = bcForm.lignes.reduce((s, l) => s + (parseFloat(l.quantite) || 0) * (parseFloat(l.prix_unitaire) || 0), 0)
  const totalTTC = totalHT * (1 + parseFloat(bcForm.tva || 0) / 100)

  const handleCreerBC = async e => {
    e.preventDefault(); setSaving(true); setBcError('')
    try {
      await api.post(`/demandes/${selected.id}/creer-bc`, {
        ...bcForm,
        lignes: bcForm.lignes.filter(l => l.designation?.trim()),
      })
      setModal(null)
      loadDA(); loadBC()
      success('BC créé !', `Bon de commande créé pour la demande ${selected.reference}.`, 5000)
    } catch (err) {
      setBcError(err.response?.data?.message || 'Erreur lors de la création du BC')
    } finally { setSaving(false) }
  }

  // ── Rejeter demande ───────────────────────────────────────
  const handleRejeterDA = async () => {
    if (!motifDA.trim()) return
    setSaving(true)
    try {
      await api.post(`/demandes/${selected.id}/rejeter`, { motif_rejet: motifDA })
      setModal(null); loadDA()
      success('Demande rejetée', `${selected.reference} renvoyée au chef chantier.`)
    } catch (err) {
      toastError('Erreur', err.response?.data?.message || 'Erreur')
    } finally { setSaving(false) }
  }

  // ── Stats ─────────────────────────────────────────────────
  const statsBC = {
    en_attente: bons.filter(b => b.statut === 'en_attente').length,
    valide:     bons.filter(b => b.statut === 'valide').length,
    rejete:     bons.filter(b => b.statut === 'rejete').length,
  }
  const nbDemandesEnAttente = demandes.length

  // ─────────────────────────────────────────────────────────
  return (
    <div className="crud-page">

      {/* ── En-tête ────────────────────────────────────────── */}
      <div className="crud-header">
        <div>
          <h1>Achats & Bons de commande</h1>
          <p>
            <span className="badge badge-blue"   style={{ marginRight: 6 }}>{nbDemandesEnAttente} demande(s) à traiter</span>
            <span className="badge badge-amber"  style={{ marginRight: 6 }}>{statsBC.en_attente} BC en attente</span>
            <span className="badge badge-green"  style={{ marginRight: 6 }}>{statsBC.valide} BC validés</span>
            <span className="badge badge-red">{statsBC.rejete} BC rejetés</span>
          </p>
        </div>
        <button className="btn-action ghost" onClick={() => { loadBC(); loadDA() }}>↻ Actualiser</button>
      </div>

      {/* ── Message flash ──────────────────────────────────── */}
      {actMsg && (
        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: '10px 14px', marginBottom: 8, fontSize: 12, color: '#166534' }}>
          {actMsg}
        </div>
      )}

      {/* ── Onglets ────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 12, borderBottom: '2px solid var(--border)' }}>
        <button
          onClick={() => setTab('demandes')}
          style={{
            padding: '8px 18px', fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
            background: 'none', borderBottom: tab === 'demandes' ? '2px solid var(--green)' : '2px solid transparent',
            color: tab === 'demandes' ? 'var(--green)' : 'var(--text-3)',
            marginBottom: -2,
          }}
        >
          📋 Demandes à traiter
          {nbDemandesEnAttente > 0 && (
            <span style={{ marginLeft: 6, background: '#2563eb', color: '#fff', borderRadius: 10, padding: '1px 7px', fontSize: 11 }}>
              {nbDemandesEnAttente}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('bons')}
          style={{
            padding: '8px 18px', fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
            background: 'none', borderBottom: tab === 'bons' ? '2px solid var(--green)' : '2px solid transparent',
            color: tab === 'bons' ? 'var(--green)' : 'var(--text-3)',
            marginBottom: -2,
          }}
        >
          📦 Bons de commande
          {statsBC.en_attente > 0 && (
            <span style={{ marginLeft: 6, background: '#d97706', color: '#fff', borderRadius: 10, padding: '1px 7px', fontSize: 11 }}>
              {statsBC.en_attente}
            </span>
          )}
        </button>
      </div>

     {/* ══════════════════════════════════════════════════════
    ONGLET 1 — DEMANDES À TRAITER
══════════════════════════════════════════════════════ */}
{tab === 'demandes' && (
  <>
    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', marginBottom: 8, fontSize: 11, color: '#92400e' }}>
      🔄 <strong>Votre rôle :</strong> Recevoir les demandes des chefs chantier → Consulter le détail → Créer le bon de commande avec fournisseur et prix. Le comptable émet ensuite le chèque.
    </div>

    <div className="filter-row">
      <input
        className="search-inp"
        placeholder="Référence, objet, chef chantier…"
        value={searchDA}
        onChange={e => setSearchDA(e.target.value)}
      />
      {searchDA && (
        <button className="btn-action ghost" onClick={() => setSearchDA('')}>✕ Reset</button>
      )}
    </div>

    {loadingDA ? <div className="loading-state">Chargement…</div> : (
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Référence</th>
              <th>Objet / Articles</th>
              <th>Chantier</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDA.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-state">🎉 Aucune demande en attente</td>
              </tr>
            ) : filteredDA.map(d => (
              <tr key={d.id}>
                <td><code>{d.reference}</code></td>
                <td>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{d.objet}</div>
                  {d.lignes?.length > 0 && (
                    <div style={{ fontSize: 10, color: 'var(--text-3)' }}>
                      {d.lignes.length} article(s) : {d.lignes.slice(0, 2).map(l => l.designation).join(', ')}{d.lignes.length > 2 ? '…' : ''}
                    </div>
                  )}
                </td>
                <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{d.chantier?.nom || d.chantier || '—'}</td>
                <td style={{ fontSize: 12 }}>{d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                <td>
                  <div className="row-actions">
                    <button className="ic-btn" title="Voir" onClick={() => { setSelected(d); setModal('view_da') }}>👁</button>
                    <button className="btn-action success sm" onClick={() => openCreerBC(d)}>📦 Créer BC</button>
                    <button className="btn-action danger sm" onClick={() => { setSelected(d); setMotifDA(''); setModal('rejeter_da') }}>✕ Rejeter</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </>
)}

      {/* ══════════════════════════════════════════════════════
          ONGLET 2 — BONS DE COMMANDE
      ══════════════════════════════════════════════════════ */}
      {tab === 'bons' && (
        <>
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', marginBottom: 8, fontSize: 11, color: '#92400e' }}>
            🔄 <strong>Votre rôle :</strong> Valider ✅ les BC pour les envoyer au comptable, ou Rejeter ❌. Vous pouvez aussi 🖨️ imprimer le BC au format officiel FTPR.
          </div>

          <ExportImport type="bons-commande" label="Bons de commande" onImportDone={loadBC} />

          <div className="filter-row">
            <input
              className="search-inp"
              placeholder="Référence, fournisseur, objet demande..."
              value={searchBC}
              onChange={e => setSearchBC(e.target.value)}
            />
            <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(ST_LBL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {(searchBC || filterSt) && (
              <button className="btn-action ghost" onClick={() => { setSearchBC(''); setFilterSt('') }}>✕ Reset</button>
            )}
          </div>

          {loadingBC ? <div className="loading-state">Chargement…</div> : (
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th>Référence</th>
                    <th>Demande / Objet</th>
                    <th>Chef Chantier</th>
                    <th>Fournisseur</th>
                    <th>Montant TTC</th>
                    <th>Livraison prévue</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBC.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        {filterSt === 'en_attente' ? '🎉 Aucun bon en attente de validation' : 'Aucun bon de commande'}
                      </td>
                    </tr>
                  ) : filteredBC.map(b => (
                    <tr key={b.id}>
                      <td><code>{b.reference}</code></td>
                      <td>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>{b.demande?.objet || '—'}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-3)' }}>{b.demande?.reference}</div>
                      </td>
                      <td>
                        <div className="user-info">
                          <div className="avatar sm">{b.acheteur?.name?.charAt(0) || b.chef_chantier?.name?.charAt(0)}</div>
                          <span style={{ fontSize: 12 }}>{b.acheteur?.name || b.chef_chantier?.name || '—'}</span>
                        </div>
                      </td>
                      <td><strong style={{ fontSize: 12 }}>{b.fournisseur}</strong></td>
                      <td><strong style={{ fontSize: 12 }}>{Number(b.montant_ttc).toLocaleString('fr-FR')} MAD</strong></td>
                      <td style={{ fontSize: 12, color: 'var(--text-3)' }}>
                        {b.date_livraison_prevue ? new Date(b.date_livraison_prevue).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td>
                        <span className={`badge ${ST_CLS[b.statut] || 'badge-gray'}`}>{ST_LBL[b.statut] || b.statut}</span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="ic-btn" title="Voir" onClick={() => { setSelected(b); setModal('view_bc') }}>👁</button>
                          <button className="ic-btn" title="Imprimer BC" onClick={() => imprimerBonCommande(b)} style={{ fontSize: 14 }}>🖨️</button>
                          {b.statut === 'en_attente' && (
                            <>
                              <button className="btn-action success sm" onClick={() => validerBC(b)} disabled={processing}>✓ Valider</button>
                              <button className="btn-action danger sm"  onClick={() => { setSelected(b); setMotif(''); setModal('rejeter_bc') }} disabled={processing}>✕ Rejeter</button>
                            </>
                          )}
                          {b.statut === 'valide' && <span style={{ fontSize: 10, color: '#15803d', fontWeight: 600 }}>✅ Envoyé au comptable</span>}
                          {b.statut === 'rejete' && <span style={{ fontSize: 10, color: '#b91c1c' }} title={b.notes}>❌ {b.notes?.substring(0, 20)}…</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ══ MODAL VIEW DEMANDE ══════════════════════════════ */}
      {modal === 'view_da' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-md">
            <div className="dialog-head"><h3>{selected.reference}</h3><button onClick={() => setModal(null)}>×</button></div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Objet',       selected.objet],
                  ['Description', selected.description || '—'],
                  ['Chantier',    selected.chantier?.nom || selected.chantier || '—'],
                  ['Demandeur',   selected.demandeur?.name || '—'],
                  ['Notes',       selected.notes || '—'],
                  ['Date',        selected.created_at ? new Date(selected.created_at).toLocaleDateString('fr-FR') : '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${DA_CLS[selected.statut]}`}>{DA_LBL[selected.statut]}</span>
                </div>
              </div>
              {selected.lignes?.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, marginBottom: 6, textTransform: 'uppercase' }}>Articles demandés</p>
                  <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9' }}>
                        {['Désignation', 'Unité', 'Qté'].map(h => (
                          <th key={h} style={{ padding: '4px 8px', border: '1px solid #e2e8f0', textAlign: 'left' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {selected.lignes.map((l, i) => (
                        <tr key={i}>
                          <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0' }}>{l.designation}</td>
                          <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0' }}>{l.unite || 'U'}</td>
                          <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0' }}>{l.quantite}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action danger" onClick={() => { setMotifDA(''); setModal('rejeter_da') }}>✕ Rejeter</button>
                <button className="btn-action success" onClick={() => { setModal(null); setTimeout(() => openCreerBC(selected), 50) }}>📦 Créer BC</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL CRÉER BC ══════════════════════════════════ */}
      {modal === 'creer_bc' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog" style={{ maxWidth: 700 }}>
            <div className="dialog-head">
              <h3>Créer le BC — {selected.reference}</h3>
              <button onClick={() => setModal(null)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleCreerBC} className="dialog-body">

              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 11 }}>
                <strong>📋 Demande :</strong> {selected.objet}
                {selected.description && <> · <span style={{ color: '#374151' }}>{selected.description}</span></>}
                <br /><span style={{ color: '#15803d' }}>Demandeur : {selected.demandeur?.name}</span>
              </div>

              {bcError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12, color: '#b91c1c' }}>
                  ⚠️ {bcError}
                </div>
              )}

              <div className="form-2col">
                <div className="fg">
                  <label>Fournisseur *</label>
                  <FournisseurSelect
                    value={bcForm.fournisseur_id}
                    onChange={handleFournisseurChange}
                    required disabled={saving}
                    placeholder="— Sélectionner un fournisseur —"
                  />
                  {bcForm.ville_fournisseur && (
                    <p style={{ fontSize: 10, color: '#6d28d9', marginTop: 3 }}>📍 {bcForm.ville_fournisseur}</p>
                  )}
                </div>

                <div className="fg">
                  <label>Chantier</label>
                  {chantiers.length > 0 ? (
                    <select value={bcForm.chantier_id} onChange={handleChantierChange} disabled={saving}>
                      <option value="">— Sélectionner —</option>
                      {chantiers.map(c => (
                        <option key={c.id} value={c.id}>{c.nom || c.name}{c.ville ? ` — ${c.ville}` : ''}</option>
                      ))}
                    </select>
                  ) : (
                    <input value={bcForm.chantier} onChange={sf('chantier')} placeholder="Nom du chantier" disabled={saving} />
                  )}
                </div>

                <div className="fg">
                  <label>TVA (%)</label>
                  <input type="number" value={bcForm.tva} onChange={sf('tva')} min="0" max="100" disabled={saving} />
                </div>

                <div className="fg">
                  <label>Date livraison prévue</label>
                  <input type="date" value={bcForm.date_livraison_prevue} onChange={sf('date_livraison_prevue')} disabled={saving} />
                </div>
              </div>

              {/* Lignes BC avec prix */}
              <div style={{ margin: '8px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ fontSize: '.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--text-3)' }}>
                    Lignes de commande *
                  </label>
                  <button type="button" className="btn-action ghost" style={{ fontSize: 11, padding: '3px 10px' }} onClick={addLigne} disabled={saving}>
                    + Ligne
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr 1fr 24px', gap: 4, marginBottom: 4 }}>
                  {['Désignation', 'Unité', 'Quantité', 'P.U (MAD)', ''].map((h, i) => (
                    <span key={i} style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase' }}>{h}</span>
                  ))}
                </div>
                {bcForm.lignes.map((ligne, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr 1fr 24px', gap: 4, marginBottom: 4, alignItems: 'center' }}>
                    <input placeholder="Désignation" value={ligne.designation}
                      onChange={e => updateLigne(idx, 'designation', e.target.value)} required disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }} />
                    <input placeholder="U" value={ligne.unite}
                      onChange={e => updateLigne(idx, 'unite', e.target.value)} disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }} />
                    <input type="number" placeholder="1" min="0" step="0.01" value={ligne.quantite}
                      onChange={e => updateLigne(idx, 'quantite', e.target.value)} disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }} />
                    <input type="number" placeholder="0.00" min="0" step="0.01" value={ligne.prix_unitaire}
                      onChange={e => updateLigne(idx, 'prix_unitaire', e.target.value)} required disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }} />
                    {bcForm.lignes.length > 1
                      ? <button type="button" onClick={() => removeLigne(idx)} disabled={saving}
                          style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 16, cursor: 'pointer', padding: 0 }}>×</button>
                      : <span />}
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, marginTop: 8, padding: '8px 12px', background: '#f8fafc', borderRadius: 6, border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                    HT : <strong style={{ color: 'var(--text-1)' }}>{totalHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD</strong>
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                    TVA {bcForm.tva}% : <strong>{(totalHT * parseFloat(bcForm.tva || 0) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD</strong>
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--green-darker)' }}>
                    TTC : {totalTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD
                  </span>
                </div>
              </div>

              <div className="fg">
                <label>Notes</label>
                <textarea value={bcForm.notes} onChange={sf('notes')} rows={2} placeholder="Conditions, remarques…" disabled={saving} />
              </div>

              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={() => setModal(null)} disabled={saving}>Annuler</button>
                <button type="submit" className="btn-action success" disabled={saving}>
                  {saving ? '⏳ Création…' : '📦 Créer le bon de commande'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL REJETER DEMANDE ════════════════════════════ */}
      {modal === 'rejeter_da' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Rejeter — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', marginBottom: 10, fontSize: 11 }}>
                <strong>{selected.objet}</strong> · {selected.demandeur?.name}
              </div>
              <div className="fg">
                <label>Motif du rejet *</label>
                <textarea
                  value={motifDA}
                  onChange={e => setMotifDA(e.target.value)}
                  placeholder="Informations manquantes, mauvaise catégorie, doublon…"
                  rows={4}
                />
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button className="btn-action danger" onClick={handleRejeterDA} disabled={!motifDA.trim() || saving}>
                  {saving ? 'Rejet…' : '✕ Confirmer le rejet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL VIEW BC ════════════════════════════════════ */}
      {modal === 'view_bc' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog" style={{ maxWidth: 600 }}>
            <div className="dialog-head">
              <h3>BC — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Référence',        selected.reference],
                  ['Fournisseur',      selected.fournisseur],
                  ['Montant HT',       `${Number(selected.montant_ht).toLocaleString('fr-FR')} MAD`],
                  ['TVA',              `${selected.tva}%`],
                  ['Montant TTC',      `${Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD`],
                  ['Livraison prévue', selected.date_livraison_prevue ? new Date(selected.date_livraison_prevue).toLocaleDateString('fr-FR') : '—'],
                  ['Chantier',         selected.chantier || '—'],
                  ['Chef Chantier',    selected.acheteur?.name || selected.chef_chantier?.name || '—'],
                  ['Demande',          selected.demande?.objet || '—'],
                  ['Notes',            selected.notes || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>
                </div>
              </div>

              {selected.lignes?.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                    Lignes de commande
                  </p>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                      <tr style={{ background: 'var(--green-pale)' }}>
                        <th style={{ padding: '5px 8px', border: '1px solid var(--border-mid)', textAlign: 'left' }}>Désignation</th>
                        <th style={{ padding: '5px 8px', border: '1px solid var(--border-mid)', textAlign: 'center' }}>Unité</th>
                        <th style={{ padding: '5px 8px', border: '1px solid var(--border-mid)', textAlign: 'center' }}>Qté</th>
                        <th style={{ padding: '5px 8px', border: '1px solid var(--border-mid)', textAlign: 'right' }}>P.U</th>
                        <th style={{ padding: '5px 8px', border: '1px solid var(--border-mid)', textAlign: 'right' }}>TTC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.lignes.map((l, i) => {
                        const pu  = parseFloat(l.prix_unitaire) || 0
                        const qte = parseFloat(l.quantite) || 0
                        const tva = parseFloat(selected.tva) || 20
                        const ttc = l.montant_ttc || (pu * qte * (1 + tva / 100))
                        return (
                          <tr key={i}>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>{l.designation}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{l.unite || 'U'}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{qte}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{pu.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                            <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 600 }}>{ttc.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action ghost" onClick={() => imprimerBonCommande(selected)}>🖨️ Imprimer BC</button>
                {selected.statut === 'en_attente' && (
                  <>
                    <button className="btn-action danger"  onClick={() => { setMotif(''); setModal('rejeter_bc') }} disabled={processing}>✕ Rejeter</button>
                    <button className="btn-action success" onClick={() => validerBC(selected)} disabled={processing}>✓ Valider</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL REJETER BC ═════════════════════════════════ */}
      {modal === 'rejeter_bc' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Rejeter — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', marginBottom: 10, fontSize: 11 }}>
                <strong>{selected.fournisseur}</strong> · {Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD
              </div>
              <div className="fg">
                <label>Motif du rejet *</label>
                <textarea
                  value={motif}
                  onChange={e => setMotif(e.target.value)}
                  placeholder="Expliquez la raison du rejet (quantité incorrecte, mauvais fournisseur…)"
                  rows={4}
                />
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button className="btn-action danger" onClick={rejeterBC} disabled={!motif.trim() || processing}>
                  {processing ? 'Rejet…' : '✕ Confirmer le rejet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}