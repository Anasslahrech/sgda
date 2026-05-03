// ── ResponsablePaiements ──────────────────────────────────────
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const ST_CLS = { en_attente:'badge-amber', approuve:'badge-green', rejete:'badge-red' }
const ST_LBL = { en_attente:'En attente', approuve:'Approuvé', rejete:'Rejeté' }

export function ResponsablePaiements() {
  const [paiements, setPaiements] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [filterSt,  setFilterSt]  = useState('en_attente')
  const [modal,     setModal]     = useState(null)
  const [selected,  setSelected]  = useState(null)
  const [processing,setProcessing]= useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/paiements'); setPaiements(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = paiements.filter(p => {
    const ok1 = !search || p.bon_commande?.reference?.toLowerCase().includes(search.toLowerCase()) || p.createur?.name?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || p.statut === filterSt
    return ok1 && ok2
  })

  const approuver = async p => {
    setProcessing(true)
    try { await api.post(`/paiements/${p.id}/approuver`); load() }
    finally { setProcessing(false) }
  }

  const rejeterPaiement = async p => {
    setProcessing(true)
    try { await api.post(`/paiements/${p.id}/rejeter`); load() }
    finally { setProcessing(false) }
  }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div><h1>Approbation des paiements</h1><p>{paiements.filter(p=>p.statut==='en_attente').length} en attente</p></div>
        <ExportImport type="paiements" label="Paiements" />
      </div>

      <div className="filter-row">
        <input className="search-inp" placeholder="Bon de commande ou demandeur..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e=>setFilterSt(e.target.value)}>
          <option value="">Tous</option>
          {Object.entries(ST_LBL).map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Bon commande</th><th>Soumis par</th><th>Montant</th><th>Type</th><th>Statut</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={7} className="empty-state">Aucun paiement</td></tr>
              : filtered.map(p => (
                <tr key={p.id}>
                  <td><code>{p.bon_commande?.reference||'—'}</code></td>
                  <td><div className="user-info"><div className="avatar sm">{p.createur?.name?.charAt(0)}</div>{p.createur?.name}</div></td>
                  <td><strong>{Number(p.montant).toLocaleString('fr-FR')} MAD</strong></td>
                  <td><span className="badge badge-gray">{p.type_paiement}</span></td>
                  <td><span className={`badge ${ST_CLS[p.statut]}`}>{ST_LBL[p.statut]}</span></td>
                  <td>{p.date_paiement||'—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" onClick={()=>{setSelected(p);setModal('view')}}>👁</button>
                      {p.statut==='en_attente' && <>
                        <button className="btn-action success sm" onClick={()=>approuver(p)} disabled={processing}>✓ Approuver</button>
                        <button className="btn-action danger sm" onClick={()=>rejeterPaiement(p)} disabled={processing}>✕</button>
                      </>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal==='view' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>Détails paiement</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="detail-list">
              {[['BC',selected.bon_commande?.reference||'—'],['Montant',Number(selected.montant).toLocaleString('fr-FR')+' MAD'],['Type',selected.type_paiement],['Référence',selected.reference_paiement||'—'],['Notes',selected.notes||'—'],['Statut',<span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>]].map(([k,v],i)=>(
                <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
              ))}
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>
              {selected.statut==='en_attente' && <>
                <button className="btn-action danger" onClick={()=>{rejeterPaiement(selected);setModal(null)}}>✕ Rejeter</button>
                <button className="btn-action success" onClick={()=>{approuver(selected);setModal(null)}}>✓ Approuver</button>
              </>}
            </div>
          </div>
        </div>
      </div>}
    </div>
  )
}

export default ResponsablePaiements