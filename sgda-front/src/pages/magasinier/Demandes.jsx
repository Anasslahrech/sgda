import { useState, useEffect, useCallback, useRef } from 'react'
import FournisseurSelect from '../../components/UI/FournisseurSelect'
import api from '../../api/axios'
import { useToast } from '../../components/UI/Toast'

const ST_CLS = { brouillon: 'badge-gray', soumis: 'badge-blue', valide: 'badge-green', rejete: 'badge-red' }
const ST_LBL = { brouillon: 'Brouillon', soumis: 'Soumis', valide: 'Traité', rejete: 'Rejeté' }

const EMPTY_BC = {
  fournisseur_id: '', fournisseur: '', ville_fournisseur: '',
  chantier_id: '', chantier: '',
  tva: '20', date_livraison_prevue: '', notes: '',
  lignes: [],
}

export default function MagasinierDemandes() {
  const [demandes,   setDemandes]   = useState([])
  const [chantiers,  setChantiers]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterSt,   setFilterSt]   = useState('soumis')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [bcForm,     setBcForm]     = useState(EMPTY_BC)
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState('')
  const [motif,      setMotif]      = useState('')

  const { success, error: toastError } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [d, c] = await Promise.all([
        api.get('/demandes'),
        api.get('/chantiers/actifs').catch(() => ({ data: [] })),
      ])
      setDemandes(d.data.data || [])
      setChantiers(Array.isArray(c.data) ? c.data : (c.data.data || []))
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = demandes.filter(d => {
    const ok1 = !search
      || d.objet?.toLowerCase().includes(search.toLowerCase())
      || d.reference?.toLowerCase().includes(search.toLowerCase())
      || d.demandeur?.name?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || d.statut === filterSt
    return ok1 && ok2
  })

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

  // Lignes BC
  const updateLigne = (idx, key, val) => setBcForm(p => {
    const lignes = [...p.lignes]
    lignes[idx] = { ...lignes[idx], [key]: val }
    return { ...p, lignes }
  })
  const addLigne    = () => setBcForm(p => ({ ...p, lignes: [...p.lignes, { designation: '', unite: 'U', quantite: 1, prix_unitaire: '' }] }))
  const removeLigne = idx => setBcForm(p => ({ ...p, lignes: p.lignes.filter((_, i) => i !== idx) }))

  // Totaux
  const totalHT  = bcForm.lignes.reduce((s, l) => s + (parseFloat(l.quantite) || 0) * (parseFloat(l.prix_unitaire) || 0), 0)
  const totalTTC = totalHT * (1 + parseFloat(bcForm.tva || 0) / 100)

  // Ouvrir modal création BC
  const openCreerBC = d => {
    setSelected(d)
    setBcForm({
      ...EMPTY_BC,
      chantier_id: d.chantier_id || '',
      chantier:    d.chantier?.nom || d.chantier || '',
      notes:       d.notes || '',
      // Pré-remplir les lignes depuis la demande (sans prix)
      lignes: d.lignes?.length
        ? d.lignes.map(l => ({ designation: l.designation, unite: l.unite || 'U', quantite: l.quantite || 1, prix_unitaire: '' }))
        : [{ designation: d.objet, unite: 'U', quantite: 1, prix_unitaire: '' }],
    })
    setError('')
    setModal('creer_bc')
  }

  const openView   = d => { setSelected(d); setModal('view') }
  const openRejeter = d => { setSelected(d); setMotif(''); setModal('rejeter') }

  // Créer BC
  const handleCreerBC = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      const payload = {
        ...bcForm,
        lignes: bcForm.lignes.filter(l => l.designation?.trim()),
      }
      await api.post(`/demandes/${selected.id}/creer-bc`, payload)
      setModal(null); load()
      success('BC créé !', `Bon de commande créé pour la demande ${selected.reference}.`, 5000)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création du BC')
    } finally { setSaving(false) }
  }

  // Rejeter demande
  const handleRejeter = async () => {
    if (!motif.trim()) return
    setSaving(true)
    try {
      await api.post(`/demandes/${selected.id}/rejeter`, { motif_rejet: motif })
      setModal(null); load()
      success('Demande rejetée', `${selected.reference} renvoyée au chef chantier.`)
    } catch (err) {
      toastError('Erreur', err.response?.data?.message || 'Erreur')
    } finally { setSaving(false) }
  }

  const stats = {
    soumis: demandes.filter(d => d.statut === 'soumis').length,
    valide: demandes.filter(d => d.statut === 'valide').length,
    rejete: demandes.filter(d => d.statut === 'rejete').length,
  }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Demandes à traiter</h1>
          <p>
            <span className="badge badge-blue" style={{ marginRight: 6 }}>{stats.soumis} en attente</span>
            <span className="badge badge-green" style={{ marginRight: 6 }}>{stats.valide} traitées</span>
            <span className="badge badge-red">{stats.rejete} rejetées</span>
          </p>
        </div>
        <button className="btn-action ghost" onClick={load}>↻ Actualiser</button>
      </div>

      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', marginBottom: 8, fontSize: 11, color: '#92400e' }}>
        🔄 <strong>Votre rôle :</strong> Recevoir les demandes des chefs chantier → Créer le bon de commande avec fournisseur et prix → Le comptable émet ensuite le chèque.
      </div>

      <div className="filter-row">
        <input className="search-inp" placeholder="Référence, objet, chef chantier…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Toutes</option>
          {Object.entries(ST_LBL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
      </div>

      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence</th><th>Objet / Articles</th><th>Chef chantier</th>
                <th>Chantier</th><th>Statut</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7} className="empty-state">
                    {filterSt === 'soumis' ? '🎉 Aucune demande en attente' : 'Aucune demande'}
                  </td></tr>
                : filtered.map(d => (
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
                    <td>
                      <div className="user-info">
                        <div className="avatar sm">{d.demandeur?.name?.charAt(0)}</div>
                        <span style={{ fontSize: 12 }}>{d.demandeur?.name || '—'}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{d.chantier?.nom || d.chantier || '—'}</td>
                    <td><span className={`badge ${ST_CLS[d.statut]}`}>{ST_LBL[d.statut]}</span></td>
                    <td style={{ fontSize: 12 }}>{d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir" onClick={() => openView(d)}>👁</button>
                        {d.statut === 'soumis' && (
                          <>
                            <button className="btn-action success sm" onClick={() => openCreerBC(d)}>📦 Créer BC</button>
                            <button className="btn-action danger sm" onClick={() => openRejeter(d)}>✕ Rejeter</button>
                          </>
                        )}
                        {d.statut === 'valide' && d.bons_commande?.[0] && (
                          <code style={{ fontSize: 10, color: '#15803d', background: '#f0fdf4', padding: '2px 6px', borderRadius: 4 }}>
                            {d.bons_commande[0].reference}
                          </code>
                        )}
                        {d.statut === 'rejete' && (
                          <span style={{ fontSize: 10, color: '#b91c1c' }} title={d.motif_rejet}>❌ {d.motif_rejet?.substring(0, 20)}…</span>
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

      {/* ══ MODAL VIEW ════════════════════════════════════════════ */}
      {modal === 'view' && selected && (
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
                  ['BC créé',     selected.bons_commande?.[0]?.reference || '—'],
                  ['Date',        selected.created_at ? new Date(selected.created_at).toLocaleDateString('fr-FR') : '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>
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
                {selected.statut === 'soumis' && (
                  <>
                    <button className="btn-action danger" onClick={() => { setModal(null); setTimeout(() => openRejeter(selected), 50) }}>✕ Rejeter</button>
                    <button className="btn-action success" onClick={() => { setModal(null); setTimeout(() => openCreerBC(selected), 50) }}>📦 Créer BC</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL CRÉER BC (magasinier — formulaire complet) ═════ */}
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

              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12, color: '#b91c1c' }}>
                  ⚠️ {error}
                </div>
              )}

              <div className="form-2col">
                {/* Fournisseur */}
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

                {/* Chantier */}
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

                {/* TVA */}
                <div className="fg">
                  <label>TVA (%)</label>
                  <input type="number" value={bcForm.tva} onChange={sf('tva')} min="0" max="100" disabled={saving} />
                </div>

                {/* Date livraison */}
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

      {/* ══ MODAL REJETER ════════════════════════════════════════ */}
      {modal === 'rejeter' && selected && (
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
                  value={motif} onChange={e => setMotif(e.target.value)}
                  placeholder="Informations manquantes, mauvaise catégorie, doublon…" rows={4}
                />
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button className="btn-action danger" onClick={handleRejeter} disabled={!motif.trim() || saving}>
                  {saving ? 'Rejet…' : '✕ Confirmer le rejet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}