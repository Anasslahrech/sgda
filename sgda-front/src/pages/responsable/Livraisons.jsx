// ── ResponsableLivraisons ─────────────────────────────────────
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const BL_CLS = { bloque:'badge-red', debloque:'badge-amber', recu:'badge-green' }
const BL_LBL = { bloque:'Bloqué', debloque:'Débloqué', recu:'Reçu' }

export default function ResponsableLivraisons() {
  const [bls,       setBls]       = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [filterSt,  setFilterSt]  = useState('bloque')
  const [modal,     setModal]     = useState(null)
  const [selected,  setSelected]  = useState(null)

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

  const debloquer = async b => {
    try { await api.post(`/bons-livraison/${b.id}/debloquer`); load() }
    catch (e) { alert(e.response?.data?.message || 'Erreur') }
  }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div><h1>Déblocage des livraisons</h1><p>{bls.filter(b=>b.statut==='bloque').length} bon(s) bloqué(s)</p></div>
        <ExportImport type="bons-livraison" label="Bons de livraison" />
      </div>

      <div className="filter-row">
        <input className="search-inp" placeholder="Référence BL ou BC..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e=>setFilterSt(e.target.value)}>
          <option value="">Tous</option>
          {Object.entries(BL_LBL).map(([v,l])=><option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Référence BL</th><th>Bon commande</th><th>Statut</th><th>Date livraison</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={5} className="empty-state">🎉 Aucun BL bloqué</td></tr>
              : filtered.map(b => (
                <tr key={b.id}>
                  <td><code>{b.reference}</code></td>
                  <td><code>{b.bon_commande?.reference||'—'}</code></td>
                  <td><span className={`badge ${BL_CLS[b.statut]}`}>{BL_LBL[b.statut]}</span></td>
                  <td>{b.date_livraison||'—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" onClick={()=>{setSelected(b);setModal('view')}}>👁</button>
                      {b.statut==='bloque' && <button className="btn-action amber sm" onClick={()=>debloquer(b)}>🔓 Débloquer</button>}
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
          <div className="dialog-head"><h3>{selected.reference}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="detail-list">
              <div className="detail-row"><span>Bon commande</span><code>{selected.bon_commande?.reference}</code></div>
              <div className="detail-row"><span>Statut</span><span className={`badge ${BL_CLS[selected.statut]}`}>{BL_LBL[selected.statut]}</span></div>
              <div className="detail-row"><span>Date livraison</span><strong>{selected.date_livraison||'—'}</strong></div>
              <div className="detail-row"><span>Date réception</span><strong>{selected.date_reception||'—'}</strong></div>
              {selected.observations && <div className="detail-row full"><span>Observations</span><p>{selected.observations}</p></div>}
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>
              {selected.statut==='bloque' && <button className="btn-action amber" onClick={()=>{debloquer(selected);setModal(null)}}>🔓 Débloquer</button>}
            </div>
          </div>
        </div>
      </div>}
    </div>
  )
}