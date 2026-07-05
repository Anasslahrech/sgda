// src/pages/chef_chantier/Demandes.jsx
import { useState, useEffect, useCallback, useRef } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'
import { useToast } from '../../components/UI/Toast'

const STATUT_LABELS = { brouillon: 'Brouillon', soumis: 'Soumis', valide: 'Validé', rejete: 'Rejeté' }
const STATUT_CLS    = { brouillon: 'badge-gray', soumis: 'badge-blue', valide: 'badge-green', rejete: 'badge-red' }

const EMPTY_FORM = { objet: '', description: '', chantier_id: '' }
const EMPTY_SUBMIT = {
  chantier_id: '',
  notes: '',
  lignes: [{ designation: '', unite: 'U', quantite: 1 }],
}

export default function ChefDemandes() {
  const [demandes,   setDemandes]   = useState([])
  const [chantiers,  setChantiers]  = useState([])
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
  const { success, error: toastError, warning, confirm } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get('/demandes')
      setDemandes(r.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    api.get('/chantiers/actifs')
      .then(r => setChantiers(r.data.data || r.data || []))
      .catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  // Helper : retrouver le nom du chantier depuis son id
  const nomChantier = (d) => {
    if (d.chantier?.nom) return d.chantier.nom
    if (d.chantier?.name) return d.chantier.name
    if (d.chantier_id) {
      const ch = chantiers.find(c => String(c.id) === String(d.chantier_id))
      if (ch) return ch.nom || ch.name
    }
    return '—'
  }

  const filtered = demandes.filter(d => {
    const ok1 = !search
      || d.objet?.toLowerCase().includes(search.toLowerCase())
      || d.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || d.statut === filterSt
    return ok1 && ok2
  })

  const f  = k => e => setForm(p => ({ ...p, [k]: e.target.value }))
  const sf = k => e => setSubmitForm(p => ({ ...p, [k]: e.target.value }))

  // ── Lignes ────────────────────────────────────────────────────
  const addLigne = () => setSubmitForm(p => ({
    ...p, lignes: [...p.lignes, { designation: '', unite: 'U', quantite: 1 }]
  }))
  const removeLigne = idx => setSubmitForm(p => ({
    ...p, lignes: p.lignes.filter((_, i) => i !== idx)
  }))
  const updateLigne = (idx, key, val) => setSubmitForm(p => {
    const lignes = [...p.lignes]
    lignes[idx] = { ...lignes[idx], [key]: val }
    return { ...p, lignes }
  })

  const closeModal = () => {
    setModal(null); setError('')
    submittingRef.current = false
  }

  // ── CRUD brouillon ────────────────────────────────────────────
  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/demandes', form)
      closeModal(); setForm(EMPTY_FORM); load()
      success('Demande créée', 'Brouillon enregistré.')
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création')
    } finally { setSaving(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.put(`/demandes/${selected.id}`, form)
      closeModal(); load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour')
    } finally { setSaving(false) }
  }

  const handleDelete = async (d) => {
    const target = d || selected
    const ok = await confirm({
      icon: '🗑️', title: 'Supprimer la demande ?',
      message: `La demande ${target.reference} — "${target.objet}" sera supprimée définitivement.`,
      danger: true, confirmLabel: 'Supprimer', cancelLabel: 'Annuler',
    })
    if (!ok) return
    setSaving(true)
    try {
      await api.delete(`/demandes/${target.id}`)
      if (modal) closeModal()
      load()
      success('Demande supprimée', `${target.reference} supprimée.`)
    } catch (err) {
      toastError('Erreur', err.response?.data?.message || 'Erreur')
    } finally { setSaving(false) }
  }

  // ── Soumettre ─────────────────────────────────────────────────
  const handleSoumettre = async e => {
    e.preventDefault()
    if (submittingRef.current || saving) return
    submittingRef.current = true
    setSaving(true); setError('')
    try {
      const check = await api.get(`/demandes/${selected.id}`)
      if (check.data.statut !== 'brouillon') {
        setError('Cette demande est déjà soumise. Actualisez la page.')
        submittingRef.current = false; setSaving(false); return
      }
      const payload = {
        chantier_id: submitForm.chantier_id || undefined,
        notes:       submitForm.notes,
        lignes:      submitForm.lignes.filter(l => l.designation?.trim()),
      }
      await api.post(`/demandes/${selected.id}/soumettre`, payload)
      closeModal(); setSubmitForm(EMPTY_SUBMIT); load()
      success('Demande soumise !', 'Le magasinier va créer le bon de commande.', 5000)
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la soumission')
      submittingRef.current = false
    } finally { setSaving(false) }
  }

  const openCreate = () => { setForm(EMPTY_FORM); setError(''); setModal('create') }

  const openEdit = d => {
    setSelected(d)
    setForm({ objet: d.objet, description: d.description || '', chantier_id: d.chantier_id || '' })
    setError(''); setModal('edit')
  }

  const openView = d => { setSelected(d); setModal('view') }

  const openSubmit = d => {
    const fresh = demandes.find(x => x.id === d.id)
    if (fresh?.statut !== 'brouillon') {
      warning('Action impossible', `Cette demande est en statut "${STATUT_LABELS[fresh?.statut]}" et ne peut plus être soumise.`)
      load(); return
    }
    setSelected(fresh)
    setSubmitForm({
      ...EMPTY_SUBMIT,
      // Pré-remplir le chantier depuis la demande existante
      chantier_id: fresh.chantier_id || '',
      lignes: fresh.lignes?.length
        ? fresh.lignes.map(l => ({ designation: l.designation, unite: l.unite || 'U', quantite: l.quantite || 1 }))
        : [{ designation: fresh.objet, unite: 'U', quantite: 1 }],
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
      <div className="crud-header">
        <div>
          <h1>Mes demandes d'achat</h1>
          <p>
            {stats.total} demande(s) · {stats.brouillon} brouillon ·{' '}
            {stats.soumis} soumise(s) · {stats.valide} traitée(s)
          </p>
        </div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouvelle demande</button>
      </div>

      <ExportImport type="demandes" label="Demandes" onImportDone={load} />

      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '9px 13px', marginBottom: 8, fontSize: 11, color: '#1d4ed8', lineHeight: 1.6 }}>
        <strong>📋 Flux :</strong> Créer en brouillon (objet + articles) → Soumettre au magasinier
        → Le magasinier crée le <strong>Bon de Commande</strong> avec fournisseur et prix
      </div>

      <div className="filter-row">
        <input className="search-inp" placeholder="Rechercher par objet ou référence…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
        <button className="btn-action ghost" onClick={load}>🔄</button>
      </div>

      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence</th><th>Objet</th><th>Chantier</th>
                <th>BC créé</th><th>Statut</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7} className="empty-state">Aucune demande trouvée</td></tr>
                : filtered.map(d => (
                  <tr key={d.id}>
                    <td><code>{d.reference}</code></td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{d.objet}</div>
                      {d.description && (
                        <div style={{ fontSize: 11, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 240 }}>
                          {d.description}
                        </div>
                      )}
                    </td>
                    {/* Chantier — résolu depuis la relation OU la liste locale */}
                    <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{nomChantier(d)}</td>
                    <td>
                      {d.bons_commande?.length > 0
                        ? <code style={{ fontSize: 10, color: '#15803d', background: '#f0fdf4', padding: '2px 6px', borderRadius: 4 }}>
                            {d.bons_commande[0].reference}
                          </code>
                        : <span style={{ fontSize: 10, color: '#94a3b8' }}>
                            {d.statut === 'soumis' ? '⏳ En attente magasinier' : '—'}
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
                            <button className="ic-btn red" title="Supprimer" onClick={() => handleDelete(d)}>🗑</button>
                          </>
                        )}
                        {d.statut === 'rejete' && (
                          <span style={{ fontSize: 10, color: '#b91c1c' }} title={d.motif_rejet}>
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
                <input value={form.objet} onChange={f('objet')} placeholder="Ex : Achat ciment Portland, PC bureau, fenêtres…" required />
              </div>
              <div className="fg">
                <label>Description</label>
                <textarea value={form.description} onChange={f('description')} rows={2} placeholder="Détails supplémentaires, spécifications…" />
              </div>
              <div className="fg">
                <label>Chantier concerné</label>
                {chantiers.length > 0 ? (
                  <select value={form.chantier_id} onChange={f('chantier_id')}>
                    <option value="">— Sélectionner un chantier —</option>
                    {chantiers.map(c => (
                      <option key={c.id} value={c.id}>{c.nom || c.name}{c.ville ? ` — ${c.ville}` : ''}</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.chantier_id} onChange={f('chantier_id')} placeholder="Nom du chantier" />
                )}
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
                <label>Chantier</label>
                {chantiers.length > 0 ? (
                  <select value={form.chantier_id} onChange={f('chantier_id')}>
                    <option value="">— Sélectionner —</option>
                    {chantiers.map(c => (
                      <option key={c.id} value={c.id}>{c.nom || c.name}</option>
                    ))}
                  </select>
                ) : (
                  <input value={form.chantier_id} onChange={f('chantier_id')} />
                )}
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
          <div className="dialog" style={{ maxWidth: 600 }}>
            <div className="dialog-head">
              <h3>Soumettre — {selected.reference}</h3>
              <button onClick={closeModal} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSoumettre} className="dialog-body">

              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 11, lineHeight: 1.6 }}>
                <strong>📋 {selected.objet}</strong>
                <br />
                <span style={{ color: '#1d4ed8' }}>
                  Le magasinier recevra cette demande et créera le bon de commande avec fournisseur et prix.
                </span>
              </div>

              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12, color: '#b91c1c' }}>
                  ⚠️ {error}
                </div>
              )}




              {/* Chantier — pré-rempli depuis la demande */}
{/* Chantier — affiché en lecture seule */}
{submitForm.chantier_id && (
  <div className="fg">
    <label>Chantier concerné</label>
    <div style={{
      padding: '.5rem .7rem',
      border: '1.5px solid var(--border-mid)',
      borderRadius: 6,
      fontSize: 13,
      background: '#f8fafc',
      color: 'var(--text-2)',
    }}>
      {chantiers.find(c => String(c.id) === String(submitForm.chantier_id))?.nom || '—'}
    </div>
  </div>
)}
              

              {/* Lignes — sans prix */}
              <div style={{ marginTop: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ fontSize: '.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--text-3)' }}>
                    Articles / Produits demandés *
                  </label>
                  <button type="button" className="btn-action ghost" style={{ fontSize: 11, padding: '3px 10px' }} onClick={addLigne} disabled={saving}>
                    + Ajouter une ligne
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr 24px', gap: 4, marginBottom: 4 }}>
                  {['Désignation', 'Unité', 'Quantité', ''].map((h, i) => (
                    <span key={i} style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.05em' }}>{h}</span>
                  ))}
                </div>
                {submitForm.lignes.map((ligne, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr 24px', gap: 4, marginBottom: 4, alignItems: 'center' }}>
                    <input
                      placeholder="Ex: Ciment Portland 50kg, PC i5, fenêtre alu…"
                      value={ligne.designation}
                      onChange={e => updateLigne(idx, 'designation', e.target.value)}
                      required disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }}
                    />
                    <input
                      placeholder="U"
                      value={ligne.unite}
                      onChange={e => updateLigne(idx, 'unite', e.target.value)}
                      disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }}
                    />
                    <input
                      type="number" placeholder="1" min="0" step="0.01"
                      value={ligne.quantite}
                      onChange={e => updateLigne(idx, 'quantite', e.target.value)}
                      disabled={saving}
                      style={{ padding: '.4rem .7rem', border: '1.5px solid var(--border-mid)', borderRadius: 6, fontSize: 12, fontFamily: 'inherit', width: '100%' }}
                    />
                    {submitForm.lignes.length > 1
                      ? <button type="button" onClick={() => removeLigne(idx)} disabled={saving}
                          style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 16, cursor: 'pointer', padding: 0, lineHeight: 1 }}>×</button>
                      : <span />}
                  </div>
                ))}
              </div>

              <div className="fg">
                <label>Notes / Remarques</label>
                <textarea value={submitForm.notes} onChange={sf('notes')} rows={2} placeholder="Urgence, spécifications particulières, lieu de livraison…" disabled={saving} />
              </div>

              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={closeModal} disabled={saving}>Annuler</button>
                <button type="submit" className="btn-action success" disabled={saving || submittingRef.current}>
                  {saving ? '⏳ Soumission…' : '↑ Envoyer au magasinier'}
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
                  ['Objet',       selected.objet],
                  ['Description', selected.description || '—'],
                  ['Chantier',    nomChantier(selected)],
                  ['Demandeur',   selected.demandeur?.name || '—'],
                  ['Validé par',  selected.validateur?.name || '—'],
                  ['Motif rejet', selected.motif_rejet || '—'],
                  ['BC généré',   selected.bons_commande?.[0]?.reference || '—'],
                  ['Date',        selected.created_at ? new Date(selected.created_at).toLocaleDateString('fr-FR') : '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${STATUT_CLS[selected.statut]}`}>{STATUT_LABELS[selected.statut]}</span>
                </div>
              </div>
              {selected.lignes?.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, marginBottom: 6 }}>Articles demandés</p>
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
    </div>
  )
}