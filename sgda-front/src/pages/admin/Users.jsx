import { useState, useEffect, useCallback } from 'react'
import ExportImport from '../../components/UI/ExportImport'
import api from '../../api/axios'

export default function AdminUsers() {
  const [users,      setUsers]      = useState([])
  const [roles,      setRoles]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [saving,     setSaving]     = useState(false)
  const [error,      setError]      = useState('')
  const [form,       setForm]       = useState({ name:'', email:'', password:'', role:'' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [u, r] = await Promise.all([api.get('/admin/users'), api.get('/admin/roles')])
      setUsers(u.data.data || [])
      setRoles(r.data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = users.filter(u => {
    const s = search.toLowerCase()
    const ok1 = !search || u.name?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s)
    const ok2 = !filterRole || u.roles?.[0]?.name === filterRole
    return ok1 && ok2
  })

  const f = k => e => setForm(p => ({...p, [k]: e.target.value}))

  const openCreate = () => { setForm({ name:'', email:'', password:'', role:'' }); setError(''); setModal('create') }
  const openEdit   = u => { setSelected(u); setForm({ name:u.name, email:u.email, password:'', role: u.roles?.[0]?.name||'' }); setError(''); setModal('edit') }
  const openView   = u => { setSelected(u); setModal('view') }
  const openDelete = u => { setSelected(u); setError(''); setModal('delete') }

  const handleCreate = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try { await api.post('/admin/users', form); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleEdit = async e => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.put(`/admin/users/${selected.id}`, { name:form.name, email:form.email })
      if (form.role && form.role !== selected.roles?.[0]?.name)
        await api.post(`/admin/users/${selected.id}/assign-role`, { role: form.role })
      setModal(null); load()
    } catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setSaving(true)
    try { await api.delete(`/admin/users/${selected.id}`); setModal(null); load() }
    catch (err) { setError(err.response?.data?.message || 'Erreur') }
    finally { setSaving(false) }
  }

  const toggleActive = async u => { await api.post(`/admin/users/${u.id}/toggle-active`); load() }

  const ROLE_CLS = { admin:'badge-purple', acheteur:'badge-blue', responsable:'badge-green', magasinier:'badge-amber', comptable:'badge-red' }

  return (
    <div className="crud-page">
      <div className="crud-header">
        <div><h1>Utilisateurs</h1><p>{filtered.length} compte(s)</p></div>
        <button className="btn-action primary" onClick={openCreate}>＋ Nouvel utilisateur</button>
      </div>

      <ExportImport type="users" label="Utilisateurs" canImport onImportDone={load} />

      <div className="filter-row">
        <div className="search-wrap">
          <input className="search-inp" placeholder="Rechercher..." value={search} onChange={e=>setSearch(e.target.value)} />
        </div>
        <select className="filter-sel" value={filterRole} onChange={e=>setFilterRole(e.target.value)}>
          <option value="">Tous les rôles</option>
          {roles.map(r=><option key={r.id} value={r.name}>{r.name}</option>)}
        </select>
        {(search||filterRole) && <button className="btn-action ghost" onClick={()=>{setSearch('');setFilterRole('')}}>✕ Reset</button>}
      </div>

      {loading ? <div className="loading-state">Chargement...</div> : (
        <div className="data-table">
          <table>
            <thead><tr><th>#</th><th>Utilisateur</th><th>Email</th><th>Rôle</th><th>Statut</th><th>Créé le</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? <tr><td colSpan={7} className="empty-state">Aucun utilisateur trouvé</td></tr>
              : filtered.map(u => (
                <tr key={u.id}>
                  <td><span className="id-chip">{u.id}</span></td>
                  <td><div className="user-info"><div className="avatar">{u.name?.charAt(0).toUpperCase()}</div><strong>{u.name}</strong></div></td>
                  <td><code>{u.email}</code></td>
                  <td><span className={`badge ${ROLE_CLS[u.roles?.[0]?.name]||'badge-gray'}`}>{u.roles?.[0]?.name||'—'}</span></td>
                  <td><span className={`badge ${u.is_active?'badge-active':'badge-inactive'}`}>{u.is_active?'Actif':'Inactif'}</span></td>
                  <td>{new Date(u.created_at).toLocaleDateString('fr-FR')}</td>
                  <td>
                    <div className="row-actions">
                      <button className="ic-btn" title="Voir"     onClick={()=>openView(u)}>👁</button>
                      <button className="ic-btn" title="Modifier" onClick={()=>openEdit(u)}>✏️</button>
                      <button className="ic-btn" title={u.is_active?'Désactiver':'Activer'} onClick={()=>toggleActive(u)}>{u.is_active?'🔒':'🔓'}</button>
                      <button className="ic-btn red" title="Supprimer" onClick={()=>openDelete(u)}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE */}
      {modal==='create' && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog">
          <div className="dialog-head"><h3>Créer un utilisateur</h3><button onClick={()=>setModal(null)}>×</button></div>
          <form onSubmit={handleCreate} className="dialog-body">
            {error && <div className="err-box">{error}</div>}
            <div className="form-2col">
              <div className="fg"><label>Nom *</label><input value={form.name} onChange={f('name')} placeholder="Ahmed Benali" required/></div>
              <div className="fg"><label>Email *</label><input type="email" value={form.email} onChange={f('email')} placeholder="ahmed@sgda.com" required/></div>
              <div className="fg"><label>Mot de passe *</label><input type="password" value={form.password} onChange={f('password')} placeholder="min. 8 caractères" required minLength={8}/></div>
              <div className="fg"><label>Rôle *</label>
                <select value={form.role} onChange={f('role')} required>
                  <option value="">Choisir...</option>
                  {roles.map(r=><option key={r.id} value={r.name}>{r.name}</option>)}
                </select>
              </div>
            </div>
            <div className="dialog-foot">
              <button type="button" className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button type="submit" className="btn-action primary" disabled={saving}>{saving?'Création...':'Créer'}</button>
            </div>
          </form>
        </div>
      </div>}

      {/* EDIT */}
      {modal==='edit' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog">
          <div className="dialog-head"><h3>Modifier — {selected.name}</h3><button onClick={()=>setModal(null)}>×</button></div>
          <form onSubmit={handleEdit} className="dialog-body">
            {error && <div className="err-box">{error}</div>}
            <div className="form-2col">
              <div className="fg"><label>Nom</label><input value={form.name} onChange={f('name')} required/></div>
              <div className="fg"><label>Email</label><input type="email" value={form.email} onChange={f('email')} required/></div>
            </div>
            <div className="fg"><label>Changer de rôle</label>
              <select value={form.role} onChange={f('role')}>
                <option value="">Garder le rôle actuel</option>
                {roles.map(r=><option key={r.id} value={r.name}>{r.name}</option>)}
              </select>
            </div>
            <div className="dialog-foot">
              <button type="button" className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button type="submit" className="btn-action primary" disabled={saving}>{saving?'Enregistrement...':'Enregistrer'}</button>
            </div>
          </form>
        </div>
      </div>}

      {/* VIEW */}
      {modal==='view' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>Fiche utilisateur</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="detail-list">
              {[['ID',selected.id],['Nom',selected.name],['Email',selected.email],['Rôle',selected.roles?.[0]?.name||'—'],['Statut',selected.is_active?'Actif':'Inactif'],['Créé le',new Date(selected.created_at).toLocaleDateString('fr-FR')]].map(([k,v])=>(
                <div key={k} className="detail-row"><span>{k}</span><strong>{v}</strong></div>
              ))}
            </div>
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Fermer</button>
              <button className="btn-action primary" onClick={()=>openEdit(selected)}>Modifier</button>
            </div>
          </div>
        </div>
      </div>}

      {/* DELETE */}
      {modal==='delete' && selected && <div className="overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
        <div className="dialog dialog-sm">
          <div className="dialog-head"><h3>Confirmer la suppression</h3><button onClick={()=>setModal(null)}>×</button></div>
          <div className="dialog-body">
            <div className="confirm-warn">
              <span>⚠️</span>
              <p>Supprimer <strong>{selected.name}</strong> définitivement ?</p>
            </div>
            {error && <div className="err-box">{error}</div>}
            <div className="dialog-foot">
              <button className="btn-action ghost" onClick={()=>setModal(null)}>Annuler</button>
              <button className="btn-action danger" onClick={handleDelete} disabled={saving}>{saving?'Suppression...':'Supprimer'}</button>
            </div>
          </div>
        </div>
      </div>}
    </div>
  )
}