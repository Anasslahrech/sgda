import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import { imprimerBonLivraison } from '../../components/BonLivraisonPDF'   // ← votre PDF BL
import api from '../../api/axios'

const BL_CLS = { bloque:'badge-red', debloque:'badge-amber', recu:'badge-green' }
const BL_LBL = { bloque:'Bloqué', debloque:'Débloqué', recu:'Reçu' }

export default function MagasinierReception() {
  const [bls,        setBls]        = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterSt,   setFilterSt]   = useState('')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [obs,        setObs]        = useState('')
  const [processing, setProcessing] = useState(false)
  const [actMsg,     setActMsg]     = useState('')           // ← message flash

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/bons-livraison'); setBls(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  // Polling automatique toutes les 30 secondes
useEffect(() => {
  const interval = setInterval(() => {
    load()
  }, 30000)
  return () => clearInterval(interval)
}, [load])

  const filtered = bls.filter(b => {
    const ok1 = !search ||
      b.reference?.toLowerCase().includes(search.toLowerCase()) ||
      b.bon_commande?.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || b.statut === filterSt
    return ok1 && ok2
  })

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 4000) }

  const receptionner = async () => {
    setProcessing(true)
    try {
      await api.post(`/bons-livraison/${selected.id}/receptionner`, { observations: obs })
      flash(`✅ BL ${selected.reference} réceptionné avec succès.`)
      setModal(null); setObs(''); load()
    } catch (e) {
      console.log('ERREUR RECEPTION:', JSON.stringify(e.response?.data ?? e.message))
      alert(e.response?.data?.message || 'Erreur lors de la réception')
    }
    finally { setProcessing(false) }
  }

  const stats = {
    bloque:   bls.filter(b => b.statut === 'bloque').length,
    debloque: bls.filter(b => b.statut === 'debloque').length,
    recu:     bls.filter(b => b.statut === 'recu').length,
  }

  return (
    <div className="crud-page">

      {/* En-tête */}
      <div className="crud-header">
        <div>
          <h1>Réception des livraisons</h1>
          <p>
            <span className="badge badge-red"    style={{marginRight:6}}>{stats.bloque} bloqués</span>
            <span className="badge badge-amber"  style={{marginRight:6}}>{stats.debloque} débloqués</span>
            <span className="badge badge-green">{stats.recu} reçus</span>
          </p>
        </div>
        <button className="btn-action ghost" onClick={load}>↻ Actualiser</button>
      </div>

      {/* Message flash */}
      {actMsg && (
        <div style={{
          background:'#f0fdf4', border:'1px solid #86efac', borderRadius:8,
          padding:'10px 14px', marginBottom:8, fontSize:12, color:'#166534',
        }}>
          {actMsg}
        </div>
      )}

      {/* Info flux */}
      <div style={{background:'#fffbeb',border:'1px solid #fde68a',borderRadius:8,padding:'10px 14px',marginBottom:8,fontSize:11,color:'#92400e'}}>
        🔄 <strong>Votre rôle :</strong> Réceptionner les bons de livraison débloqués par le comptable.
        Vous pouvez aussi <strong>🖨️ imprimer</strong> le BL au format officiel.
      </div>

      {/* Export / Import — identique à BonsCommande */}
      <ExportImport type="bons-livraison" label="Bons de livraison" onImportDone={load} />

      {/* Filtres */}
      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Référence BL ou BC..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(BL_LBL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
      </div>

      {/* Tableau */}
      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence BL</th>
                <th>Bon commande</th>
                <th>Statut</th>
                <th>Date prévue</th>
                <th>Date réception</th>
                <th>Reçu par</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7} className="empty-state">Aucun bon de livraison</td></tr>
                : filtered.map(b => (
                  <tr key={b.id}>
                    <td><code>{b.reference}</code></td>
                    <td><code>{b.bon_commande?.reference || '—'}</code></td>
                    <td><span className={`badge ${BL_CLS[b.statut]}`}>{BL_LBL[b.statut]}</span></td>
                    <td>{b.date_livraison || '—'}</td>
                    <td>{b.date_reception ? new Date(b.date_reception).toLocaleDateString('fr-FR') : '—'}</td>
                    <td>{b.receptionnaire?.name || '—'}</td>
                    <td>
                      <div className="row-actions">
                        {/* Voir détail */}
                        <button className="ic-btn" title="Voir" onClick={() => { setSelected(b); setObs(''); setModal('view') }}>👁</button>

                        {/* Imprimer BL */}
                        <button
                          className="ic-btn"
                          title="Imprimer BL"
                          onClick={() => imprimerBonLivraison(b)}
                          style={{fontSize:14}}
                        >🖨️</button>

                        {/* Preuves */}
                        {b.photo_livraison && <span title="Photo disponible" style={{fontSize:14}}>📷</span>}
                        {b.signature_responsable && <span title="Signé" style={{fontSize:14}}>✍️</span>}

                        {/* Réceptionner */}
                        {b.statut === 'debloque' && (
                          <button
                            className="btn-action success sm"
                            onClick={() => { setSelected(b); setObs(''); setModal('reception') }}
                          >📬 Réceptionner</button>
                        )}

                        {b.statut === 'recu' && (
                          <span style={{fontSize:10,color:'#15803d',fontWeight:600}}>✅ Réceptionné</span>
                        )}
                        {b.statut === 'bloque' && (
                          <span style={{fontSize:10,color:'#b91c1c',fontWeight:600}}>🔒 Bloqué</span>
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

      {/* MODAL VIEW */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog" style={{maxWidth:560}}>
            <div className="dialog-head">
              <h3>BL — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Référence BL',   selected.reference],
                  ['Bon commande',   selected.bon_commande?.reference || '—'],
                  ['Date prévue',    selected.date_livraison || '—'],
                  ['Date réception', selected.date_reception ? new Date(selected.date_reception).toLocaleDateString('fr-FR') : '—'],
                  ['Reçu par',       selected.receptionnaire?.name || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${BL_CLS[selected.statut]}`}>{BL_LBL[selected.statut]}</span>
                </div>
                {selected.observations && (
                  <div className="detail-row full"><span>Observations</span><p>{selected.observations}</p></div>
                )}
              </div>

              {selected.photo_livraison && (
                <div style={{marginTop:16}}>
                  <p style={{fontSize:12,fontWeight:700,color:"#374151",marginBottom:8}}>Photo de livraison</p>
                  <img src={selected.photo_livraison} alt="Photo livraison"
                    style={{width:"100%",maxHeight:280,objectFit:"cover",borderRadius:8,border:"1px solid #e5e7eb"}} />
                </div>
              )}
              {selected.signature_responsable && (
                <div style={{marginTop:16}}>
                  <p style={{fontSize:12,fontWeight:700,color:"#374151",marginBottom:8}}>Signature du responsable</p>
                  <img src={selected.signature_responsable} alt="Signature"
                    style={{width:"100%",maxHeight:120,objectFit:"contain",borderRadius:8,border:"1px solid #e5e7eb",backgroundColor:"#f9fafb"}} />
                </div>
              )}
              <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
                <span style={{fontSize:11,fontWeight:700,padding:"4px 10px",borderRadius:20,backgroundColor:selected.photo_livraison?"#f0fdf4":"#f3f4f6",color:selected.photo_livraison?"#15803d":"#9ca3af"}}>
                  {selected.photo_livraison ? "Photo jointe" : "Pas de photo"}
                </span>
                <span style={{fontSize:11,fontWeight:700,padding:"4px 10px",borderRadius:20,backgroundColor:selected.signature_responsable?"#f0fdf4":"#f3f4f6",color:selected.signature_responsable?"#15803d":"#9ca3af"}}>
                  {selected.signature_responsable ? "Signe" : "Non signe"}
                </span>
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action ghost" onClick={() => imprimerBonLivraison(selected)}>🖨️ Imprimer BL</button>
                {selected.statut === 'debloque' && (
                  <button className="btn-action success" onClick={() => setModal('reception')}>📬 Réceptionner</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RÉCEPTION */}
      {modal === 'reception' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Confirmer réception — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div style={{
                background:'#f0fdf4', border:'1px solid #86efac',
                borderRadius:8, padding:'10px 12px', marginBottom:10, fontSize:11,
              }}>
                <strong>Bon commande :</strong> {selected.bon_commande?.reference}<br/>
                <strong>Date prévue :</strong> {selected.date_livraison || '—'}
              </div>
              <div className="fg">
                <label>Observations de réception</label>
                <textarea
                  value={obs}
                  onChange={e => setObs(e.target.value)}
                  placeholder="État, quantités reçues, remarques..."
                  rows={4}
                />
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button
                  className="btn-action success"
                  onClick={receptionner}
                  disabled={processing}
                >
                  {processing ? 'Enregistrement…' : '✓ Confirmer la réception'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

