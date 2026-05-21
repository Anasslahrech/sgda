// src/components/UI/FournisseurSelect.jsx
// Dropdown <select> — charge tous les fournisseurs depuis GET /fournisseurs
// Interface de props identique à l'ancienne version (drop-in replacement)
import { useState, useEffect } from 'react'
import api from '../../api/axios'

/**
 * Props :
 *  - value       : fournisseur_id sélectionné (number | string)
 *  - onChange    : fn({ id, nom, adresse, ville, delai_livraison_jours, ... } | null)
 *  - required    : bool
 *  - disabled    : bool
 *  - placeholder : string (texte de l'option vide)
 */
export default function FournisseurSelect({
  value,
  onChange,
  required     = false,
  disabled     = false,
  placeholder  = '— Sélectionner un fournisseur —',
}) {
  const [fournisseurs, setFournisseurs] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [erreur,       setErreur]       = useState(false)

  useEffect(() => {
    setLoading(true)
    api.get('/fournisseurs')
      .then(r => setFournisseurs(r.data.data || r.data || []))
      .catch(() => setErreur(true))
      .finally(() => setLoading(false))
  }, [])

  const handleChange = e => {
    const id = e.target.value
    if (!id) { onChange(null); return }
    const found = fournisseurs.find(f => String(f.id) === String(id))
    onChange(found ?? null)
  }

  // Fournisseur actuellement sélectionné (pour la fiche info)
  const selected = fournisseurs.find(f => String(f.id) === String(value))

  /* ── États de chargement / erreur ── */
  if (loading) return (
    <select disabled>
      <option>Chargement des fournisseurs…</option>
    </select>
  )

  if (erreur) return (
    <select disabled style={{ color: '#b91c1c' }}>
      <option>Erreur — impossible de charger les fournisseurs</option>
    </select>
  )

  return (
    <>
      {/* ── Select principal ── */}
      <select
        value={value || ''}
        onChange={handleChange}
        required={required}
        disabled={disabled}
      >
        <option value="">{placeholder}</option>
        {fournisseurs.map(f => (
          <option key={f.id} value={f.id}>
            {f.nom}{f.ville ? ` — ${f.ville}` : ''}
          </option>
        ))}
      </select>

      {/* ── Fiche info du fournisseur sélectionné ── */}
      {selected && (
        <div style={{
          marginTop: 6,
          padding: '7px 10px',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 7,
          fontSize: 11,
          color: '#15803d',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '4px 14px',
        }}>
          {selected.telephone && <span>📞 {selected.telephone}</span>}
          {selected.email     && <span>✉️ {selected.email}</span>}
          {selected.adresse   && <span>📍 {selected.adresse}</span>}
          {selected.delai_livraison_jours != null && (
            <span>🚚 Délai : {selected.delai_livraison_jours} jour(s)</span>
          )}
        </div>
      )}

      {/* ── Avertissement si aucun fournisseur ── */}
      {fournisseurs.length === 0 && (
        <p style={{ fontSize: 11, color: '#d97706', marginTop: 4 }}>
          ⚠️ Aucun fournisseur en base. Demandez à l'administrateur d'en ajouter.
        </p>
      )}
    </>
  )
}