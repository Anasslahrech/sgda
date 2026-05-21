import { useState, useEffect, useCallback } from 'react'
import api from '../../api/axios'

export default function AdminFournisseurs() {
  const [fournisseurs, setFournisseurs] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [filterActif,  setFilterActif]  = useState('')
  const [modal,        setModal]        = useState(null)
  const [selected,     setSelected]     = useState(null)
  const [saving,       setSaving]       = useState(false)
  const [error,        setError]        = useState('')
  const [form,         setForm]         = useState({
    nom:'', email:'', telephone:'', adresse:'', ville:'', ice:'', rc:'', delai_livraison_jours:'', notes:'', actif:true,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/fournisseurs', { params: { per_page: 999 } })
      setFournisseurs(data.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = fournisseurs.filter(f => {
    const s = search.toLowerCase()
    const ok1 = !search || f.nom?.toLowerCase().includes(s) || f.email?.toLowerCase().includes(s) || f.ville?.toLowerCase().includes(s) || f.ice?.includes(s)
    const ok2 = filterActif === '' || String(f.actif) === filterActif
    return ok1 && ok2
  })

  const ff = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const emptyForm = { nom:'', email:'', telephone:'', adresse:'', ville:'', ice:'', rc:'', delai_livraison_jours:'', notes:'', actif:true }

  const openCreate = () => { setForm(emptyForm); setError(''); setModal('create') }

  // ✅ FIX : chaque champ normalisé null → ''
  const openEdit = u => {
    setSelected(u)
    setForm({
      nom:                   u.nom                   || '',
      email:                 u.email                 || '',
      telephone:             u.telephone             || '',
      adresse:               u.adresse               || '',
      ville:                 u.ville                 || '',
      ice:                   u.ice                   || '',
      rc:                    u.rc                    || '',
      delai_livraison_jours: u.delai_livraison_jours || '',
      notes:                 u.notes                 || '',
      actif:                 u.actif ?? true,
    })
    setError('')
    setModal('edit')
  }

  const openView   = u => { setSelected(u); setModal('view') }
  const openDelete = u => { setSelected(u); setError(''); setModal('delete') }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/fournisseurs', form)
      setModal(null); load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.put(`/fournisseurs/${selected.id}`, form)
      setModal(null); load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true)
    try { await api.delete(`/fournisseurs/${selected.id}`); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const toggleActif = async u => { await api.post(`/fournisseurs/${u.id}/toggle-active`); load() }

  // ✅ FIX : FormBody sorti du composant pour éviter re-render à chaque frappe
  const renderForm = (onSubmit, isEdit) => (
    <form onSubmit={onSubmit} className="dialog-body">
      {error && <div className="err-box">{error}</div>}
      <div className="form-2col">
        <div className="fg"><label>Nom *</label><input value={form.nom} onChange={ff('nom')} placeholder="CIMENTS DU MAROC" required /></div>
        <div className="fg"><label>Ville</label><input value={form.ville} onChange={ff('ville')} placeholder="Casablanca" /></div>
        <div className="fg"><label>Email</label><input type="email" value={form.email} onChange={ff('email')} placeholder="contact@fournisseur.ma" /></div>
        <div className="fg"><label>Téléphone</label><input value={form.telephone} onChange={ff('telephone')} placeholder="0522-123456" /></div>
        <div className="fg"><label>ICE</label><input value={form.ice} onChange={ff('ice')} placeholder="001234567000012" /></div>
        <div className="fg"><label>RC</label><input value={form.rc} onChange={ff('rc')} placeholder="RC-CAS-12345" /></div>
        <div className="fg"><label>Délai livraison (jours)</label><input type="number" min="1" value={form.delai_livraison_jours} onChange={ff('delai_livraison_jours')} placeholder="5" /></div>
        <div className="fg"><label>Statut</label>
          <select value={String(form.actif)} onChange={e => setForm(p => ({ ...p, actif: e.target.value === 'true' }))}>
            <option value="true">Actif</option>
            <option value="false">Inactif</option>
          </select>
        </div>
      </div>
      <div className="fg"><label>Adresse</label><input value={form.adresse} onChange={ff('adresse')} placeholder="Zone Industrielle, Km 5" /></div>
      {/* ✅ FIX : value garanti string, jamais null */}
      <div className="fg"><label>Notes</label>
        <textarea
          value={form.notes ?? ''}
          onChange={ff('notes')}
          rows={2}
          placeholder="Informations complémentaires..."
          style={{ resize:'vertical' }}
        />
      </div>
      <div className="dialog-foot">
        <button type="button" className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
        <button type="submit" className="btn-action primary" disabled={saving}>
          {saving ? (isEdit ? 'Enregistrement...' : 'Création...') : (isEdit ? 'Enregistrer' : 'Créer')}
        </button>
      </div>
    </form>
  )

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div>
          <h1>Fournisseurs</h1>
          <p>{filtered.length} fournisseur(s)</p>
        </div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouveau fournisseur</button>
      </div>

      <div className="filter-row">
        <div className="search-wrap">
          <input className="search-inp" placeholder="Nom, email, ville, ICE..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-sel" value={filterActif} onChange={e => setFilterActif(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="true">Actif</option>
          <option value="false">Inactif</option>
        </select>
        {(search || filterActif !== '') && (
          <button className="btn-action ghost" onClick={() => { setSearch(''); setFilterActif('') }}>✕ Reset</button>
        )}
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Fournisseur</th><th>Contact</th><th>Ville</th>
                <th>ICE</th><th>Délai</th><th>Statut</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={8} className="empty-state">Aucun fournisseur trouvé</td></tr>
                : filtered.map(u => (
                  <tr key={u.id}>
                    <td><span className="id-chip">{u.id}</span></td>
                    <td>
                      <div className="user-info">
                        <div className="avatar" style={{ background:'#f0fdf4', color:'#16a34a' }}>
                          {u.nom?.charAt(0).toUpperCase()}
                        </div>
                        <strong>{u.nom}</strong>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize:12 }}>{u.email || '—'}</div>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{u.telephone || ''}</div>
                    </td>
                    <td>{u.ville || '—'}</td>
                    <td><code style={{ fontSize:11 }}>{u.ice || '—'}</code></td>
                    <td>
                      {u.delai_livraison_jours
                        ? <span className="badge badge-blue">{u.delai_livraison_jours} j</span>
                        : '—'}
                    </td>
                    <td>
                      <span className={`badge ${u.actif ? 'badge-active' : 'badge-inactive'}`}>
                        {u.actif ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="ic-btn" title="Voir"      onClick={() => openView(u)}>👁</button>
                        <button className="ic-btn" title="Modifier"  onClick={() => openEdit(u)}>✏️</button>
                        <button className="ic-btn" title={u.actif ? 'Désactiver' : 'Activer'} onClick={() => toggleActif(u)}>
                          {u.actif ? '🔒' : '🔓'}
                        </button>
                        <button className="ic-btn red" title="Supprimer" onClick={() => openDelete(u)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE */}
      {modal === 'create' && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog">
            <div className="dialog-head"><h3>Nouveau fournisseur</h3><button onClick={() => setModal(null)}>×</button></div>
            {renderForm(handleCreate, false)}
          </div>
        </div>
      )}

      {/* EDIT */}
      {modal === 'edit' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog">
            <div className="dialog-head"><h3>Modifier — {selected.nom}</h3><button onClick={() => setModal(null)}>×</button></div>
            {renderForm(handleEdit, true)}
          </div>
        </div>
      )}

      {/* VIEW */}
      {modal === 'view' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head"><h3>Fiche fournisseur</h3><button onClick={() => setModal(null)}>×</button></div>
            <div className="dialog-body">
              <div className="detail-list">
                {[
                  ['ID',              selected.id],
                  ['Nom',             selected.nom],
                  ['Email',           selected.email             || '—'],
                  ['Téléphone',       selected.telephone         || '—'],
                  ['Ville',           selected.ville             || '—'],
                  ['Adresse',         selected.adresse           || '—'],
                  ['ICE',             selected.ice               || '—'],
                  ['RC',              selected.rc                || '—'],
                  ['Délai livraison', selected.delai_livraison_jours ? `${selected.delai_livraison_jours} jour(s)` : '—'],
                  ['Statut',          selected.actif ? 'Actif' : 'Inactif'],
                  ['Notes',           selected.notes             || '—'],
                ].map(([k, v]) => (
                  <div key={k} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
                ))}
              </div>
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Fermer</button>
                <button className="btn-action primary" onClick={() => openEdit(selected)}>Modifier</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE */}
      {modal === 'delete' && selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="dialog dialog-sm">
            <div className="dialog-head"><h3>Confirmer la suppression</h3><button onClick={() => setModal(null)}>×</button></div>
            <div className="dialog-body">
              <div className="confirm-warn">
                <span>⚠️</span>
                <p>Supprimer <strong>{selected.nom}</strong> définitivement ?<br />
                <small style={{ color:'#94a3b8' }}>Les bons de commande liés seront conservés.</small></p>
              </div>
              {error && <div className="err-box">{error}</div>}
              <div className="dialog-foot">
                <button className="btn-action ghost" onClick={() => setModal(null)}>Annuler</button>
                <button className="btn-action danger" onClick={handleDelete} disabled={saving}>
                  {saving ? 'Suppression...' : 'Supprimer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}