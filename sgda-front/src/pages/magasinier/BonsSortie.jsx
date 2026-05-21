// src/pages/magasinier/BonsSortie.jsx
import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'
import ExportImport from '../../components/UI/ExportImport'

export default function BonsSortie() {
  const [bons,     setBons]     = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [modal,    setModal]    = useState(null)
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/bons-sortie')
      setBons(res.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = bons.filter(bs =>
    !search ||
    bs.reference?.toLowerCase().includes(search.toLowerCase()) ||
    bs.fournisseur?.toLowerCase().includes(search.toLowerCase()) ||
    bs.chantier?.toLowerCase().includes(search.toLowerCase())
  )

  const openView = bs => { setSelected(bs); setModal('view') }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Bons de sortie</h1>
          <p>{bons.length} bon(s) de sortie généré(s)</p>
        </div>
        <button className="btn-action ghost" onClick={load}>↻ Actualiser</button>
      </div>

      {/* ✅ Export uniquement (pas d'import car auto-généré) */}
      <ExportImport
  type="bons-sortie"
  label="Bons de sortie"
  canImport={true}       // ✅ import activé
  onImportDone={load}
/>

      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Référence, fournisseur ou chantier…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && (
          <button className="btn-action ghost" onClick={() => setSearch('')}>✕ Reset</button>
        )}
      </div>

      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence BS</th>
                <th>Bon de livraison</th>
                <th>Bon de commande</th>
                <th>Fournisseur</th>
                <th>Chantier</th>
                <th>Montant TTC</th>
                <th>Date sortie</th>
                <th>Généré par</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={9} className="empty-state">Aucun bon de sortie</td></tr>
                : filtered.map(bs => (
                  <tr key={bs.id}>
                    <td><code>{bs.reference}</code></td>
                    <td><code style={{ fontSize: 11 }}>{bs.bon_livraison?.reference || '—'}</code></td>
                    <td><code style={{ fontSize: 11 }}>{bs.bon_commande?.reference  || '—'}</code></td>
                    <td>{bs.fournisseur || '—'}</td>
                    <td>{bs.chantier    || '—'}</td>
                    <td style={{ fontWeight: 600, color: '#15803d' }}>
                      {bs.montant_ttc ? `${Number(bs.montant_ttc).toLocaleString('fr-FR')} MAD` : '—'}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {bs.date_sortie ? new Date(bs.date_sortie).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td style={{ fontSize: 12 }}>{bs.genere_par?.name || '—'}</td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir détails" onClick={() => openView(bs)}>👁</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL DÉTAIL */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-lg">
            <div className="dialog-head">
              <h3>Bon de sortie — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">

              <div className="detail-list">
                {[
                  ['Référence BS',     selected.reference],
                  ['Bon de livraison', selected.bon_livraison?.reference || '—'],
                  ['Bon de commande',  selected.bon_commande?.reference  || '—'],
                  ['Fournisseur',      selected.fournisseur  || '—'],
                  ['Chantier',         selected.chantier     || '—'],
                  ['Montant TTC',      selected.montant_ttc ? `${Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD` : '—'],
                  ['Date de sortie',   selected.date_sortie ? new Date(selected.date_sortie).toLocaleDateString('fr-FR') : '—'],
                  ['Généré par',       selected.genere_par?.name || '—'],
                  ['Observations',     selected.observations || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
              </div>

              {selected.lignes?.length > 0 && (
                <>
                  <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-1)', margin: '16px 0 8px' }}>
                    Lignes livrées
                  </p>
                  <div className="data-table" style={{ marginTop: 0 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Désignation</th>
                          <th>Unité</th>
                          <th>Qté livrée</th>
                          <th>Prix unitaire</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.lignes.map((l, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 700, color: 'var(--text-3)' }}>{i + 1}</td>
                            <td style={{ fontWeight: 600 }}>{l.designation}</td>
                            <td><span className="badge badge-gray">{l.unite || '—'}</span></td>
                            <td><strong style={{ color: '#15803d' }}>{l.quantite_livree}</strong></td>
                            <td>{l.prix_unitaire ? `${Number(l.prix_unitaire).toLocaleString('fr-FR')} MAD` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}