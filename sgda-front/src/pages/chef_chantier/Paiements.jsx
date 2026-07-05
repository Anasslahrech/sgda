// src/pages/chef_chantier/Paiements.jsx
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

const ST_CLS = { en_attente: 'badge-amber', approuve: 'badge-green', rejete: 'badge-red' }
const ST_LBL = { en_attente: 'En attente', approuve: 'Approuvé', rejete: 'Rejeté' }

const EMPTY_FORM = {
  bon_commande_id: '', montant: '', type_paiement: 'virement',
  reference_paiement: '', date_paiement: '', notes: '',
  numero_cheque: '', banque: '', beneficiaire: '', date_emission: '',
}

export default function ChefChantierPaiements() {
  const [paiements,  setPaiements]  = useState([])
  const [bons,       setBons]       = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterSt,   setFilterSt]   = useState('')
  const [onglet,     setOnglet]     = useState('mes')   // 'mes' | 'approuver'
  const [modal,      setModal]      = useState(null)    // 'create'|'view'|'delete'
  const [selected,   setSelected]   = useState(null)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [saving,     setSaving]     = useState(false)
  const [processing, setProcessing] = useState(false)
  const [error,      setError]      = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, b] = await Promise.all([
        api.get('/paiements'),
        api.get('/bons-commande'),
      ])
      setPaiements(p.data.data || [])
      setBons(b.data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = paiements.filter(p => {
    const ok1 = !search ||
      p.bon_commande?.reference?.toLowerCase().includes(search.toLowerCase()) ||
      p.createur?.name?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || p.statut === filterSt
    return ok1 && ok2
  })

  const pending    = paiements.filter(p => p.statut === 'en_attente').length
  const totalApprv = filtered
    .filter(p => p.statut === 'approuve')
    .reduce((s, p) => s + Number(p.montant || 0), 0)

  const f = k => e => setForm(prev => ({ ...prev, [k]: e.target.value }))

  const openCreate = () => { setForm(EMPTY_FORM); setError(''); setModal('create') }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/paiements', form)
      setModal(null); load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur lors de la soumission') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true); setError('')
    try {
      await api.delete(`/paiements/${selected.id}`)
      setModal(null); load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const approuver = async p => {
    setProcessing(true)
    try { await api.post(`/paiements/${p.id}/approuver`); load() }
    catch (err) { toastError('Erreur', err.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  const rejeterPaiement = async p => {
    setProcessing(true)
    try { await api.post(`/paiements/${p.id}/rejeter`); load() }
    catch (err) { toastError('Erreur', err.response?.data?.message || 'Erreur') }
    finally { setProcessing(false) }
  }

  return (
    <div className="crud-page">
      {/* En-tête */}
      <div className="crud-header">
        <div>
          <h1>Paiements</h1>
          <p>
            {filtered.length} paiement(s) · {pending} en attente d'approbation
            {' · '}Approuvés : {totalApprv.toLocaleString('fr-FR')} MAD
          </p>
        </div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouveau paiement</button>
      </div>

      <ExportImport type="paiements" label="Paiements" onImportDone={load} />

      {/* Onglets */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        {[
          ['mes',      'Mes paiements'],
          ['approuver', `À approuver (${pending})`],
        ].map(([key, label]) => (
          <button
            key={key}
            className={onglet === key ? 'btn-action primary sm' : 'btn-action ghost sm'}
            onClick={() => setOnglet(key)}
          >{label}</button>
        ))}
      </div>

      {/* Filtres */}
      <div className="filter-row">
        <input
          className="search-inp"
          placeholder="Bon de commande ou demandeur…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(ST_LBL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
      </div>

      {/* Table */}
      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Bon commande</th>
                {onglet === 'approuver' && <th>Soumis par</th>}
                <th>Montant</th>
                <th>Type</th>
                <th>Statut</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={onglet === 'approuver' ? 7 : 6} className="empty-state">Aucun paiement</td></tr>
              ) : filtered.map(p => (
                <tr key={p.id}>
                  <td><code>{p.bon_commande?.reference || '—'}</code></td>
                  {onglet === 'approuver' && (
                    <td>
                      <div className="user-info">
                        <div className="avatar sm">{p.createur?.name?.charAt(0)}</div>
                        {p.createur?.name || '—'}
                      </div>
                    </td>
                  )}
                  <td><strong>{Number(p.montant).toLocaleString('fr-FR')} MAD</strong></td>
                  <td><span className="badge badge-gray">{p.type_paiement}</span></td>
                  <td><span className={`badge ${ST_CLS[p.statut]}`}>{ST_LBL[p.statut]}</span></td>
                  <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{p.date_paiement || '—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" title="Voir" onClick={() => { setSelected(p); setModal('view') }}>👁</button>
                      {/* Mes paiements : annuler si en_attente */}
                      {onglet === 'mes' && p.statut === 'en_attente' && (
                        <button className="ic-btn red" title="Annuler" onClick={() => { setSelected(p); setError(''); setModal('delete') }}>🗑</button>
                      )}
                      {/* Approbation */}
                      {onglet === 'approuver' && p.statut === 'en_attente' && (
                        <>
                          <button className="btn-action success sm" onClick={() => approuver(p)} disabled={processing}>✓</button>
                          <button className="btn-action danger sm"  onClick={() => rejeterPaiement(p)} disabled={processing}>✕</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL CREATE */}
      {modal === 'create' && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-lg">
            <div className="dialog-head">
              <h3>Nouveau paiement</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <form onSubmit={handleCreate} className="dialog-body">
              {error && <div className="err-box">{error}</div>}
              <div className="form-2col">
                <div className="fg">
                  <label>Bon de commande *</label>
                  <select value={form.bon_commande_id} onChange={f('bon_commande_id')} required>
                    <option value="">Sélectionner un bon</option>
                    {bons.map(b => (
                      <option key={b.id} value={b.id}>{b.reference} — {b.fournisseur}</option>
                    ))}
                  </select>
                </div>
                <div className="fg">
                  <label>Montant (MAD) *</label>
                  <input type="number" value={form.montant} onChange={f('montant')} placeholder="0.00" required min="0.01" step="0.01" />
                </div>
                <div className="fg">
                  <label>Type de paiement *</label>
                  <select value={form.type_paiement} onChange={f('type_paiement')}>
                    <option value="virement">Virement</option>
                    <option value="cheque">Chèque</option>
                    <option value="espece">Espèces</option>
                  </select>
                </div>
                <div className="fg">
                  <label>Date de paiement</label>
                  <input type="date" value={form.date_paiement} onChange={f('date_paiement')} />
                </div>
              </div>

              {/* Champs chèque */}
              {form.type_paiement === 'cheque' && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 14px', marginBottom: 8 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-2)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                    📑 Informations du chèque
                  </p>
                  <div className="form-2col">
                    <div className="fg"><label>N° Chèque *</label><input value={form.numero_cheque} onChange={f('numero_cheque')} required /></div>
                    <div className="fg"><label>Banque *</label><input value={form.banque} onChange={f('banque')} placeholder="BMCE, CIH, Attijari…" required /></div>
                    <div className="fg"><label>Bénéficiaire *</label><input value={form.beneficiaire} onChange={f('beneficiaire')} required /></div>
                    <div className="fg"><label>Date émission *</label><input type="date" value={form.date_emission} onChange={f('date_emission')} required /></div>
                  </div>
                </div>
              )}

              <div className="fg">
                <label>Référence</label>
                <input value={form.reference_paiement} onChange={f('reference_paiement')} placeholder="REF-2025-…" />
              </div>
              <div className="fg">
                <label>Notes</label>
                <textarea value={form.notes} onChange={f('notes')} rows={2} />
              </div>

              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button type="submit" className="btn-action primary" disabled={saving}>
                  {saving ? 'Soumission…' : 'Soumettre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL VIEW */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Détails du paiement</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Bon commande', selected.bon_commande?.reference || '—'],
                  ['Soumis par',   selected.createur?.name || '—'],
                  ['Montant',      `${Number(selected.montant).toLocaleString('fr-FR')} MAD`],
                  ['Type',         selected.type_paiement],
                  ['Référence',    selected.reference_paiement || '—'],
                  ['Date',         selected.date_paiement || '—'],
                  ['Approuvé par', selected.approbateur?.name || '—'],
                  ['Notes',        selected.notes || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut]}`}>{ST_LBL[selected.statut]}</span>
                </div>
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                {selected.statut === 'en_attente' && onglet === 'approuver' && (
                  <>
                    <button className="btn-action danger"  onClick={() => { rejeterPaiement(selected); setModal(null) }}>✕ Rejeter</button>
                    <button className="btn-action success" onClick={() => { approuver(selected);       setModal(null) }}>✓ Approuver</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DELETE */}
      {modal === 'delete' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Annuler le paiement</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="confirm-warn">
                <span>⚠️</span>
                <p>Annuler le paiement de <strong>{Number(selected.montant).toLocaleString('fr-FR')} MAD</strong> ?</p>
              </div>
              {error && <div className="err-box">{error}</div>}
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action danger" onClick={handleDelete} disabled={saving}>
                  {saving ? 'Annulation…' : 'Confirmer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
