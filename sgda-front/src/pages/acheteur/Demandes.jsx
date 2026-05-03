import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const STATUT_LABELS = { brouillon:'Brouillon', soumis:'Soumis', valide:'Validé', rejete:'Rejeté' }
const STATUT_CLS    = { brouillon:'badge-gray', soumis:'badge-blue', valide:'badge-green', rejete:'badge-red' }

export default function AcheteurDemandes() {
  const [demandes, setDemandes] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [filterSt, setFilterSt] = useState('')
  const [modal,    setModal]    = useState(null)
  const [selected, setSelected] = useState(null)
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')
  const [form,     setForm]     = useState({ objet:'', description:'', montant_estime:'' })

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/demandes'); setDemandes(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = demandes.filter(d => {
    const ok1 = !search || d.objet?.toLowerCase().includes(search.toLowerCase()) || d.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || d.statut === filterSt
    return ok1 && ok2
  })

  const f = k => e => setForm(p => ({...p, [k]: e.target.value}))

  const openCreate = () => { setForm({ objet:'', description:'', montant_estime:'' }); setError(''); setModal('create') }
  const openEdit   = d => { setSelected(d); setForm({ objet:d.objet, description:d.description||'', montant_estime:d.montant_estime }); setError(''); setModal('edit') }
  const openView   = d => { setSelected(d); setModal('view') }
  const openDelete = d => { setSelected(d); setError(''); setModal('delete') }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.post('/demandes', form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.put(`/demandes/${selected.id}`, form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true)
    try { await api.delete(`/demandes/${selected.id}`); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const soumettre = async d => {
    try { await api.put(`/demandes/${d.id}`, { statut:'soumis' }); load() }
    catch (err) { alert(err.response?.data?.message || 'Erreur') }
  }

  const totalMontant = filtered.reduce((s, d) => s + Number(d.montant_estime || 0), 0)

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div><h1>Demandes d'achat</h1><p>{filtered.length} demande(s) · Total: {totalMontant.toLocaleString('fr-FR')} MAD</p></div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouvelle demande</button>
      </div>

      <ExportImport type="demandes" label="Demandes" canImport onImportDone={load} />

      <div className="filter-row">
        <input className="search-inp" placeholder="Rechercher par objet ou référence..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e=>setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUT_LABELS).map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
        {(search||filterSt) && <button className="btn-action ghost" onClick={()=>{setSearch('');setFilterSt('')}}>✕ Reset</button>}
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Référence</th><th>Objet</th><th>Montant estimé</th><th>Statut</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={6} className="empty-state">Aucune demande trouvée</td></tr>
              : filtered.map(d => (
                <tr key={d.id}>
                  <td><code>{d.reference}</code></td>
                  <td><strong>{d.objet}</strong></td>
                  <td><strong>{Number(d.montant_estime).toLocaleString('fr-FR')} MAD</strong></td>
                  <td><span className={`badge ${STATUT_CLS[d.statut]}`}>{STATUT_LABELS[d.statut]}</span></td>
                  <td>{new Date(d.created_at).toLocaleDateString('fr-FR')}</td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" onClick={()=>openView(d)} title="Voir">👁</button>
                      {d.statut === 'brouillon' && <>
                        <button className="ic-btn" onClick={()=>openEdit(d)} title="Modifier">✏️</button>
                        <button className="ic-btn green" onClick={()=>soumettre(d)} title="Soumettre">📤</button>
                        <button className="ic-btn red" onClick={()=>openDelete(d)} title="Supprimer">🗑</button>
                      </>}
                      {d.statut === 'rejete' && <span className="reject-reason" title={d.motif_rejet}>⚠️ {d.motif_rejet?.substring(0,30)}...</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE */}
      {modal==='create' && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog">
          <div className="dialog-head"><h3>Nouvelle demande d'achat</h3><button onClick={()=>setModal(null)}>×</button></div>
          <form onSubmit={handleCreate} className="dialog-body">
            {error && <div className="err-box">{error}</div>}
            <div className="fg"><label>Objet de la demande *</label><input value={form.objet} onChange={f('objet')} placeholder="Ex: Achat de fournitures informatiques" required/></div>
            <div className="fg"><label>Description</label><textarea value={form.description} onChange={f('description')} placeholder="Détails, justification..." rows={3}/></div>
            <div className="fg"><label>Montant estimé (MAD) *</label><input type="number" value={form.montant_estime} onChange={f('montant_estime')} placeholder="0.00" required min="0" step="0.01"/></div>
            <div className="dialog-foot">
              <button type="button" className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button type="submit" className="btn-action primary" disabled={saving}>{saving?'Création...':'Enregistrer'}</button>
            </div>
          </form>
        </div>
      </div>}

      {/* EDIT */}
      {modal==='edit' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog">
          <div className="dialog-head"><h3>Modifier — {selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <form onSubmit={handleEdit} className="dialog-body">
            {error && <div className="err-box">{error}</div>}
            <div className="fg"><label>Objet *</label><input value={form.objet} onChange={f('objet')} required/></div>
            <div className="fg"><label>Description</label><textarea value={form.description} onChange={f('description')} rows={3}/></div>
            <div className="fg"><label>Montant estimé (MAD) *</label><input type="number" value={form.montant_estime} onChange={f('montant_estime')} required min="0" step="0.01"/></div>
            <div className="dialog-foot">
              <button type="button" className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button type="submit" className="btn-action primary" disabled={saving}>{saving?'Modification...':'Enregistrer'}</button>
            </div>
          </form>
        </div>
      </div>}

      {/* VIEW */}
      {modal==='view' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>{selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="detail-list">
              <div className="detail-row"><span>Objet</span><strong>{selected.objet}</strong></div>
              <div className="detail-row"><span>Montant</span><strong>{Number(selected.montant_estime).toLocaleString('fr-FR')} MAD</strong></div>
              <div className="detail-row"><span>Statut</span><span className={`badge ${STATUT_CLS[selected.statut]}`}>{STATUT_LABELS[selected.statut]}</span></div>
              {selected.description && <div className="detail-row"><span>Description</span><p>{selected.description}</p></div>}
              {selected.motif_rejet && <div className="detail-row"><span>Motif rejet</span><p className="text-red">{selected.motif_rejet}</p></div>}
              {selected.validateur && <div className="detail-row"><span>Traité par</span><strong>{selected.validateur?.name}</strong></div>}
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>
              {selected.statut === 'brouillon' && <>
                <button className="btn-action primary" onClick={()=>openEdit(selected)}>Modifier</button>
                <button className="btn-action success" onClick={()=>{soumettre(selected);setModal(null)}}>Soumettre</button>
              </>}
            </div>
          </div>
        </div>
      </div>}

      {/* DELETE */}
      {modal==='delete' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>Supprimer la demande</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="confirm-warn"><span>⚠️</span><p>Supprimer <strong>{selected.reference}</strong> définitivement ?</p></div>
            {error && <div className="err-box">{error}</div>}
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button className="btn-action danger" onClick={handleDelete} disabled={saving}>{saving?'Suppression...':'Supprimer'}</button>
            </div>
          </div>
        </div>
      </div>}
    </div>
  )
}