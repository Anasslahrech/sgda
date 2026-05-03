// ── ComptableFactures ─────────────────────────────────────────
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const F_CLS = { en_attente:'badge-amber', payee:'badge-green', en_retard:'badge-red' }
const F_LBL = { en_attente:'En attente', payee:'Payée', en_retard:'En retard' }

export default function ComptableFactures() {
  const [factures, setFactures] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [filterSt, setFilterSt] = useState('')
  const [modal,    setModal]    = useState(null)
  const [selected, setSelected] = useState(null)
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')
  const [form,     setForm]     = useState({ bon_commande_id:'', numero_facture:'', fournisseur:'', montant_ht:'', tva:'20', date_facture:'', date_echeance:'', notes:'' })

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/factures'); setFactures(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = factures.filter(f => {
    const ok1 = !search || f.numero_facture?.toLowerCase().includes(search.toLowerCase()) || f.fournisseur?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || f.statut === filterSt
    return ok1 && ok2
  })

  const f = k => e => setForm(p => ({...p, [k]: e.target.value}))
  const ttc = () => ((parseFloat(form.montant_ht)||0) * (1 + (parseFloat(form.tva)||0)/100)).toFixed(2)

  const openCreate = () => { setForm({ bon_commande_id:'', numero_facture:'', fournisseur:'', montant_ht:'', tva:'20', date_facture:'', date_echeance:'', notes:'' }); setError(''); setModal('create') }
  const openEdit   = fc => { setSelected(fc); setForm({ bon_commande_id:fc.bon_commande_id, numero_facture:fc.numero_facture, fournisseur:fc.fournisseur, montant_ht:fc.montant_ht, tva:fc.tva, date_facture:fc.date_facture||'', date_echeance:fc.date_echeance||'', notes:fc.notes||'' }); setError(''); setModal('edit') }
  const openView   = fc => { setSelected(fc); setModal('view') }
  const openDelete = fc => { setSelected(fc); setError(''); setModal('delete') }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.post('/factures', form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.put(`/factures/${selected.id}`, form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true)
    try { await api.delete(`/factures/${selected.id}`); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const marquerPayee = async fc => {
    try { await api.post(`/factures/${fc.id}/marquer-payee`); load() }
    catch (e) { alert(e.response?.data?.message || 'Erreur') }
  }

  const totalImpaye = filtered.filter(f=>f.statut!=='payee').reduce((s,f)=>s+Number(f.montant_ttc||0),0)

  const FormBody = () => (
    <>
      {error && <div className="err-box">{error}</div>}
      <div className="form-2col">
        <div className="fg"><label>N° Facture *</label><input value={form.numero_facture} onChange={f('numero_facture')} placeholder="FACT-2024-0001" required/></div>
        <div className="fg"><label>Fournisseur *</label><input value={form.fournisseur} onChange={f('fournisseur')} placeholder="Nom fournisseur" required/></div>
        <div className="fg"><label>Montant HT *</label><input type="number" value={form.montant_ht} onChange={f('montant_ht')} placeholder="0.00" required min="0" step="0.01"/></div>
        <div className="fg"><label>TVA (%)</label><input type="number" value={form.tva} onChange={f('tva')} min="0" max="100"/></div>
        <div className="fg"><label>Montant TTC</label><input value={ttc()+' MAD'} readOnly className="readonly-inp"/></div>
        <div className="fg"><label>Date facture *</label><input type="date" value={form.date_facture} onChange={f('date_facture')} required/></div>
        <div className="fg"><label>Date échéance</label><input type="date" value={form.date_echeance} onChange={f('date_echeance')}/></div>
      </div>
      <div className="fg"><label>Notes</label><textarea value={form.notes} onChange={f('notes')} rows={2}/></div>
    </>
  )

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div><h1>Factures</h1><p>{filtered.filter(f=>f.statut!=='payee').length} impayée(s) · {totalImpaye.toLocaleString('fr-FR')} MAD restant</p></div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouvelle facture</button>
      </div>

      <ExportImport type="factures" label="Factures" />

      <div className="filter-row">
        <input className="search-inp" placeholder="N° facture ou fournisseur..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e=>setFilterSt(e.target.value)}>
          <option value="">Tous</option>
          {Object.entries(F_LBL).map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
        {(search||filterSt) && <button className="btn-action ghost" onClick={()=>{setSearch('');setFilterSt('')}}>✕ Reset</button>}
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>N° Facture</th><th>Fournisseur</th><th>Montant HT</th><th>Montant TTC</th><th>Statut</th><th>Date</th><th>Échéance</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={8} className="empty-state">Aucune facture</td></tr>
              : filtered.map(fc => (
                <tr key={fc.id}>
                  <td><code>{fc.numero_facture}</code></td>
                  <td><strong>{fc.fournisseur}</strong></td>
                  <td>{Number(fc.montant_ht).toLocaleString('fr-FR')} MAD</td>
                  <td><strong>{Number(fc.montant_ttc).toLocaleString('fr-FR')} MAD</strong></td>
                  <td><span className={`badge ${F_CLS[fc.statut]}`}>{F_LBL[fc.statut]}</span></td>
                  <td>{fc.date_facture||'—'}</td>
                  <td className={fc.statut!=='payee'&&fc.date_echeance&&new Date(fc.date_echeance)<new Date()?'text-red':''}>
                    {fc.date_echeance||'—'}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" onClick={()=>openView(fc)}>👁</button>
                      <button className="ic-btn" onClick={()=>openEdit(fc)}>✏️</button>
                      {fc.statut==='en_attente' && <button className="btn-action success sm" onClick={()=>marquerPayee(fc)}>✓ Payée</button>}
                      <button className="ic-btn red" onClick={()=>openDelete(fc)}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal==='create' && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}><div className="dialog dialog-lg"><div className="dialog-head"><h3>Nouvelle facture</h3><button onClick={()=>setModal(null)}>×</button></div><form onSubmit={handleCreate} className="dialog-body"><FormBody/><div className="dialog-foot"><button type="button" className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button><button type="submit" className="btn-action primary" disabled={saving}>{saving?'Création...':'Créer'}</button></div></form></div></div>}
      {modal==='edit' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}><div className="dialog dialog-lg"><div className="dialog-head"><h3>Modifier — {selected.numero_facture}</h3><button onClick={()=>setModal(null)}>×</button></div><form onSubmit={handleEdit} className="dialog-body"><FormBody/><div className="dialog-foot"><button type="button" className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button><button type="submit" className="btn-action primary" disabled={saving}>{saving?'Enregistrement...':'Enregistrer'}</button></div></form></div></div>}

      {modal==='view' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}><div className="dialog dialog-sm"><div className="dialog-head"><h3>{selected.numero_facture}</h3><button onClick={()=>setModal(null)}>×</button></div><div className="dialog-body"><div className="detail-list">{[['Fournisseur',selected.fournisseur],['Montant HT',Number(selected.montant_ht).toLocaleString('fr-FR')+' MAD'],['TVA',selected.tva+'%'],['Montant TTC',Number(selected.montant_ttc).toLocaleString('fr-FR')+' MAD'],['Statut',<span className={`badge ${F_CLS[selected.statut]}`}>{F_LBL[selected.statut]}</span>],['Date',selected.date_facture||'—'],['Échéance',selected.date_echeance||'—'],['Paiement',selected.date_paiement||'—']].map(([k,v],i)=><div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>)}</div><div className="dialog-foot"><button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>{selected.statut==='en_attente'&&<button className="btn-action success" onClick={()=>{marquerPayee(selected);setModal(null)}}>✓ Marquer payée</button>}</div></div></div></div>}
      {modal==='delete' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}><div className="dialog dialog-sm"><div className="dialog-head"><h3>Supprimer la facture</h3><button onClick={()=>setModal(null)}>×</button></div><div className="dialog-body"><div className="confirm-warn"><span>⚠️</span><p>Supprimer <strong>{selected.numero_facture}</strong> ?</p></div>{error&&<div className="err-box">{error}</div>}<div className="dialog-foot"><button className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button><button className="btn-action danger" onClick={handleDelete} disabled={saving}>{saving?'...':'Supprimer'}</button></div></div></div></div>}
    </div>
  )
}