import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

export default function ResponsableValidation() {
  const [demandes,   setDemandes]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [motif,      setMotif]      = useState('')
  const [processing, setProcessing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/demandes-a-valider'); setDemandes(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = demandes.filter(d =>
    !search || d.objet?.toLowerCase().includes(search.toLowerCase()) ||
    d.reference?.toLowerCase().includes(search.toLowerCase()) ||
    d.demandeur?.name?.toLowerCase().includes(search.toLowerCase())
  )

  const valider = async d => {
    setProcessing(true)
    try { await api.post(`/demandes/${d.id}/valider`); setModal(null); load() }
    finally { setProcessing(false) }
  }

  const rejeter = async () => {
    if (!motif.trim()) return
    setProcessing(true)
    try { await api.post(`/demandes/${selected.id}/rejeter`, { motif_rejet: motif }); setModal(null); setMotif(''); load() }
    finally { setProcessing(false) }
  }

  const openView   = d => { setSelected(d); setModal('view') }
  const openRejet  = d => { setSelected(d); setMotif(''); setModal('rejeter') }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Validation des demandes</h1>
          <p>{filtered.length} demande(s) en attente</p>
        </div>
        <ExportImport type="demandes" label="Demandes" />
      </div>

      <div className="filter-row">
        <input className="search-inp" placeholder="Rechercher par objet, référence, demandeur..." value={search} onChange={e=>setSearch(e.target.value)} />
        {search && <button className="btn-action ghost" onClick={()=>setSearch('')}>✕ Reset</button>}
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Référence</th><th>Objet</th><th>Demandeur</th><th>Montant</th><th>Soumis le</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={6} className="empty-state">🎉 Aucune demande en attente</td></tr>
                : filtered.map(d => (
                  <tr key={d.id}>
                    <td><code>{d.reference}</code></td>
                    <td>
                      <div><strong>{d.objet}</strong></div>
                      {d.description && <div className="sub-text">{d.description.substring(0,60)}...</div>}
                    </td>
                    <td><div className="user-info"><div className="avatar sm">{d.demandeur?.name?.charAt(0)}</div>{d.demandeur?.name}</div></td>
                    <td><strong>{Number(d.montant_estime).toLocaleString('fr-FR')} MAD</strong></td>
                    <td>{new Date(d.updated_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" onClick={()=>openView(d)} title="Détails">👁</button>
                        <button className="btn-action success sm" onClick={()=>valider(d)} disabled={processing}>✓ Valider</button>
                        <button className="btn-action danger sm" onClick={()=>openRejet(d)} disabled={processing}>✕ Rejeter</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW */}
      {modal==='view' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog">
          <div className="dialog-head"><h3>{selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="detail-list">
              <div className="detail-row"><span>Objet</span><strong>{selected.objet}</strong></div>
              <div className="detail-row"><span>Montant estimé</span><strong>{Number(selected.montant_estime).toLocaleString('fr-FR')} MAD</strong></div>
              <div className="detail-row"><span>Demandeur</span><strong>{selected.demandeur?.name}</strong></div>
              <div className="detail-row"><span>Email</span><code>{selected.demandeur?.email}</code></div>
              {selected.description && <div className="detail-row full"><span>Description</span><p>{selected.description}</p></div>}
              <div className="detail-row"><span>Soumis le</span><strong>{new Date(selected.updated_at).toLocaleDateString('fr-FR')}</strong></div>
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>
              <button className="btn-action danger" onClick={()=>openRejet(selected)}>✕ Rejeter</button>
              <button className="btn-action success" onClick={()=>valider(selected)} disabled={processing}>{processing?'...':'✓ Valider'}</button>
            </div>
          </div>
        </div>
      </div>}

      {/* REJETER */}
      {modal==='rejeter' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>Rejeter — {selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="fg">
              <label>Motif du rejet *</label>
              <textarea value={motif} onChange={e=>setMotif(e.target.value)} placeholder="Expliquez la raison du rejet..." rows={4}/>
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button className="btn-action danger" onClick={rejeter} disabled={!motif.trim()||processing}>{processing?'Rejet...':'Confirmer le rejet'}</button>
            </div>
          </div>
        </div>
      </div>}
    </div>
  )
}