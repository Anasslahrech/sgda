import { useState, useEffect, useCallback, useRef } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'
import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

const BL_CLS = {
  bloque:   'badge-red',
  debloque: 'badge-amber',
  recu:     'badge-green',
}
const BL_LBL = {
  bloque:   'Bloqué',
  debloque: 'Débloqué',
  recu:     'Reçu',
}

export default function ChefLivraisons() {
  const [livraisons, setLivraisons] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterSt,   setFilterSt]   = useState('')  // ✅ corrigé
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [lignes,     setLignes]     = useState([])
  const [loadingBL,  setLoadingBL]  = useState(false)
  const [saving,     setSaving]     = useState(false)
  const [actMsg,     setActMsg]     = useState('')
  const [notif,      setNotif]      = useState(null)
  const echoRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/bons-livraison')
      setLivraisons(res.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  // ✅ Polling automatique toutes les 30 secondes
  useEffect(() => {
    const interval = setInterval(() => { load() }, 30000)
    return () => clearInterval(interval)
  }, [load])

  // WebSocket — écoute les livraisons en temps réel
  useEffect(() => {
    window.Pusher = Pusher
    echoRef.current = new Echo({
      broadcaster:        'reverb',
      key:                import.meta.env.VITE_REVERB_APP_KEY,
      wsHost:             import.meta.env.VITE_REVERB_HOST,
      wsPort:             import.meta.env.VITE_REVERB_PORT,
      wssPort:            import.meta.env.VITE_REVERB_PORT,
      forceTLS:           false,
      enabledTransports:  ['ws'],
    })
    return () => { echoRef.current?.disconnect() }
  }, [])

  // Abonne aux livraisons quand elles sont chargées
  useEffect(() => {
    if (!echoRef.current || livraisons.length === 0) return
    const channels = []

    livraisons
      .filter(bl => bl.statut === 'debloque')
      .forEach(bl => {
        const ch = echoRef.current.join(`livraison.${bl.id}`)
          .listen('.statut.updated', data => {
            const msgs = {
              en_route: `🚚 BL ${bl.reference} — Le livreur a démarré`,
              arrive:   `📍 BL ${bl.reference} — Le livreur est arrivé !`,
              livre:    `✅ BL ${bl.reference} — Livraison terminée !`,
            }
            // Afficher notification visuelle
            setNotif({ msg: msgs[data.statut] ?? data.statut, statut: data.statut })
            setTimeout(() => setNotif(null), 5000)
            // Recharger la liste
            load()
          })
        channels.push(ch)
      })

    return () => {
      channels.forEach(ch => ch.stopListening('.statut.updated'))
    }
  }, [livraisons, load])

  const filtered = livraisons.filter(bl => {
    const ok1 = !search ||
      bl.reference?.toLowerCase().includes(search.toLowerCase()) ||
      bl.bon_commande?.reference?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || bl.statut === filterSt
    return ok1 && ok2
  })

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 3500) }

  const openLignes = async bl => {
    setSelected(bl); setLignes([]); setModal('lignes'); setLoadingBL(true)
    try {
      const res = await api.get(`/bons-livraison/${bl.id}`)
      setLignes(res.data.lignes || [])
    } catch { setLignes([]) }
    finally { setLoadingBL(false) }
  }

  const openView = bl => { setSelected(bl); setModal('view') }

  const handleDebloquer = async bl => {
    setSaving(true)
    try {
      await api.post(`/bons-livraison/${bl.id}/debloquer`)
      flash(`🔓 BL ${bl.reference} débloqué — le magasinier peut réceptionner`)
      load()
    } catch (err) { alert(err.response?.data?.message || 'Erreur lors du déblocage') }
    finally { setSaving(false) }
  }

  const kpis = {
    bloques:   livraisons.filter(b => b.statut === 'bloque').length,
    debloques: livraisons.filter(b => b.statut === 'debloque').length,
    recus:     livraisons.filter(b => b.statut === 'recu').length,
  }

  const NOTIF_COLORS = {
    en_route: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    arrive:   { bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8' },
    livre:    { bg: '#f0fdf4', border: '#bbf7d0', color: '#15803d' },
  }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Bons de livraison</h1>
          <p>
            {livraisons.length} BL total ·{' '}
            <span style={{ color: '#b91c1c' }}>{kpis.bloques} bloqué(s)</span>
            {' · '}
            <span style={{ color: '#d97706' }}>{kpis.debloques} débloqué(s)</span>
            {' · '}
            <span style={{ color: '#15803d' }}>{kpis.recus} reçu(s)</span>
          </p>
        </div>
        <button className="btn-action ghost" onClick={load}>↻ Actualiser</button>
      </div>

      {/* Notification temps réel */}
      {notif && (
        <div style={{
          background:   NOTIF_COLORS[notif.statut]?.bg     ?? '#f0fdf4',
          border:       `1px solid ${NOTIF_COLORS[notif.statut]?.border ?? '#bbf7d0'}`,
          color:        NOTIF_COLORS[notif.statut]?.color   ?? '#15803d',
          borderRadius: 10, padding: '12px 16px', marginBottom: 10,
          display: 'flex', alignItems: 'center', gap: 10,
          fontSize: 13, fontWeight: 600,
          animation: 'fadeIn .3s ease',
        }}>
          <span style={{ fontSize: 20 }}>🔔</span>
          {notif.msg}
        </div>
      )}

      {actMsg && <div className="info-box" style={{ marginBottom: 8 }}>{actMsg}</div>}

      {kpis.bloques > 0 && (
        <div style={{
          background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 10,
          padding: '10px 16px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#92400e' }}>
              {kpis.bloques} bon(s) de livraison en attente de déblocage
            </p>
            <p style={{ fontSize: 11, color: '#b45309' }}>
              Débloquez-les pour que le magasinier puisse procéder à la réception.
            </p>
          </div>
        </div>
      )}

      <ExportImport type="bons-livraison" label="Bons de livraison" onImportDone={load} />

      {/* Onglets filtre rapide */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button
          className={`btn-action ${filterSt === '' ? '' : 'ghost'}`}
          onClick={() => setFilterSt('')}
        >
          Tous ({livraisons.length})
        </button>
        <button
          className={`btn-action ${filterSt === 'debloque' ? '' : 'ghost'}`}
          onClick={() => setFilterSt('debloque')}
          style={{ background: filterSt === 'debloque' ? '#d97706' : '', borderColor: filterSt === 'debloque' ? '#d97706' : '', color: filterSt === 'debloque' ? '#fff' : '' }}
        >
          🚚 En cours ({kpis.debloques})
        </button>
        <button
          className={`btn-action ${filterSt === 'bloque' ? '' : 'ghost'}`}
          onClick={() => setFilterSt('bloque')}
          style={{ background: filterSt === 'bloque' ? '#b91c1c' : '', borderColor: filterSt === 'bloque' ? '#b91c1c' : '', color: filterSt === 'bloque' ? '#fff' : '' }}
        >
          🔒 Bloqués ({kpis.bloques})
        </button>
        <button
          className={`btn-action ${filterSt === 'recu' ? '' : 'ghost'}`}
          onClick={() => setFilterSt('recu')}
          style={{ background: filterSt === 'recu' ? '#15803d' : '', borderColor: filterSt === 'recu' ? '#15803d' : '', color: filterSt === 'recu' ? '#fff' : '' }}
        >
          ✅ Reçus ({kpis.recus})
        </button>
      </div>

      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Référence BL ou bon de commande…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>
            ✕ Reset
          </button>
        )}
      </div>

      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence BL</th>
                <th>Bon de commande</th>
                <th>Fournisseur</th>
                <th>Date livraison</th>
                <th>Ref. BL Fournisseur</th>
                <th>Statut</th>
                <th>Bon sortie auto</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={8} className="empty-state">Aucun bon de livraison</td></tr>
                : filtered.map(bl => (
                  <tr key={bl.id}>
                    <td><code>{bl.reference}</code></td>
                    <td><code style={{ fontSize: 11 }}>{bl.bon_commande?.reference || '—'}</code></td>
                    <td>{bl.fournisseur?.nom || bl.bon_commande?.fournisseur || '—'}</td>
                    <td style={{ fontSize: 12 }}>
                      {bl.date_livraison ? new Date(bl.date_livraison).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{bl.bl_fournisseur_ref || '—'}</td>
                    <td>
                      <span className={`badge ${BL_CLS[bl.statut] || 'badge-gray'}`}>
                        {BL_LBL[bl.statut] || bl.statut}
                      </span>
                    </td>
                    <td>
                      {bl.bon_sortie ? (
                        <span className="badge badge-green">✅ Généré</span>
                      ) : bl.statut === 'recu' ? (
                        <span className="badge badge-amber">⏳ En cours</span>
                      ) : (
                        <span style={{ color: 'var(--text-4)', fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir détails" onClick={() => openView(bl)}>👁</button>
                        <button className="ic-btn blue" title="Voir lignes" onClick={() => openLignes(bl)}>📋</button>
                        {bl.statut === 'bloque' && (
                          <button
                            className="btn-action success sm"
                            onClick={() => handleDebloquer(bl)}
                            disabled={saving}
                          >
                            🔓 Débloquer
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

      {/* MODAL VIEW */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-md">
            <div className="dialog-head">
              <h3>Bon de livraison — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Référence',           selected.reference],
                  ['Bon de commande',     selected.bon_commande?.reference || '—'],
                  ['Fournisseur',         selected.fournisseur?.nom || selected.bon_commande?.fournisseur || '—'],
                  ['Type livraison',      selected.type_livraison || '—'],
                  ['Date livraison',      selected.date_livraison ? new Date(selected.date_livraison).toLocaleDateString('fr-FR') : '—'],
                  ['Ref. BL Fournisseur', selected.bl_fournisseur_ref || '—'],
                  ['Observations',        selected.observations || '—'],
                  ['Bon sortie auto',     selected.bon_sortie ? `✅ ${selected.bon_sortie.reference}` : '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${BL_CLS[selected.statut] || 'badge-gray'}`}>
                    {BL_LBL[selected.statut] || selected.statut}
                  </span>
                </div>
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                {selected.statut === 'bloque' && (
                  <button
                    className="btn-action success"
                    onClick={() => { handleDebloquer(selected); setModal(null) }}
                    disabled={saving}
                  >
                    🔓 Débloquer
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGNES */}
      {modal === 'lignes' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-lg">
            <div className="dialog-head">
              <h3>Lignes de livraison — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              {loadingBL ? (
                <div className="loading-state">Chargement des lignes…</div>
              ) : lignes.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-4)' }}>
                  Aucune ligne de livraison enregistrée
                </div>
              ) : (
                <div className="data-table" style={{ marginTop: 0 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Désignation</th>
                        <th>Unité</th>
                        <th>Qté commandée</th>
                        <th>Qté livrée</th>
                        <th>Qté restante</th>
                        <th>Prix unitaire</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lignes.map((l, i) => {
                        const restPct = l.quantite_commandee > 0
                          ? Math.round((l.quantite_restante / l.quantite_commandee) * 100)
                          : 0
                        return (
                          <tr key={l.id ?? i}>
                            <td style={{ fontWeight: 700, color: 'var(--text-3)' }}>{i + 1}</td>
                            <td style={{ fontWeight: 600 }}>{l.designation}</td>
                            <td><span className="badge badge-gray">{l.unite || '—'}</span></td>
                            <td>{l.quantite_commandee}</td>
                            <td><strong style={{ color: '#15803d' }}>{l.quantite_livree}</strong></td>
                            <td>
                              <span style={{ color: restPct > 0 ? '#d97706' : '#15803d', fontWeight: 600 }}>
                                {l.quantite_restante}
                                {restPct > 0 && <span style={{ fontSize: 10, marginLeft: 4 }}>({restPct}%)</span>}
                              </span>
                            </td>
                            <td>{l.prix_unitaire ? `${Number(l.prix_unitaire).toLocaleString('fr-FR')} MAD` : '—'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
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
