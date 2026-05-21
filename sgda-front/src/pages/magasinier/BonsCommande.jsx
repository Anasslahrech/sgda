// src/pages/magasinier/BonsCommande.jsx
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import { imprimerBonCommande } from '../../components/BonCommandePDF'
import api from '../../api/axios'

const ST_CLS = {
  en_attente: 'badge-amber',
  valide:     'badge-green',
  rejete:     'badge-red',
  en_cours:   'badge-blue',
  livre:      'badge-green',
  annule:     'badge-gray',
}
const ST_LBL = {
  en_attente: 'En attente',
  valide:     'Validé',
  rejete:     'Rejeté',
  en_cours:   'En cours',
  livre:      'Livré',
  annule:     'Annulé',
}

export default function MagasinierBonsCommande() {
  const [bons,       setBons]       = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterSt,   setFilterSt]   = useState('en_attente')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [motif,      setMotif]      = useState('')
  const [processing, setProcessing] = useState(false)
  const [actMsg,     setActMsg]     = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/bons-commande'); setBons(r.data.data || []) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = bons.filter(b => {
    const ok1 = !search ||
      b.reference?.toLowerCase().includes(search.toLowerCase()) ||
      b.fournisseur?.toLowerCase().includes(search.toLowerCase()) ||
      b.demande?.objet?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || b.statut === filterSt
    return ok1 && ok2
  })

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 4000) }

  const valider = async b => {
    setProcessing(true)
    try {
      await api.post(`/bons-commande/${b.id}/valider`)
      flash(`✅ BC ${b.reference} validé ! Le comptable peut maintenant émettre un chèque.`)
      load()
      setModal(null)
    } catch (e) { alert(e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  const rejeter = async () => {
    if (!motif.trim()) return
    setProcessing(true)
    try {
      await api.post(`/bons-commande/${selected.id}/rejeter`, { motif })
      setModal(null); setMotif(''); load()
      flash(`❌ BC ${selected.reference} rejeté.`)
    } catch (e) { alert(e.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  const stats = {
    en_attente: bons.filter(b => b.statut === 'en_attente').length,
    valide:     bons.filter(b => b.statut === 'valide').length,
    rejete:     bons.filter(b => b.statut === 'rejete').length,
  }

  return (
    <div className="crud-page">
      {/* En-tête */}
      <div className="crud-header">
        <div>
          <h1>Bons de commande</h1>
          <p>
            <span className="badge badge-amber" style={{marginRight:6}}>{stats.en_attente} en attente</span>
            <span className="badge badge-green" style={{marginRight:6}}>{stats.valide} validés</span>
            <span className="badge badge-red">{stats.rejete} rejetés</span>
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
        🔄 <strong>Votre rôle :</strong> Examiner les BC créés automatiquement par les chefs de chantier.
        <strong> Valider ✅</strong> pour envoyer au comptable, ou <strong>Rejeter ❌</strong> pour renvoyer au chef.
        Vous pouvez aussi <strong>🖨️ imprimer</strong> le BC au format officiel FTPR.
      </div>

      {/* Export / Import */}
      <ExportImport type="bons-commande" label="Bons de commande" onImportDone={load} />

      {/* Filtres */}
      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Référence, fournisseur, objet demande..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous</option>
          {Object.entries(ST_LBL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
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
                <th>Référence</th>
                <th>Demande / Objet</th>
                <th>Chef Chantier</th>
                <th>Fournisseur</th>
                <th>Montant TTC</th>
                <th>Livraison prévue</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    {filterSt === 'en_attente'
                      ? '🎉 Aucun bon en attente de validation'
                      : 'Aucun bon de commande'}
                  </td>
                </tr>
              ) : filtered.map(b => (
                <tr key={b.id}>
                  <td><code>{b.reference}</code></td>
                  <td>
                    <div style={{fontSize:12,fontWeight:600,color:'var(--text-1)'}}>{b.demande?.objet || '—'}</div>
                    <div style={{fontSize:10,color:'var(--text-3)'}}>{b.demande?.reference}</div>
                  </td>
                  <td>
                    <div className="user-info">
                      <div className="avatar sm">{b.acheteur?.name?.charAt(0) || b.chef_chantier?.name?.charAt(0)}</div>
                      <span style={{fontSize:12}}>{b.acheteur?.name || b.chef_chantier?.name || '—'}</span>
                    </div>
                  </td>
                  <td><strong style={{fontSize:12}}>{b.fournisseur}</strong></td>
                  <td><strong style={{fontSize:12}}>{Number(b.montant_ttc).toLocaleString('fr-FR')} MAD</strong></td>
                  <td style={{fontSize:12,color:'var(--text-3)'}}>
                    {b.date_livraison_prevue
                      ? new Date(b.date_livraison_prevue).toLocaleDateString('fr-FR')
                      : '—'}
                  </td>
                  <td>
                    <span className={`badge ${ST_CLS[b.statut] || 'badge-gray'}`}>
                      {ST_LBL[b.statut] || b.statut}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {/* Voir détail */}
                      <button className="ic-btn" title="Voir" onClick={() => { setSelected(b); setModal('view') }}>👁</button>

                      {/* Imprimer BC */}
                      <button
                        className="ic-btn"
                        title="Imprimer BC"
                        onClick={() => imprimerBonCommande(b)}
                        style={{fontSize:14}}
                      >🖨️</button>

                      {/* Valider */}
                      {b.statut === 'en_attente' && (
                        <>
                          <button
                            className="btn-action success sm"
                            onClick={() => valider(b)}
                            disabled={processing}
                          >✓ Valider</button>
                          <button
                            className="btn-action danger sm"
                            onClick={() => { setSelected(b); setMotif(''); setModal('rejeter') }}
                            disabled={processing}
                          >✕ Rejeter</button>
                        </>
                      )}

                      {b.statut === 'valide' && (
                        <span style={{fontSize:10,color:'#15803d',fontWeight:600}}>✅ Envoyé au comptable</span>
                      )}
                      {b.statut === 'rejete' && (
                        <span style={{fontSize:10,color:'#b91c1c'}} title={b.notes}>❌ {b.notes?.substring(0, 20)}…</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL VIEW */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog" style={{maxWidth:600}}>
            <div className="dialog-head">
              <h3>BC — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Référence',        selected.reference],
                  ['Fournisseur',      selected.fournisseur],
                  ['Montant HT',       `${Number(selected.montant_ht).toLocaleString('fr-FR')} MAD`],
                  ['TVA',              `${selected.tva}%`],
                  ['Montant TTC',      `${Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD`],
                  ['Livraison prévue', selected.date_livraison_prevue ? new Date(selected.date_livraison_prevue).toLocaleDateString('fr-FR') : '—'],
                  ['Chantier',         selected.chantier || '—'],
                  ['Chef Chantier',    selected.acheteur?.name || selected.chef_chantier?.name || '—'],
                  ['Demande',          selected.demande?.objet || '—'],
                  ['Notes',            selected.notes || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>
                </div>
              </div>

              {/* Lignes de commande */}
              {selected.lignes && selected.lignes.length > 0 && (
                <div style={{marginTop:12}}>
                  <p style={{fontSize:11,fontWeight:700,color:'var(--text-2)',marginBottom:8,textTransform:'uppercase',letterSpacing:'.05em'}}>
                    Lignes de commande
                  </p>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:11}}>
                    <thead>
                      <tr style={{background:'var(--green-pale)'}}>
                        <th style={{padding:'5px 8px',border:'1px solid var(--border-mid)',textAlign:'left'}}>Désignation</th>
                        <th style={{padding:'5px 8px',border:'1px solid var(--border-mid)',textAlign:'center'}}>Unité</th>
                        <th style={{padding:'5px 8px',border:'1px solid var(--border-mid)',textAlign:'center'}}>Qté</th>
                        <th style={{padding:'5px 8px',border:'1px solid var(--border-mid)',textAlign:'right'}}>P.U</th>
                        <th style={{padding:'5px 8px',border:'1px solid var(--border-mid)',textAlign:'right'}}>TTC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.lignes.map((l, i) => {
                        const pu  = parseFloat(l.prix_unitaire) || 0
                        const qte = parseFloat(l.quantite) || 0
                        const tva = parseFloat(selected.tva) || 20
                        const ttc = l.montant_ttc || (pu * qte * (1 + tva / 100))
                        return (
                          <tr key={i}>
                            <td style={{padding:'5px 8px',border:'1px solid #e2e8f0'}}>{l.designation}</td>
                            <td style={{padding:'5px 8px',border:'1px solid #e2e8f0',textAlign:'center'}}>{l.unite || 'U'}</td>
                            <td style={{padding:'5px 8px',border:'1px solid #e2e8f0',textAlign:'center'}}>{qte}</td>
                            <td style={{padding:'5px 8px',border:'1px solid #e2e8f0',textAlign:'right'}}>{pu.toLocaleString('fr-FR',{minimumFractionDigits:2})}</td>
                            <td style={{padding:'5px 8px',border:'1px solid #e2e8f0',textAlign:'right',fontWeight:600}}>{ttc.toLocaleString('fr-FR',{minimumFractionDigits:2})}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action ghost" onClick={() => imprimerBonCommande(selected)}>🖨️ Imprimer BC</button>
                {selected.statut === 'en_attente' && (
                  <>
                    <button className="btn-action danger"  onClick={() => setModal('rejeter')} disabled={processing}>✕ Rejeter</button>
                    <button className="btn-action success" onClick={() => valider(selected)} disabled={processing}>✓ Valider</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL REJETER */}
      {modal === 'rejeter' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Rejeter — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div style={{
                background:'#fef2f2', border:'1px solid #fecaca',
                borderRadius:8, padding:'10px 12px', marginBottom:10, fontSize:11,
              }}>
                <strong>{selected.fournisseur}</strong> · {Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD
              </div>
              <div className="fg">
                <label>Motif du rejet *</label>
                <textarea
                  value={motif}
                  onChange={e => setMotif(e.target.value)}
                  placeholder="Expliquez la raison du rejet (quantité incorrecte, mauvais fournisseur…)"
                  rows={4}
                />
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button
                  className="btn-action danger"
                  onClick={rejeter}
                  disabled={!motif.trim() || processing}
                >
                  {processing ? 'Rejet…' : '✕ Confirmer le rejet'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}