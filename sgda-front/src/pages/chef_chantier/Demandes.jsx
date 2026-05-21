// src/pages/chef_chantier/Demandes.jsx
import { useState, useEffect, useCallback, useRef } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import FournisseurSelect from '../../components/UI/FournisseurSelect'
import api from '../../api/axios'

const STATUT_LABELS = { brouillon:'Brouillon', soumis:'Soumis', valide:'Validé', rejete:'Rejeté' }
const STATUT_CLS    = { brouillon:'badge-gray', soumis:'badge-blue', valide:'badge-green', rejete:'badge-red' }
const EMPTY_FORM    = { objet:'', description:'', montant_estime:'' }
const EMPTY_SUBMIT  = {
  fournisseur_id:        '',   // ← ID sélectionné dans le dropdown
  fournisseur:           '',   // ← nom synchronisé automatiquement
  chantier_id:           '',   // ← ID chantier sélectionné
  chantier:              '',   // ← nom synchronisé automatiquement
  tva:                   '20',
  date_livraison_prevue: '',
  notes:                 '',
  lignes: [{ designation: '', unite: 'U', quantite: 1, prix_unitaire: '' }],
}

export default function ChefDemandes() {
  const [demandes,   setDemandes]   = useState([])
  const [chantiers,  setChantiers]  = useState([])   // ← liste des chantiers
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterSt,   setFilterSt]   = useState('')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [submitForm, setSubmitForm] = useState(EMPTY_SUBMIT)
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState('')

  const submittingRef = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get('/demandes')
      setDemandes(r.data.data || [])
    } finally {
      setLoading(false)
    }
  }, [])

  // Charger les chantiers une seule fois
  useEffect(() => {
    api.get('/chantiers')
      .then(r => setChantiers(r.data.data || r.data || []))
      .catch(() => {})   // pas bloquant si l'endpoint n'existe pas encore
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = demandes.filter(d => {
    const ok1 = !search
      || d.objet?.toLowerCase().includes(search.toLowerCase())
      || d.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || d.statut === filterSt
    return ok1 && ok2
  })

  const f  = k => e => setForm(p => ({ ...p, [k]: e.target.value }))
  const sf = k => e => setSubmitForm(p => ({ ...p, [k]: e.target.value }))

  // ── Fournisseur — callback FournisseurSelect ──────────────────
  const handleFournisseurChange = fournisseur => {
    if (!fournisseur) {
      setSubmitForm(p => ({ ...p, fournisseur_id: '', fournisseur: '' }))
      return
    }
    setSubmitForm(p => ({
      ...p,
      fournisseur_id: fournisseur.id,
      fournisseur:    fournisseur.nom,
    }))
  }

  // ── Chantier — sélection dans le dropdown ─────────────────────
  const handleChantierChange = e => {
    const id = e.target.value
    if (!id) {
      setSubmitForm(p => ({ ...p, chantier_id: '', chantier: '' }))
      return
    }
    const ch = chantiers.find(c => String(c.id) === String(id))
    setSubmitForm(p => ({
      ...p,
      chantier_id: id,
      chantier:    ch?.nom || ch?.name || '',
    }))
  }

  const addLigne = () => setSubmitForm(p => ({
    ...p, lignes: [...p.lignes, { designation: '', unite: 'U', quantite: 1, prix_unitaire: '' }]
  }))

  const removeLigne = idx => setSubmitForm(p => ({
    ...p, lignes: p.lignes.filter((_, i) => i !== idx)
  }))

  const updateLigne = (idx, key, val) => setSubmitForm(p => {
    const lignes = [...p.lignes]
    lignes[idx] = { ...lignes[idx], [key]: val }
    return { ...p, lignes }
  })

  const totalHT = submitForm.lignes.reduce((s, l) =>
    s + (parseFloat(l.quantite) || 0) * (parseFloat(l.prix_unitaire) || 0), 0)

  const totalTTC = totalHT > 0
    ? totalHT * (1 + parseFloat(submitForm.tva || 0) / 100)
    : Number(selected?.montant_estime || 0) * (1 + Number(submitForm.tva || 0) / 100)

  const closeModal = () => {
    setModal(null)
    setError('')
    submittingRef.current = false
  }

  // ── CREATE ────────────────────────────────────────────────────
  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/demandes', form)
      closeModal(); setForm(EMPTY_FORM); load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création')
    } finally { setSaving(false) }
  }

  // ── EDIT ──────────────────────────────────────────────────────
  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.put(`/demandes/${selected.id}`, form)
      closeModal(); load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour')
    } finally { setSaving(false) }
  }

  // ── DELETE ────────────────────────────────────────────────────
  const handleDelete = async () => {
    setSaving(true); setError('')
    try {
      await api.delete(`/demandes/${selected.id}`)
      closeModal(); load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur')
    } finally { setSaving(false) }
  }

  // ── SOUMETTRE ─────────────────────────────────────────────────
  const handleSoumettre = async e => {
    e.preventDefault()
    if (submittingRef.current || saving) return
    submittingRef.current = true
    setSaving(true); setError('')

    try {
      const check = await api.get(`/demandes/${selected.id}`)
      if (check.data.statut !== 'brouillon') {
        setError('Cette demande est déjà soumise. Actualisez la page.')
        submittingRef.current = false
        setSaving(false)
        return
      }

      const payload = {
        ...submitForm,
        lignes: submitForm.lignes.filter(l => l.designation?.trim()),
      }

      const res = await api.post(`/demandes/${selected.id}/soumettre`, payload)
      closeModal()
      setSubmitForm(EMPTY_SUBMIT)
      load()
      alert(
        `✅ Demande soumise !\n` +
        `Bon de Commande ${res.data.bon_commande?.reference} créé automatiquement.\n` +
        `Envoyé au magasinier pour validation.`
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la soumission')
      submittingRef.current = false
    } finally { setSaving(false) }
  }

  // ── Ouverture modales ─────────────────────────────────────────
  const openCreate = () => { setForm(EMPTY_FORM); setError(''); setModal('create') }
  const openEdit   = d => {
    setSelected(d)
    setForm({ objet: d.objet, description: d.description || '', montant_estime: d.montant_estime })
    setError(''); setModal('edit')
  }
  const openView   = d => { setSelected(d); setModal('view') }
  const openDelete = d => { setSelected(d); setError(''); setModal('delete') }

  const openSubmit = d => {
    const fresh = demandes.find(x => x.id === d.id)
    if (fresh?.statut !== 'brouillon') {
      alert(`Cette demande est en statut "${STATUT_LABELS[fresh?.statut]}" et ne peut plus être soumise.`)
      load(); return
    }
    setSelected(fresh)
    setSubmitForm({
      ...EMPTY_SUBMIT,
      lignes: [{ designation: fresh.objet, unite: 'U', quantite: 1, prix_unitaire: fresh.montant_estime }],
    })
    setError('')
    submittingRef.current = false
    setModal('soumettre')
  }

  const stats = {
    total:     demandes.length,
    brouillon: demandes.filter(d => d.statut === 'brouillon').length,
    soumis:    demandes.filter(d => d.statut === 'soumis').length,
    valide:    demandes.filter(d => d.statut === 'valide').length,
  }

  return (
    <div className="crud-page">

      {/* ── En-tête ── */}
      <div className="crud-header">
        <div>
          <h1>Demandes d'achat</h1>
          <p>
            {stats.total} demande(s) · {stats.brouillon} brouillon ·{' '}
            {stats.soumis} soumise(s) · {stats.valide} validée(s)
          </p>
        </div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouvelle demande</button>
      </div>

      <ExportImport type="demandes" label="Demandes" onImportDone={load} />

      <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:8, padding:'9px 13px', marginBottom:8, fontSize:11, color:'#1d4ed8', lineHeight:1.6 }}>
        <strong>📋 Flux :</strong> Créer en brouillon → Renseigner fournisseur + lignes → Soumettre
        → <strong>BC généré automatiquement</strong> → Magasinier valide → Comptable émet chèque
      </div>

      {/* ── Filtres ── */}
      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Rechercher par objet ou référence…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
        <button className="btn-action ghost" onClick={load}>🔄</button>
      </div>

      {/* ── Table ── */}
      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence</th><th>Objet</th><th>Montant estimé</th>
                <th>BC auto-généré</th><th>Statut</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7} className="empty-state">Aucune demande trouvée</td></tr>
                : filtered.map(d => (
                  <tr key={d.id}>
                    <td><code>{d.reference}</code></td>
                    <td>
                      <div style={{ fontWeight:600, fontSize:13 }}>{d.objet}</div>
                      {d.description && (
                        <div style={{ fontSize:11, color:'var(--text-3)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:240 }}>
                          {d.description}
                        </div>
                      )}
                    </td>
                    <td><strong>{Number(d.montant_estime).toLocaleString('fr-FR')} MAD</strong></td>
                    <td>
                      {d.bons_commande?.length > 0
                        ? <code style={{ fontSize:10, color:'#15803d', background:'#f0fdf4', padding:'2px 6px', borderRadius:4 }}>
                            {d.bons_commande[0].reference}
                          </code>
                        : <span style={{ fontSize:10, color:'#94a3b8' }}>
                            {d.statut === 'brouillon' ? 'Sera créé à la soumission' : '—'}
                          </span>
                      }
                    </td>
                    <td><span className={`badge ${STATUT_CLS[d.statut]}`}>{STATUT_LABELS[d.statut]}</span></td>
                    <td>{d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir" onClick={() => openView(d)}>👁</button>
                        {d.statut === 'brouillon' && (
                          <>
                            <button className="ic-btn blue" title="Modifier" onClick={() => openEdit(d)}>✏️</button>
                            <button className="btn-action success sm" onClick={() => openSubmit(d)}>↑ Soumettre</button>
                            <button className="ic-btn red" title="Supprimer" onClick={() => openDelete(d)}>🗑</button>
                          </>
                        )}
                        {d.statut === 'rejete' && (
                          <span style={{ fontSize:10, color:'#b91c1c' }} title={d.motif_rejet}>
                            ⚠️ {d.motif_rejet?.substring(0, 30)}…
                          </span>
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

      {/* ══ MODAL CREATE ══════════════════════════════════════════ */}
      {modal === 'create' && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="dialog dialog-md">
            <div className="dialog-head">
              <h3>Nouvelle demande d'achat</h3>
              <button onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleCreate} className="dialog-body">
              {error && <div className="err-box">{error}</div>}
              <div className="fg">
                <label>Objet *</label>
                <input value={form.objet} onChange={f('objet')} placeholder="Ex : Achat de pneus Michelin" required />
              </div>
              <div className="fg">
                <label>Description</label>
                <textarea value={form.description} onChange={f('description')} rows={2} placeholder="Détails supplémentaires…" />
              </div>
              <div className="fg">
                <label>Montant estimé (MAD) *</label>
                <input type="number" value={form.montant_estime} onChange={f('montant_estime')} placeholder="0.00" required min="0" step="0.01" />
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={closeModal}>Annuler</button>
                <button type="submit" className="btn-action primary" disabled={saving}>
                  {saving ? 'Création…' : 'Créer en brouillon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL EDIT ════════════════════════════════════════════ */}
      {modal === 'edit' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="dialog dialog-md">
            <div className="dialog-head">
              <h3>Modifier — {selected.reference}</h3>
              <button onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleEdit} className="dialog-body">
              {error && <div className="err-box">{error}</div>}
              <div className="fg"><label>Objet *</label><input value={form.objet} onChange={f('objet')} required /></div>
              <div className="fg"><label>Description</label><textarea value={form.description} onChange={f('description')} rows={2} /></div>
              <div className="fg">
                <label>Montant estimé (MAD) *</label>
                <input type="number" value={form.montant_estime} onChange={f('montant_estime')} required min="0" step="0.01" />
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={closeModal}>Annuler</button>
                <button type="submit" className="btn-action primary" disabled={saving}>
                  {saving ? 'Mise à jour…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL SOUMETTRE ═══════════════════════════════════════ */}
      {modal === 'soumettre' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="dialog" style={{ maxWidth: 680 }}>
            <div className="dialog-head">
              <h3>Soumettre — {selected.reference}</h3>
              <button onClick={closeModal} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSoumettre} className="dialog-body">

              {/* Résumé */}
              <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'10px 12px', marginBottom:12, fontSize:11, lineHeight:1.6 }}>
                <strong>📋 {selected.objet}</strong> · Montant estimé :{' '}
                <strong>{Number(selected.montant_estime).toLocaleString('fr-FR')} MAD</strong>
                <br /><span style={{ color:'#15803d' }}>✅ Un BC sera créé automatiquement avec les lignes ci-dessous.</span>
              </div>

              {error && (
                <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'10px 12px', marginBottom:12, fontSize:12, color:'#b91c1c' }}>
                  ⚠️ {error}
                </div>
              )}

              {/* Fournisseur + Chantier */}
              <div className="form-2col">

                {/* ✅ FOURNISSEUR — dropdown depuis la base de données */}
                <div className="fg">
                  <label>Fournisseur *</label>
                  <FournisseurSelect
                    value={submitForm.fournisseur_id}
                    onChange={handleFournisseurChange}
                    required
                    disabled={saving}
                    placeholder="— Sélectionner un fournisseur —"
                  />
                </div>

                {/* ✅ CHANTIER — dropdown si données en base, sinon texte libre */}
                <div className="fg">
                  <label>Chantier</label>
                  {chantiers.length > 0 ? (
                    <select
                      value={submitForm.chantier_id}
                      onChange={handleChantierChange}
                      disabled={saving}
                    >
                      <option value="">— Sélectionner un chantier —</option>
                      {chantiers.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.nom || c.name}{c.ville ? ` — ${c.ville}` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <input
                        value={submitForm.chantier}
                        onChange={sf('chantier')}
                        placeholder="Nom du chantier / Départ"
                        disabled={saving}
                      />
                      <p style={{ fontSize:10, color:'#d97706', marginTop:3 }}>
                        ⚠️ Aucun chantier en base — saisie manuelle.
                      </p>
                    </>
                  )}
                </div>

                {/* TVA */}
                <div className="fg">
                  <label>TVA (%)</label>
                  <input type="number" value={submitForm.tva} onChange={sf('tva')} min="0" max="100" disabled={saving} />
                </div>

                {/* Date livraison */}
                <div className="fg">
                  <label>Date livraison prévue</label>
                  <input type="date" value={submitForm.date_livraison_prevue} onChange={sf('date_livraison_prevue')} disabled={saving} />
                </div>
              </div>

              {/* Lignes de commande */}
              <div style={{ marginTop:8, marginBottom:8 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                  <label style={{ fontSize:'.62rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.07em', color:'var(--text-3)' }}>
                    Lignes de commande *
                  </label>
                  <button type="button" className="btn-action ghost" style={{ fontSize:11, padding:'3px 10px' }} onClick={addLigne} disabled={saving}>
                    + Ajouter une ligne
                  </button>
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'3fr 1fr 1fr 1fr 28px', gap:4, marginBottom:4 }}>
                  {['Désignation','Unité','Quantité','P.U (MAD)',''].map((h, i) => (
                    <span key={i} style={{ fontSize:10, fontWeight:700, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'.05em' }}>{h}</span>
                  ))}
                </div>

                {submitForm.lignes.map((ligne, idx) => (
                  <div key={idx} style={{ display:'grid', gridTemplateColumns:'3fr 1fr 1fr 1fr 28px', gap:4, marginBottom:4, alignItems:'center' }}>
                    <input
                      placeholder="Ex: PNEUS 255/50 R 19 (MICHELIN)"
                      value={ligne.designation}
                      onChange={e => updateLigne(idx, 'designation', e.target.value)}
                      required disabled={saving}
                      style={{ padding:'.4rem .7rem', border:'1.5px solid var(--border-mid)', borderRadius:6, fontSize:12, fontFamily:'inherit', width:'100%' }}
                    />
                    <input
                      placeholder="U" value={ligne.unite}
                      onChange={e => updateLigne(idx, 'unite', e.target.value)}
                      disabled={saving}
                      style={{ padding:'.4rem .7rem', border:'1.5px solid var(--border-mid)', borderRadius:6, fontSize:12, fontFamily:'inherit', width:'100%' }}
                    />
                    <input
                      type="number" placeholder="1" min="0" step="0.01"
                      value={ligne.quantite}
                      onChange={e => updateLigne(idx, 'quantite', e.target.value)}
                      disabled={saving}
                      style={{ padding:'.4rem .7rem', border:'1.5px solid var(--border-mid)', borderRadius:6, fontSize:12, fontFamily:'inherit', width:'100%' }}
                    />
                    <input
                      type="number" placeholder="0.00" min="0" step="0.01"
                      value={ligne.prix_unitaire}
                      onChange={e => updateLigne(idx, 'prix_unitaire', e.target.value)}
                      disabled={saving}
                      style={{ padding:'.4rem .7rem', border:'1.5px solid var(--border-mid)', borderRadius:6, fontSize:12, fontFamily:'inherit', width:'100%' }}
                    />
                    {submitForm.lignes.length > 1 ? (
                      <button
                        type="button" onClick={() => removeLigne(idx)} disabled={saving}
                        style={{ background:'none', border:'none', color:'#dc2626', fontSize:16, cursor:'pointer', padding:0, lineHeight:1, display:'flex', alignItems:'center', justifyContent:'center' }}
                      >×</button>
                    ) : <span />}
                  </div>
                ))}

                {/* Totaux */}
                <div style={{ display:'flex', justifyContent:'flex-end', gap:16, marginTop:8, padding:'8px 12px', background:'#f8fafc', borderRadius:6, border:'1px solid var(--border)' }}>
                  <span style={{ fontSize:12, color:'var(--text-3)' }}>
                    Total HT : <strong style={{ color:'var(--text-1)' }}>{totalHT.toLocaleString('fr-FR', { minimumFractionDigits:2 })} MAD</strong>
                  </span>
                  <span style={{ fontSize:12, color:'var(--text-3)' }}>
                    TVA {submitForm.tva}% : <strong style={{ color:'var(--text-1)' }}>
                      {(totalHT * parseFloat(submitForm.tva || 0) / 100).toLocaleString('fr-FR', { minimumFractionDigits:2 })} MAD
                    </strong>
                  </span>
                  <span style={{ fontSize:13, fontWeight:700, color:'var(--green-darker)' }}>
                    Total TTC : {totalTTC.toLocaleString('fr-FR', { minimumFractionDigits:2 })} MAD
                  </span>
                </div>
              </div>

              <div className="fg">
                <label>Notes / Conditions</label>
                <textarea value={submitForm.notes} onChange={sf('notes')} rows={2} placeholder="Conditions, remarques…" disabled={saving} />
              </div>

              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={closeModal} disabled={saving}>Annuler</button>
                <button
                  type="submit"
                  className="btn-action success"
                  disabled={saving || submittingRef.current}
                >
                  {saving ? '⏳ Soumission en cours…' : '↑ Soumettre & créer BC'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL VIEW ════════════════════════════════════════════ */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="dialog dialog-sm">
            <div className="dialog-head"><h3>{selected.reference}</h3><button onClick={closeModal}>×</button></div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Objet',          selected.objet],
                  ['Description',    selected.description || '—'],
                  ['Montant estimé', `${Number(selected.montant_estime).toLocaleString('fr-FR')} MAD`],
                  ['Demandeur',      selected.demandeur?.name || '—'],
                  ['Validé par',     selected.validateur?.name || '—'],
                  ['Motif rejet',    selected.motif_rejet || '—'],
                  ['BC généré',      selected.bons_commande?.[0]?.reference || '—'],
                  ['Date',           selected.created_at ? new Date(selected.created_at).toLocaleDateString('fr-FR') : '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${STATUT_CLS[selected.statut]}`}>{STATUT_LABELS[selected.statut]}</span>
                </div>
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={closeModal}>Fermer</button>
                {selected.statut === 'brouillon' && (
                  <button className="btn-action success" onClick={() => { closeModal(); setTimeout(() => openSubmit(selected), 50) }}>
                    ↑ Soumettre
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL DELETE ══════════════════════════════════════════ */}
      {modal === 'delete' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && closeModal()}>
          <div className="dialog dialog-sm">
            <div className="dialog-head"><h3>Supprimer la demande</h3><button onClick={closeModal}>×</button></div>
            <div className="dialog-body">
              <div className="confirm-warn">
                <span>⚠️</span>
                <p>Supprimer <strong>{selected.reference}</strong> — <em>{selected.objet}</em> ?</p>
              </div>
              {error && <div className="err-box">{error}</div>}
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={closeModal}>Annuler</button>
                <button className="btn-action danger" onClick={handleDelete} disabled={saving}>
                  {saving ? '…' : 'Supprimer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}