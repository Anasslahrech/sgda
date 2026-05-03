import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const BL_CLS = { bloque:'badge-red', debloque:'badge-amber', recu:'badge-green' }
const BL_LBL = { bloque:'Bloqué', debloque:'Débloqué', recu:'Reçu' }

export default function MagasinierReception() {
  const [bls,       setBls]       = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [filterSt,  setFilterSt]  = useState('')
  const [modal,     setModal]     = useState(null)
  const [selected,  setSelected]  = useState(null)
  const [obs,       setObs]       = useState('')
  const [processing,setProcessing]= useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/bons-livraison'); setBls(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = bls.filter(b => {
    const ok1 = !search || b.reference?.toLowerCase().includes(search.toLowerCase()) || b.bon_commande?.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || b.statut === filterSt
    return ok1 && ok2
  })

  const receptionner = async () => {
    setProcessing(true)
    try { await api.post(`/bons-livraison/${selected.id}/receptionner`, { observations: obs }); setModal(null); setObs(''); load() }
    catch (e) { alert(e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  const stats = { bloque: bls.filter(b=>b.statut==='bloque').length, debloque: bls.filter(b=>b.statut==='debloque').length, recu: bls.filter(b=>b.statut==='recu').length }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div><h1>Réception des livraisons</h1>
          <p>
            <span className="badge badge-red mr">{stats.bloque} bloqués</span>
            <span className="badge badge-amber mr">{stats.debloque} débloqués</span>
            <span className="badge badge-green">{stats.recu} reçus</span>
          </p>
        </div>
        <ExportImport type="bons-livraison" label="BL" />
      </div>

      <div className="filter-row">
        <input className="search-inp" placeholder="Référence BL ou BC..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e=>setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(BL_LBL).map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
        {(search||filterSt) && <button className="btn-action ghost" onClick={()=>{setSearch('');setFilterSt('')}}>✕ Reset</button>}
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Référence BL</th><th>Bon commande</th><th>Statut</th><th>Date prévue</th><th>Date réception</th><th>Reçu par</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={7} className="empty-state">Aucun bon de livraison</td></tr>
              : filtered.map(b => (
                <tr key={b.id}>
                  <td><code>{b.reference}</code></td>
                  <td><code>{b.bon_commande?.reference||'—'}</code></td>
                  <td><span className={`badge ${BL_CLS[b.statut]}`}>{BL_LBL[b.statut]}</span></td>
                  <td>{b.date_livraison||'—'}</td>
                  <td>{b.date_reception ? new Date(b.date_reception).toLocaleDateString('fr-FR') : '—'}</td>
                  <td>{b.receptionnaire?.name||'—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" onClick={()=>{setSelected(b);setObs('');setModal('view')}}>👁</button>
                      {b.statut==='debloque' && <button className="btn-action success sm" onClick={()=>{setSelected(b);setObs('');setModal('reception')}}>📬 Réceptionner</button>}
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
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>{selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="detail-list">
              <div className="detail-row"><span>Bon commande</span><code>{selected.bon_commande?.reference}</code></div>
              <div className="detail-row"><span>Statut</span><span className={`badge ${BL_CLS[selected.statut]}`}>{BL_LBL[selected.statut]}</span></div>
              <div className="detail-row"><span>Date livraison</span><strong>{selected.date_livraison||'—'}</strong></div>
              <div className="detail-row"><span>Date réception</span><strong>{selected.date_reception ? new Date(selected.date_reception).toLocaleDateString('fr-FR') : '—'}</strong></div>
              <div className="detail-row"><span>Reçu par</span><strong>{selected.receptionnaire?.name||'—'}</strong></div>
              {selected.observations && <div className="detail-row full"><span>Observations</span><p>{selected.observations}</p></div>}
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>
              {selected.statut==='debloque' && <button className="btn-action success" onClick={()=>setModal('reception')}>📬 Réceptionner</button>}
            </div>
          </div>
        </div>
      </div>}

      {/* RECEPTION */}
      {modal==='reception' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>Confirmer réception — {selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="info-box">
              <strong>Bon commande :</strong> {selected.bon_commande?.reference}<br/>
              <strong>Date prévue :</strong> {selected.date_livraison||'—'}
            </div>
            <div className="fg" style={{marginTop:'1rem'}}>
              <label>Observations de réception</label>
              <textarea value={obs} onChange={e=>setObs(e.target.value)} placeholder="État, quantités reçues, remarques..." rows={4}/>
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button className="btn-action success" onClick={receptionner} disabled={processing}>{processing?'Enregistrement...':'✓ Confirmer la réception'}</button>
            </div>
          </div>
        </div>
      </div>}
    </div>
  )
}