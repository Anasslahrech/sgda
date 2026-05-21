// src/pages/chef_chantier/BonCommande.jsx
import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import FournisseurSelect from '../../components/UI/FournisseurSelect'
import api from '../../api/axios'

const ST_CLS = {
  en_attente: 'badge-amber',
  valide:     'badge-green',
  en_cours:   'badge-blue',
  rejete:     'badge-red',
  livre:      'badge-green',
  annule:     'badge-gray',
}
const ST_LBL = {
  en_attente: 'En attente magasinier',
  valide:     'Validé',
  en_cours:   'En cours',
  rejete:     'Rejeté',
  livre:      'Livré',
  annule:     'Annulé',
}

const EMPTY_FORM = {
  demande_id:            '',
  fournisseur_id:        '',
  fournisseur:           '',
  adresse_fournisseur:   '',
  montant_ht:            '',
  tva:                   '20',
  date_livraison_prevue: '',
  chantier_id:           '',   // ← ID chantier sélectionné
  chantier:              '',   // ← label affiché
  chef_chantier:         '',
  notes:                 '',
}

const str = (val, fallback = '—') => {
  if (!val) return fallback
  if (typeof val === 'object') return val.name ?? val.nom ?? fallback
  return String(val)
}

export default function ChefBonCommande() {
  const [bons,      setBons]      = useState([])
  const [demandes,  setDemandes]  = useState([])
  const [chantiers, setChantiers] = useState([])   // ← liste des chantiers
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [filterSt,  setFilterSt]  = useState('')
  const [modal,     setModal]     = useState(null)
  const [selected,  setSelected]  = useState(null)
  const [form,      setForm]      = useState(EMPTY_FORM)
  const [saving,    setSaving]    = useState(false)
  const [error,     setError]     = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [b, d, c] = await Promise.all([
        api.get('/bons-commande'),
        api.get('/demandes', { params: { statut: 'valide' } }),
        api.get('/chantiers').catch(() => ({ data: { data: [] } })), // ← pas bloquant si vide
      ])
      setBons(b.data.data || [])
      setDemandes(d.data.data || [])
      setChantiers(c.data.data || c.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = bons.filter(b => {
    const ok1 = !search ||
      b.reference?.toLowerCase().includes(search.toLowerCase()) ||
      b.fournisseur?.toLowerCase().includes(search.toLowerCase())
    const ok2 = !filterSt || b.statut === filterSt
    return ok1 && ok2
  })

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  // Fournisseur — callback FournisseurSelect
  const handleFournisseurChange = fournisseur => {
    if (!fournisseur) {
      setForm(p => ({ ...p, fournisseur_id: '', fournisseur: '', adresse_fournisseur: '' }))
      return
    }
    setForm(p => ({
      ...p,
      fournisseur_id:      fournisseur.id,
      fournisseur:         fournisseur.nom,
      adresse_fournisseur: p.adresse_fournisseur || fournisseur.adresse || '',
    }))
  }

  // Chantier — sélection dans le dropdown
  const handleChantierChange = e => {
    const id = e.target.value
    if (!id) {
      setForm(p => ({ ...p, chantier_id: '', chantier: '', chef_chantier: '' }))
      return
    }
    const ch = chantiers.find(c => String(c.id) === String(id))
    setForm(p => ({
      ...p,
      chantier_id:   id,
      chantier:      ch?.nom || ch?.name || '',
      // Auto-remplir le chef si la relation existe dans l'objet chantier
      chef_chantier: ch?.chef?.name || ch?.chef_name || ch?.responsable || p.chef_chantier,
    }))
  }

  const openCreate = () => { setForm(EMPTY_FORM); setError(''); setModal('create') }
  const openView   = b  => { setSelected(b); setModal('view') }

  const openEdit = b => {
    setForm({
      demande_id:            b.demande_id || '',
      fournisseur_id:        b.fournisseur_id || '',
      fournisseur:           b.fournisseur || '',
      adresse_fournisseur:   b.adresse_fournisseur || '',
      montant_ht:            b.montant_ht || '',
      tva:                   b.tva ?? '20',
      date_livraison_prevue: b.date_livraison_prevue || '',
      chantier_id:           b.chantier_id || '',
      chantier:              str(b.chantier, ''),
      chef_chantier:         str(b.chef_chantier, ''),
      notes:                 b.notes || '',
    })
    setSelected(b); setError(''); setModal('edit')
  }

  const openDelete = b => { setSelected(b); setError(''); setModal('delete') }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.post('/bons-commande', form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.put(`/bons-commande/${selected.id}`, form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true); setError('')
    try { await api.delete(`/bons-commande/${selected.id}`); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const ttcPreview = form.montant_ht
    ? (parseFloat(form.montant_ht) * (1 + parseFloat(form.tva || 20) / 100)).toFixed(2)
    : '—'

  const nomFournisseur = b => b.fournisseurRelation?.nom || b.fournisseur || '—'

  // ── Composant dropdown chantier ────────────────────────────────
  const ChantierSelect = () => (
    <div className="fg">
      <label>Chantier</label>
      {chantiers.length > 0 ? (
        <select value={form.chantier_id} onChange={handleChantierChange}>
          <option value="">— Sélectionner un chantier —</option>
          {chantiers.map(c => (
            <option key={c.id} value={c.id}>
              {c.nom || c.name}
              {c.ville ? ` — ${c.ville}` : ''}
            </option>
          ))}
        </select>
      ) : (
        /* Fallback texte libre si aucun chantier en base */
        <>
          <input
            value={form.chantier}
            onChange={f('chantier')}
            placeholder="Ex : Chantier Hay Riad — Lot 3"
          />
          <p style={{ fontSize: 10, color: '#d97706', marginTop: 4 }}>
            ⚠️ Aucun chantier en base — saisie manuelle. Ajoutez des chantiers pour activer le menu déroulant.
          </p>
        </>
      )}
    </div>
  )

  return (
    <div className="crud-page">

      {/* ── En-tête ── */}
      <div className="crud-header">
        <div>
          <h1>Bons de commande</h1>
          <p>
            {filtered.length} bon(s) · Total TTC :{' '}
            {bons.reduce((s, b) => s + Number(b.montant_ttc || 0), 0).toLocaleString('fr-FR')} MAD
          </p>
        </div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouveau bon</button>
      </div>

      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '9px 13px', marginBottom: 8, fontSize: 11, color: '#1d4ed8' }}>
        📋 <strong>Flux :</strong> Créer le BC → Magasinier valide → Comptable émet le chèque → Facture + BL générés automatiquement
      </div>

      <ExportImport type="bons-commande" label="Bons de commande" onImportDone={load} />

      {/* ── Filtres ── */}
      <div className="filter-row">
        <input className="search-inp" placeholder="Référence ou fournisseur…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="filter-sel" value={filterSt} onChange={e => setFilterSt(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(ST_LBL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {(search || filterSt) && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterSt('') }}>✕ Reset</button>
        )}
      </div>

      {/* ── Table ── */}
      {loading ? <div className="loading-state">Chargement…</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Référence</th><th>Fournisseur</th><th>Ville</th><th>Chantier</th>
                <th>Montant HT</th><th>TVA</th><th>Montant TTC</th><th>Statut</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={9} className="empty-state">Aucun bon de commande</td></tr>
                : filtered.map(b => (
                  <tr key={b.id}>
                    <td><code>{b.reference}</code></td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{nomFournisseur(b)}</div>
                      {b.demande?.reference && (
                        <div style={{ fontSize: 10, color: 'var(--text-3)' }}>DA: {b.demande.reference}</div>
                      )}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text-3)' }}>
                      {b.fournisseurRelation?.ville || '—'}
                    </td>
                    <td>{str(b.chantier)}</td>
                    <td>{Number(b.montant_ht).toLocaleString('fr-FR')} MAD</td>
                    <td>{b.tva}%</td>
                    <td><strong>{Number(b.montant_ttc).toLocaleString('fr-FR')} MAD</strong></td>
                    <td>
                      <span className={`badge ${ST_CLS[b.statut] || 'badge-gray'}`}>
                        {ST_LBL[b.statut] || b.statut}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir" onClick={() => openView(b)}>👁</button>
                        {b.statut === 'en_attente' && (
                          <>
                            <button className="ic-btn blue" title="Modifier" onClick={() => openEdit(b)}>✏️</button>
                            <button className="ic-btn red" title="Supprimer" onClick={() => openDelete(b)}>🗑</button>
                          </>
                        )}
                        {b.statut === 'rejete' && (
                          <span style={{ fontSize: 10, color: '#b91c1c' }} title={b.notes}>
                            ❌ {b.notes?.substring(0, 25)}…
                          </span>
                        )}
                        {b.statut === 'en_cours' && (
                          <span style={{ fontSize: 10, color: '#1d4ed8' }}>💳 Chèque émis</span>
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

      {/* ══ MODAL CREATE / EDIT ══════════════════════════════════════ */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-lg">
            <div className="dialog-head">
              <h3>{modal === 'create' ? 'Nouveau bon de commande' : `Modifier ${selected?.reference}`}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <form onSubmit={modal === 'create' ? handleCreate : handleEdit} className="dialog-body">
              {error && <div className="err-box">{error}</div>}
              <div className="form-2col">

                {/* Demande liée */}
                <div className="fg">
                  <label>Demande d'achat</label>
                  <select value={form.demande_id} onChange={f('demande_id')}>
                    <option value="">Sélectionner une demande validée</option>
                    {demandes.map(d => (
                      <option key={d.id} value={d.id}>{d.reference} — {d.objet}</option>
                    ))}
                  </select>
                </div>

                {/* Fournisseur — autocomplétion */}
                <div className="fg">
                  <label>Fournisseur *</label>
                  <FournisseurSelect
                    value={form.fournisseur_id}
                    onChange={handleFournisseurChange}
                    required
                    disabled={saving}
                  />
                  {!form.fournisseur_id && (
                    <input
                      style={{ marginTop: 4, fontSize: 11 }}
                      value={form.fournisseur}
                      onChange={f('fournisseur')}
                      placeholder="Ou saisir manuellement si nouveau fournisseur"
                    />
                  )}
                </div>

                {/* ✅ Chantier — dropdown */}
                <ChantierSelect />

                {/* Chef de chantier — auto-rempli si chantier connu, sinon libre */}
                <div className="fg">
                  <label>Chef de chantier</label>
                  <input
                    value={form.chef_chantier}
                    onChange={f('chef_chantier')}
                    placeholder="Nom complet"
                    style={form.chantier_id && form.chef_chantier
                      ? { background: '#f0fdf4', color: '#15803d' }
                      : {}}
                  />
                  {form.chantier_id && form.chef_chantier && (
                    <p style={{ fontSize: 10, color: '#16a34a', marginTop: 3 }}>
                      ✓ Auto-rempli depuis le chantier sélectionné
                    </p>
                  )}
                </div>

                {/* Montant HT */}
                <div className="fg">
                  <label>Montant HT (MAD) *</label>
                  <input
                    type="number"
                    value={form.montant_ht}
                    onChange={f('montant_ht')}
                    placeholder="0.00"
                    required
                    min="0"
                    step="0.01"
                  />
                </div>

                {/* TVA */}
                <div className="fg">
                  <label>TVA (%)</label>
                  <input
                    type="number"
                    value={form.tva}
                    onChange={f('tva')}
                    min="0"
                    max="100"
                    step="0.01"
                  />
                </div>

                {/* TTC calculé */}
                <div className="fg">
                  <label>Montant TTC (calculé)</label>
                  <input
                    value={`${ttcPreview} MAD`}
                    readOnly
                    style={{ background: '#f8fafc', color: '#64748b' }}
                  />
                </div>

                {/* Date livraison */}
                <div className="fg">
                  <label>Date livraison prévue</label>
                  <input
                    type="date"
                    value={form.date_livraison_prevue}
                    onChange={f('date_livraison_prevue')}
                  />
                </div>
              </div>

              {/* Adresse fournisseur */}
              <div className="fg">
                <label>Adresse fournisseur</label>
                <input
                  value={form.adresse_fournisseur}
                  onChange={f('adresse_fournisseur')}
                  placeholder="Rempli automatiquement si fournisseur catalogue"
                />
              </div>

              {/* Notes */}
              <div className="fg">
                <label>Notes</label>
                <textarea value={form.notes} onChange={f('notes')} rows={2} />
              </div>

              <div className="dialog-foot">
                <button type="button" className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button type="submit" className="btn-action primary" disabled={saving}>
                  {saving ? 'Enregistrement…' : (modal === 'create' ? 'Créer' : 'Enregistrer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL VIEW ═══════════════════════════════════════════════ */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-md">
            <div className="dialog-head">
              <h3>Bon de commande — {selected.reference}</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['Référence',        selected.reference],
                  ['Fournisseur',      nomFournisseur(selected)],
                  ['Ville',            selected.fournisseurRelation?.ville || '—'],
                  ['Adresse',          selected.adresse_fournisseur || selected.fournisseurRelation?.adresse || '—'],
                  ['Délai habituel',   selected.fournisseurRelation?.delai_livraison_jours != null
                                         ? `${selected.fournisseurRelation.delai_livraison_jours} jour(s)` : '—'],
                  ['Chantier',         str(selected.chantier)],
                  ['Chef de chantier', str(selected.chef_chantier)],
                  ['Demande liée',     selected.demande?.reference || '—'],
                  ['Montant HT',       `${Number(selected.montant_ht).toLocaleString('fr-FR')} MAD`],
                  ['TVA',              `${selected.tva}%`],
                  ['Montant TTC',      `${Number(selected.montant_ttc).toLocaleString('fr-FR')} MAD`],
                  ['Date prévue',      selected.date_livraison_prevue || '—'],
                  ['Notes',            selected.notes || '—'],
                ].map(([k, v], i) => (
                  <div key={i} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
                <div className="detail-row">
                  <span>Statut</span>
                  <span className={`badge ${ST_CLS[selected.statut] || 'badge-gray'}`}>
                    {ST_LBL[selected.statut] || selected.statut}
                  </span>
                </div>
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                {selected.statut === 'en_attente' && (
                  <button className="btn-action primary" onClick={() => { setModal(null); openEdit(selected) }}>
                    ✏️ Modifier
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL DELETE ══════════════════════════════════════════════ */}
      {modal === 'delete' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head">
              <h3>Supprimer le bon de commande</h3>
              <button onClick={() => setModal(null)}>×</button>
            </div>
            <div className="dialog-body">
              <div className="confirm-warn">
                <span>⚠️</span>
                <p>Supprimer <strong>{selected.reference}</strong> — {nomFournisseur(selected)} ?</p>
              </div>
              {error && <div className="err-box">{error}</div>}
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button className="btn-action danger" onClick={handleDelete} disabled={saving}>
                  {saving ? 'Suppression…' : 'Supprimer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}