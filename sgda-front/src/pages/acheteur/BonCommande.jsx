import { useState, useEffect, useCallback } from 'react'
import { DataTable, Button, Modal, FormField, Input, Textarea, Select, StatusBadge, Alert, PageHeader } from '../../components/UI'
import api from '../../api/axios'

export default function AcheteurBonCommande() {
  const [bons,     setBons]     = useState([])
  const [demandes, setDemandes] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [modal,    setModal]    = useState(false)
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')
  const [form,     setForm]     = useState({ demande_id:'', fournisseur:'', adresse_fournisseur:'', montant_ht:'', tva:'20', date_livraison_prevue:'', notes:'' })

  const load = useCallback(async () => {
    setLoading(true)
    const [b, d] = await Promise.all([
      api.get('/bons-commande'),
      api.get('/demandes', { params:{ statut:'valide' } }),
    ])
    setBons(b.data.data || [])
    setDemandes(d.data.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const f = k => e => setForm(p => ({...p, [k]: e.target.value}))

  const montantTTC = () => {
    const ht  = parseFloat(form.montant_ht) || 0
    const tva = parseFloat(form.tva) || 0
    return (ht * (1 + tva / 100)).toFixed(2)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      await api.post('/bons-commande', form)
      setModal(false)
      setForm({ demande_id:'', fournisseur:'', adresse_fournisseur:'', montant_ht:'', tva:'20', date_livraison_prevue:'', notes:'' })
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur')
    } finally { setSaving(false) }
  }

  const genererBL = async (id) => {
    try {
      await api.post(`/bons-commande/${id}/generer-bon-livraison`)
      alert('Bon de livraison généré !')
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur')
    }
  }

  const genererFacture = async (id) => {
    try {
      await api.post(`/bons-commande/${id}/generer-facture`)
      alert('Facture générée !')
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur')
    }
  }

  const columns = [
    { key:'ref',          label:'Référence',   render:r => <span className="font-mono text-xs bg-gray-50 px-2 py-1 rounded">{r.reference}</span> },
    { key:'fournisseur',  label:'Fournisseur', render:r => <span className="font-medium text-gray-900">{r.fournisseur}</span> },
    { key:'montant',      label:'Montant TTC', render:r => <span className="font-medium">{Number(r.montant_ttc).toLocaleString('fr-FR')} MAD</span> },
    { key:'livraison',    label:'Livraison',   render:r => r.date_livraison_prevue || '—' },
    { key:'statut',       label:'Statut',      render:r => <StatusBadge statut={r.statut} /> },
    { key:'actions',      label:'',            render:r => (
      <div className="flex gap-1">
        <Button variant="ghost" className="text-xs py-1 px-2" onClick={() => genererBL(r.id)}>📦 BL</Button>
        <Button variant="ghost" className="text-xs py-1 px-2" onClick={() => genererFacture(r.id)}>🧾 Facture</Button>
      </div>
    )},
  ]

  return (
    <div>
      <PageHeader
        title="Bons de commande"
        description="Gérer les commandes fournisseurs"
        action={<Button onClick={() => setModal(true)}>+ Nouveau bon</Button>}
      />

      <DataTable columns={columns} data={bons} loading={loading} emptyMessage="Aucun bon de commande" />

      <Modal open={modal} onClose={() => { setModal(false); setError('') }} title="Nouveau bon de commande" size="lg">
        <form onSubmit={handleCreate}>
          <Alert type="error" message={error} />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Demande d'achat associée" required>
              <Select value={form.demande_id} onChange={f('demande_id')} required>
                <option value="">Sélectionner une demande validée</option>
                {demandes.map(d => <option key={d.id} value={d.id}>{d.reference} — {d.objet}</option>)}
              </Select>
            </FormField>
            <FormField label="Fournisseur" required>
              <Input value={form.fournisseur} onChange={f('fournisseur')} placeholder="Nom du fournisseur" required />
            </FormField>
          </div>
          <FormField label="Adresse fournisseur">
            <Input value={form.adresse_fournisseur} onChange={f('adresse_fournisseur')} placeholder="Adresse complète" />
          </FormField>
          <div className="grid grid-cols-3 gap-4">
            <FormField label="Montant HT (MAD)" required>
              <Input type="number" value={form.montant_ht} onChange={f('montant_ht')} placeholder="0.00" required min="0" step="0.01" />
            </FormField>
            <FormField label="TVA (%)">
              <Input type="number" value={form.tva} onChange={f('tva')} min="0" max="100" step="0.1" />
            </FormField>
            <FormField label="Montant TTC (MAD)">
              <Input value={montantTTC()} readOnly className="bg-gray-50 font-medium" />
            </FormField>
          </div>
          <FormField label="Date de livraison prévue">
            <Input type="date" value={form.date_livraison_prevue} onChange={f('date_livraison_prevue')} />
          </FormField>
          <FormField label="Notes">
            <Textarea value={form.notes} onChange={f('notes')} placeholder="Conditions, remarques..." />
          </FormField>
          <div className="flex gap-2 justify-end mt-5">
            <Button variant="outline" type="button" onClick={() => setModal(false)}>Annuler</Button>
            <Button type="submit" loading={saving}>Créer le bon</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}