// src/pages/chef_chantier/Validation.jsx
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const ST_CLS = {
  soumis: 'badge-blue',
  valide: 'badge-green',
  rejete: 'badge-red',
}
const ST_LBL = {
  soumis: 'Soumis',
  valide: 'Validé',
  rejete: 'Rejeté',
}

export default function ChefValidation() {
  const [demandes,   setDemandes]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [motifRejet, setMotifRejet] = useState('')
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState('')
  const [actMsg,     setActMsg]     = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/demandes-a-valider')
      setDemandes(res.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = demandes.filter(d =>
    !search ||
    d.objet?.toLowerCase().includes(search.toLowerCase()) ||
    d.reference?.toLowerCase().includes(search.toLowerCase()) ||
    d.demandeur?.name?.toLowerCase().includes(search.toLowerCase())
  )

  const flash = msg => { setActMsg(msg); setTimeout(() => setActMsg(''), 3500) }

  const handleValider = async d => {
    setSaving(true)
    try {
      await api.post(`/demandes/${d.id}/valider`)
      flash(`✅ Demande ${d.reference} validée`)
      load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const openRejet = d => { setSelected(d); setMotifRejet(''); setError(''); setModal('reject') }

  const handleRejeter = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post(`/demandes/${selected.id}/rejeter`, { motif_rejet: motifRejet })
      setModal(null)
      flash(`🚫 Demande ${selected.reference} rejetée`)
      load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Validation des demandes</h1>
          <p>{filtered.length} demande(s) en attente de validation</p>
        </div>
        <button className="btn-action ghost" onClick={load}>↻ Actualiser</button>
      </div>

      {actMsg && (
        <div className="info-box" style={{ marginBottom: 8 }}>{actMsg}</div>
      )}

      <ExportImport type="demandes" label="Demandes" onImportDone={load} />

      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Rechercher par objet, référence ou demandeur…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && <button className="btn-action ghost" onClick={() => setSearch('')}>✕ Reset</button>}
      </div>

      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence</th>
                <th>Objet</th>
                <th>Demandeur</th>
                <th>Montant estimé</th>
                <th>Soumis le</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '2rem' }}>
                      <span style={{ fontSize: 28 }}>✅</span>
                      <span>Aucune demande en attente de validation</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.map(d => (
                <tr key={d.id}>
                  <td><code>{d.reference}</code></td>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{d.objet}</div>
                    {d.description && (
                      <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
                        {d.description}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="user-info">
                      <div className="avatar sm">{d.demandeur?.name?.charAt(0)}</div>
                      <span>{d.demandeur?.name || '—'}</span>
                    </div>
                  </td>
                  <td><strong>{Number(d.montant_estime).toLocaleString('fr-FR')} MAD</strong></td>
                  <td style={{ fontSize: 12, color: 'var(--text-3)' }}>
                    {d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR') : '—'}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn-action success sm"
                        onClick={() => handleValider(d)}
                        disabled={saving}
                        title="Valider"
                      >
                        ✓ Valider
                      </button>
                      <button
                        className="btn-action danger sm"
                        onClick={() => openRejet(d)}
                        title="Rejeter"
                      >
                        ✕ Rejeter
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL REJET */}
      {modal === 'reject' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Rejeter la demande</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <form onSubmit={handleRejeter} className="dialog-body">
              <div style={{ marginBottom: 12, padding: '10px 14px', background: '#fef2f2', borderRadius: 8, border: '1px solid #fecaca' }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#b91c1c' }}>
                  {selected.reference} — {selected.objet}
                </p>
                <p style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
                  Montant : {Number(selected.montant_estime).toLocaleString('fr-FR')} MAD
                </p>
              </div>
              {error && <div className="err-box">{error}</div>}
              <div className="fg">
                <label>Motif de rejet * <span style={{ fontSize: 10, color: 'var(--text-3)' }}>(minimum 5 caractères)</span></label>
                <textarea
                  value={motifRejet}
                  onChange={e => setMotifRejet(e.target.value)}
                  rows={3}
                  placeholder="Ex : Budget insuffisant, demande incomplète…"
                  required
                  minLength={5}
                />
              </div>
              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button type="submit" className="btn-action danger" disabled={saving || motifRejet.length < 5}>
                  {saving ? 'Rejet en cours…' : 'Confirmer le rejet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}