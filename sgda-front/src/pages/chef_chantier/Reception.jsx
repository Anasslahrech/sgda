// src/pages/magasinier/Reception.jsx
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const BL_CLS = {
  bloque:   'badge-red',
  debloque: 'badge-amber',
  recu:     'badge-green',
}
const BL_LBL = {
  bloque:   'Bloqué',
  debloque: 'Débloqué — à réceptionner',
  recu:     'Reçu',
}

export default function MagasinierReception() {
  const [livraisons,  setLivraisons]  = useState([])
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState('')
  const [filterSt,    setFilterSt]    = useState('debloque')  // par défaut : débloqués
  const [modal,       setModal]       = useState(null)        // 'view'|'receptionner'
  const [selected,    setSelected]    = useState(null)
  const [lignes,      setLignes]      = useState([])
  const [loadingBL,   setLoadingBL]   = useState(false)
  const [editLignes,  setEditLignes]  = useState([])          // lignes éditables pour réception
  const [saving,      setSaving]      = useState(false)
  const [error,       setError]       = useState('')
  const [actMsg,      setActMsg]      = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/bons-livraison')
      setLivraisons(res.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = livraisons.filter(bl => {
    const ok1 = !search ||
      bl.reference?.toLowerCase().includes(search.toLowerCase()) ||
      bl.bon_commande?.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || bl.statut === filterSt
    return ok1 && ok2
  })

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 4000) }

  // Ouvrir le BL pour réception avec les lignes éditables
  const openReceptionner = async bl => {
    setSelected(bl); setError(''); setModal('receptionner'); setLoadingBL(true)
    try {
      const res = await api.get(`/bons-livraison/${bl.id}`)
      const ls = res.data.lignes_livraison || []
      setLignes(ls)
      setEditLignes(ls.map(l => ({
        ...l,
        quantite_livree_input: l.quantite_restante, // pré-rempli avec le restant
      })))
    } catch { setLignes([]); setEditLignes([]) }
    finally { setLoadingBL(false) }
  }

  const openView = async bl => {
    setSelected(bl); setModal('view'); setLoadingBL(true)
    try {
      const res = await api.get(`/bons-livraison/${bl.id}`)
      setLignes(res.data.lignes_livraison || [])
    } catch { setLignes([]) }
    finally { setLoadingBL(false) }
  }

  const updateLigne = (idx, val) => {
    setEditLignes(prev => prev.map((l, i) => i === idx
      ? { ...l, quantite_livree_input: val }
      : l
    ))
  }

  const handleReceptionner = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      // Envoyer les quantités reçues pour chaque ligne
      await api.post(`/bons-livraison/${selected.id}/receptionner`, {
        lignes: editLignes.map(l => ({
          id:              l.id,
          quantite_livree: parseFloat(l.quantite_livree_input) || 0,
        })),
      })
      setModal(null)
      flash(`✅ BL ${selected.reference} réceptionné — Bon de sortie généré automatiquement`)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la réception')
    } finally { setSaving(false) }
  }

  const kpis = {
    aRecevoir: livraisons.filter(b => b.statut === 'debloque').length,
    recus:     livraisons.filter(b => b.statut === 'recu').length,
    bloques:   livraisons.filter(b => b.statut === 'bloque').length,
  }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Réception des livraisons</h1>
          <p>
            <span style={{ color: '#d97706', fontWeight: 600 }}>{kpis.aRecevoir} à réceptionner</span>
            {' · '}{kpis.recus} reçu(s)
            {' · '}{kpis.bloques} bloqué(s) (en attente chef chantier)
          </p>
        </div>
        <button className="btn-action ghost" onClick={load}>↻ Actualiser</button>
      </div>

      {actMsg && (
        <div className="info-box" style={{ marginBottom: 8, background: '#f0fdf4', borderColor: '#86efac', color: '#166534' }}>
          {actMsg}
        </div>
      )}

      {kpis.aRecevoir > 0 && (
        <div style={{
          background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 10,
          padding: '10px 16px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: 20 }}>📦</span>
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#78350f' }}>
              {kpis.aRecevoir} livraison(s) débloquée(s) prête(s) à réceptionner
            </p>
            <p style={{ fontSize: 11, color: '#92400e' }}>
              Un bon de sortie sera généré automatiquement après réception.
            </p>
          </div>
        </div>
      )}

      <ExportImport type="bons-livraison" label="Livraisons" onImportDone={load} />

      <div className="filter-row">
        <input className="search-inp" placeholder="Référence BL ou bon de commande…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="debloque">Débloqué (à réceptionner)</option>
          <option value="bloque">Bloqué</option>
          <option value="recu">Reçu</option>
        </select>
        {(search || filterSt !== 'debloque') && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('debloque') }}>↺ Défaut</button>
        )}
      </div>

      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence BL</th>
                <th>Bon commande</th>
                <th>Date livraison</th>
                <th>Ref. Fournisseur</th>
                <th>Statut</th>
                <th>Bon sortie</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7} className="empty-state">Aucune livraison dans cette catégorie</td></tr>
                : filtered.map(bl => (
                  <tr key={bl.id}>
                    <td><code>{bl.reference}</code></td>
                    <td><code style={{ fontSize: 11 }}>{bl.bon_commande?.reference || '—'}</code></td>
                    <td style={{ fontSize: 12 }}>
                      {bl.date_livraison ? new Date(bl.date_livraison).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{bl.bl_fournisseur_ref || '—'}</td>
                    <td>
                      <span className={`badge ${BL_CLS[bl.statut] || 'badge-gray'}`}>
                        {bl.statut === 'debloque' ? 'Débloqué' : BL_LBL[bl.statut] || bl.statut}
                      </span>
                    </td>
                    <td>
                      {bl.bon_sortie ? (
                        <div>
                          <span className="badge badge-green">✅ Auto</span>
                          <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>{bl.bon_sortie.reference}</div>
                        </div>
                      ) : <span style={{ color: 'var(--text-4)', fontSize: 12 }}>—</span>}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir lignes" onClick={() => openView(bl)}>👁</button>
                        {bl.statut === 'debloque' && (
                          <button className="btn-action success sm" onClick={() => openReceptionner(bl)} title="Réceptionner">
                            ✓ Réceptionner
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL VIEW lignes */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-lg">
            <div className="dialog-head">
              <h3>Lignes — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              {loadingBL ? <div className="loading-state">Chargement…</div> : (
                lignes.length === 0
                  ? <div className="empty-state" style={{ padding: '2rem', textAlign: 'center' }}>Aucune ligne</div>
                  : (
                    <div className="data-table" style={{ marginTop: 0 }}>
                      <table>
                        <thead>
                          <tr><th>#</th><th>Désignation</th><th>Unité</th><th>Commandée</th><th>Livrée</th><th>Restante</th></tr>
                        </thead>
                        <tbody>
                          {lignes.map((l, i) => (
                            <tr key={l.id}>
                              <td style={{ fontWeight: 700, color: 'var(--text-3)' }}>{i + 1}</td>
                              <td style={{ fontWeight: 600 }}>{l.designation}</td>
                              <td><span className="badge badge-gray">{l.unite || '—'}</span></td>
                              <td>{l.quantite_commandee}</td>
                              <td><strong style={{ color: '#15803d' }}>{l.quantite_livree}</strong></td>
                              <td>
                                <span style={{ color: l.quantite_restante > 0 ? '#d97706' : '#15803d', fontWeight: 600 }}>
                                  {l.quantite_restante}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
              )}
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RECEPTIONNER */}
      {modal === 'receptionner' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-lg">
            <div className="dialog-head">
              <h3>Réceptionner — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <form onSubmit={handleReceptionner} className="dialog-body">
              <div style={{
                background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8,
                padding: '10px 14px', marginBottom: 12,
              }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: '#166534' }}>
                  📋 Vérifiez et saisissez les quantités effectivement reçues.
                </p>
                <p style={{ fontSize: 11, color: '#15803d', marginTop: 4 }}>
                  Un <strong>bon de sortie sera généré automatiquement</strong> après confirmation.
                </p>
              </div>

              {error && <div className="err-box">{error}</div>}

              {loadingBL ? <div className="loading-state">Chargement des lignes…</div> : (
                editLignes.length === 0
                  ? <div className="empty-state" style={{ padding: '1rem', textAlign: 'center' }}>Aucune ligne à réceptionner</div>
                  : (
                    <div className="data-table" style={{ marginTop: 0, marginBottom: 12 }}>
                      <table>
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Désignation</th>
                            <th>Unité</th>
                            <th>Commandée</th>
                            <th>Déjà livrée</th>
                            <th>Restante</th>
                            <th>Quantité reçue *</th>
                          </tr>
                        </thead>
                        <tbody>
                          {editLignes.map((l, i) => (
                            <tr key={l.id}>
                              <td style={{ fontWeight: 700, color: 'var(--text-3)' }}>{i + 1}</td>
                              <td style={{ fontWeight: 600 }}>{l.designation}</td>
                              <td><span className="badge badge-gray">{l.unite || '—'}</span></td>
                              <td>{l.quantite_commandee}</td>
                              <td style={{ color: '#15803d', fontWeight: 600 }}>{l.quantite_livree}</td>
                              <td style={{ color: '#d97706', fontWeight: 600 }}>{l.quantite_restante}</td>
                              <td>
                                <input
                                  type="number"
                                  value={l.quantite_livree_input}
                                  onChange={e => updateLigne(i, e.target.value)}
                                  min="0"
                                  max={l.quantite_restante}
                                  step="0.01"
                                  style={{
                                    width: 90, padding: '4px 8px', borderRadius: 6,
                                    border: '1px solid #d1d5db', fontSize: 13, textAlign: 'center',
                                  }}
                                  required
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
              )}

              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button type="submit" className="btn-action success" disabled={saving || loadingBL}>
                  {saving ? 'Réception en cours…' : '✓ Confirmer la réception'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}