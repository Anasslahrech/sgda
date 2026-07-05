import { useEffect, useState, useCallback } from 'react'
import { chantiersAPI } from '../../api/service'

const KPI_COLORS = {
  blue:   { card: '#eff6ff', val: '#1d4ed8', sub: '#3b82f6', border: '#bfdbfe' },
  green:  { card: '#f0fdf4', val: '#15803d', sub: '#16a34a', border: '#bbf7d0' },
  amber:  { card: '#fffbeb', val: '#92400e', sub: '#d97706', border: '#fde68a' },
  purple: { card: '#f5f3ff', val: '#6d28d9', sub: '#7c3aed', border: '#ddd6fe' },
}

const STATUT_CONFIG = {
  en_cours: { label: 'En cours',  bg: '#dcfce7', color: '#15803d' },
  termine:  { label: 'Terminé',   bg: '#f1f5f9', color: '#475569' },
  suspendu: { label: 'Suspendu',  bg: '#fef9c3', color: '#a16207' },
}

function Kpi({ label, value, color = 'blue' }) {
  const c = KPI_COLORS[color]
  return (
    <div style={{
      background: c.card, borderRadius: 10, padding: '10px 14px',
      border: `1px solid ${c.border}`,
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</span>
      <span style={{ fontSize: 22, fontWeight: 800, color: c.val, letterSpacing: '-.04em', lineHeight: 1 }}>{value ?? '—'}</span>
    </div>
  )
}

function Badge({ statut }) {
  const cfg = STATUT_CONFIG[statut] ?? { label: statut, bg: '#f1f5f9', color: '#475569' }
  return (
    <span style={{
      background: cfg.bg, color: cfg.color,
      borderRadius: 20, padding: '2px 10px',
      fontSize: 11, fontWeight: 600,
    }}>{cfg.label}</span>
  )
}

function Input({ label, name, value, onChange, type = 'text', required, placeholder }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.06em' }}>
        {label}{required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>
      <input
        type={type} name={name} value={value ?? ''} onChange={onChange}
        placeholder={placeholder}
        required={required}
        style={{
          border: '1px solid #d1fae5', borderRadius: 8,
          padding: '7px 11px', fontSize: 13, color: '#111827',
          outline: 'none', background: '#f9fafb',
          transition: 'border .15s',
        }}
        onFocus={e => e.target.style.borderColor = '#34d399'}
        onBlur={e  => e.target.style.borderColor = '#d1fae5'}
      />
    </div>
  )
}

function Select({ label, name, value, onChange, options }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</label>
      <select
        name={name} value={value} onChange={onChange}
        style={{
          border: '1px solid #d1fae5', borderRadius: 8,
          padding: '7px 11px', fontSize: 13, color: '#111827',
          outline: 'none', background: '#f9fafb', cursor: 'pointer',
        }}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

const EMPTY = {
  nom: '', code: '', localisation: '',
  latitude: '', longitude: '',
  date_debut: '', date_fin: '', statut: 'en_cours',
}

function Modal({ initial, onClose, onSaved }) {
  const [form, setForm]         = useState(initial ?? EMPTY)
  const [error, setError]       = useState('')
  const [busy, setBusy]         = useState(false)
  const [geocoding, setGeocoding] = useState(false)
  const editing = Boolean(initial?.id)

  function change(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  // Géocodage automatique via Nominatim (OpenStreetMap) — 100% gratuit
  async function geocoderAdresse() {
    const q = [form.nom, form.localisation, 'Maroc'].filter(Boolean).join(', ')
    if (!q.trim()) return
    setGeocoding(true)
    try {
      const res  = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=ma`,
        { headers: { 'Accept-Language': 'fr' } }
      )
      const data = await res.json()
      if (data.length > 0) {
        setForm(f => ({
          ...f,
          latitude:  parseFloat(data[0].lat).toFixed(6),
          longitude: parseFloat(data[0].lon).toFixed(6),
        }))
      } else {
        setError('Adresse introuvable — entrez les coordonnées manuellement.')
      }
    } catch {
      setError('Erreur de géocodage. Vérifiez votre connexion.')
    } finally {
      setGeocoding(false)
    }
  }

  async function submit() {
    if (!form.nom.trim() || !form.code.trim()) {
      setError('Nom et code sont obligatoires.')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (editing) {
        await chantiersAPI.update(initial.id, form)
      } else {
        await chantiersAPI.create(form)
      }
      onSaved()
    } catch (err) {
      const msg = err.response?.data?.message
        ?? JSON.stringify(err.response?.data?.errors ?? 'Erreur serveur.')
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  const hasCoords = form.latitude && form.longitude

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: '#fff', borderRadius: 14, padding: 24, width: 540,
        maxHeight: '90vh', overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,.18)',
        display: 'flex', flexDirection: 'column', gap: 14,
      }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>
          {editing ? '✏️ Modifier le chantier' : '➕ Nouveau chantier'}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <Input label="Nom" name="nom" value={form.nom} onChange={change} required placeholder="Ex: Chantier Hay Riad" />
          </div>
          <Input label="Code"         name="code"         value={form.code}         onChange={change} required placeholder="Ex: CHT-001" />
          <Input label="Localisation" name="localisation" value={form.localisation} onChange={change} placeholder="Ex: Rabat" />
          <Input label="Date début"   name="date_debut"   type="date" value={form.date_debut} onChange={change} />
          <Input label="Date fin"     name="date_fin"     type="date" value={form.date_fin}   onChange={change} />
          <Select
            label="Statut" name="statut" value={form.statut} onChange={change}
            options={[
              { value: 'en_cours', label: 'En cours'  },
              { value: 'termine',  label: 'Terminé'   },
              { value: 'suspendu', label: 'Suspendu'  },
            ]}
          />

          {/* ── Section GPS ── */}
          <div style={{ gridColumn: '1 / -1' }}>
            <div style={{
              background: '#eff6ff', border: '1px solid #bfdbfe',
              borderRadius: 8, padding: '10px 12px', fontSize: 12, color: '#1d4ed8', marginBottom: 6,
            }}>
              📍 <strong>Coordonnées GPS</strong> — utilisées pour afficher le trajet sur l'app mobile livreur.
            </div>

            {/* Bouton géocodage automatique */}
            <button
              type="button"
              onClick={geocoderAdresse}
              disabled={geocoding}
              style={{
                width: '100%', padding: '8px 14px', borderRadius: 8,
                border: '1px solid #bfdbfe', background: geocoding ? '#dbeafe' : '#eff6ff',
                color: '#1d4ed8', fontSize: 12, fontWeight: 600,
                cursor: geocoding ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                marginBottom: 8,
              }}
            >
              {geocoding ? '⏳ Recherche en cours…' : '🔍 Détecter les coordonnées automatiquement (depuis le nom + ville)'}
            </button>

            {/* Aperçu carte si coords définies */}
            {hasCoords && (
              <div style={{ marginBottom: 8, borderRadius: 8, overflow: 'hidden', border: '1px solid #bfdbfe' }}>
                <iframe
                  title="apercu-carte"
                  width="100%"
                  height="180"
                  frameBorder="0"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(form.longitude)-0.05},${parseFloat(form.latitude)-0.05},${parseFloat(form.longitude)+0.05},${parseFloat(form.latitude)+0.05}&layer=mapnik&marker=${form.latitude},${form.longitude}`}
                />
                <div style={{ background: '#f0fdf4', padding: '4px 10px', fontSize: 11, color: '#15803d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>✅ {parseFloat(form.latitude).toFixed(4)}, {parseFloat(form.longitude).toFixed(4)}</span>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${form.latitude}&mlon=${form.longitude}#map=15/${form.latitude}/${form.longitude}`}
                    target="_blank" rel="noreferrer"
                    style={{ color: '#1d4ed8', fontSize: 11 }}
                  >
                    Voir sur OSM →
                  </a>
                </div>
              </div>
            )}
          </div>

          <Input
            label="Latitude" name="latitude" type="number"
            value={form.latitude} onChange={change}
            placeholder="Ex: 33.9716"
          />
          <Input
            label="Longitude" name="longitude" type="number"
            value={form.longitude} onChange={change}
            placeholder="Ex: -6.8498"
          />

          {/* Lien Google Maps pour copier manuellement */}
          <div style={{ gridColumn: '1 / -1' }}>
            <a
              href={hasCoords
                ? `https://maps.google.com/maps?q=${form.latitude},${form.longitude}`
                : `https://maps.google.com/maps?q=${encodeURIComponent([form.nom, form.localisation, 'Maroc'].filter(Boolean).join(', '))}`
              }
              target="_blank" rel="noreferrer"
              style={{ fontSize: 11, color: '#6b7280', textDecoration: 'none' }}
            >
              🗺️ Ouvrir dans Google Maps pour vérifier / copier les coordonnées manuellement →
            </a>
          </div>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#b91c1c' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button onClick={onClose} style={{
            padding: '7px 18px', borderRadius: 8, border: '1px solid #e5e7eb',
            background: '#f9fafb', fontSize: 13, cursor: 'pointer', color: '#374151',
          }}>Annuler</button>
          <button onClick={submit} disabled={busy} style={{
            padding: '7px 18px', borderRadius: 8, border: 'none',
            background: busy ? '#86efac' : '#16a34a',
            color: '#fff', fontSize: 13, fontWeight: 600, cursor: busy ? 'not-allowed' : 'pointer',
          }}>
            {busy ? 'Enregistrement…' : (editing ? 'Modifier' : 'Créer')}
          </button>
        </div>
      </div>
    </div>
  )
}

function ConfirmDelete({ chantier, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false)
  async function confirm() {
    setBusy(true)
    try {
      await chantiersAPI.delete(chantier.id)
      onDeleted()
    } catch {
      setBusy(false)
    }
  }
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: '#fff', borderRadius: 14, padding: 24, width: 380,
        boxShadow: '0 20px 60px rgba(0,0,0,.18)',
        display: 'flex', flexDirection: 'column', gap: 14,
      }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#b91c1c', margin: 0 }}>🗑️ Supprimer</h2>
        <p style={{ fontSize: 13, color: '#374151', margin: 0 }}>
          Supprimer le chantier <strong>{chantier.nom}</strong> ({chantier.code}) ?<br />
          <span style={{ color: '#9ca3af', fontSize: 12 }}>Cette action est irréversible.</span>
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button onClick={onClose} style={{
            padding: '7px 18px', borderRadius: 8, border: '1px solid #e5e7eb',
            background: '#f9fafb', fontSize: 13, cursor: 'pointer',
          }}>Annuler</button>
          <button onClick={confirm} disabled={busy} style={{
            padding: '7px 18px', borderRadius: 8, border: 'none',
            background: busy ? '#fca5a5' : '#dc2626',
            color: '#fff', fontSize: 13, fontWeight: 600, cursor: busy ? 'not-allowed' : 'pointer',
          }}>
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Modal GPS rapide (pour les chantiers sans coords depuis le tableau) ──
function ModalGPSRapide({ chantier, onClose, onSaved }) {
  const [lat, setLat]         = useState(chantier.latitude ?? '')
  const [lng, setLng]         = useState(chantier.longitude ?? '')
  const [geocoding, setGeocoding] = useState(false)
  const [busy, setBusy]       = useState(false)
  const [error, setError]     = useState('')

  async function geocoder() {
    const q = [chantier.nom, chantier.localisation, 'Maroc'].filter(Boolean).join(', ')
    setGeocoding(true)
    setError('')
    try {
      const res  = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=ma`,
        { headers: { 'Accept-Language': 'fr' } }
      )
      const data = await res.json()
      if (data.length > 0) {
        setLat(parseFloat(data[0].lat).toFixed(6))
        setLng(parseFloat(data[0].lon).toFixed(6))
      } else {
        setError('Introuvable automatiquement — entrez manuellement.')
      }
    } catch {
      setError('Erreur réseau.')
    } finally {
      setGeocoding(false)
    }
  }

  async function save() {
    if (!lat || !lng) { setError('Entrez les deux coordonnées.'); return }
    setBusy(true)
    try {
      await chantiersAPI.update(chantier.id, { ...chantier, latitude: lat, longitude: lng })
      onSaved()
    } catch {
      setError('Erreur lors de la sauvegarde.')
      setBusy(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: '#fff', borderRadius: 14, padding: 24, width: 460,
        boxShadow: '0 20px 60px rgba(0,0,0,.18)',
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>
          📍 GPS — {chantier.nom}
        </h2>

        <button
          onClick={geocoder} disabled={geocoding}
          style={{
            padding: '8px', borderRadius: 8, border: '1px solid #bfdbfe',
            background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600,
            cursor: geocoding ? 'not-allowed' : 'pointer',
          }}
        >
          {geocoding ? '⏳ Recherche…' : '🔍 Détecter automatiquement'}
        </button>

        {lat && lng && (
          <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid #bfdbfe' }}>
            <iframe
              title="map"
              width="100%" height="160" frameBorder="0"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(lng)-0.05},${parseFloat(lat)-0.05},${parseFloat(lng)+0.05},${parseFloat(lat)+0.05}&layer=mapnik&marker=${lat},${lng}`}
            />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#374151' }}>LATITUDE</label>
            <input value={lat} onChange={e => setLat(e.target.value)} placeholder="33.9716"
              style={{ border: '1px solid #d1fae5', borderRadius: 8, padding: '7px 10px', fontSize: 13 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#374151' }}>LONGITUDE</label>
            <input value={lng} onChange={e => setLng(e.target.value)} placeholder="-6.8498"
              style={{ border: '1px solid #d1fae5', borderRadius: 8, padding: '7px 10px', fontSize: 13 }} />
          </div>
        </div>

        <a
          href={`https://maps.google.com/maps?q=${encodeURIComponent([chantier.nom, chantier.localisation, 'Maroc'].filter(Boolean).join(', '))}`}
          target="_blank" rel="noreferrer"
          style={{ fontSize: 11, color: '#6b7280' }}
        >
          🗺️ Ouvrir Google Maps pour copier les coords manuellement →
        </a>

        {error && <div style={{ background: '#fef2f2', borderRadius: 8, padding: '7px 10px', fontSize: 12, color: '#b91c1c' }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button onClick={onClose} style={{ padding: '7px 16px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', fontSize: 13, cursor: 'pointer' }}>Annuler</button>
          <button onClick={save} disabled={busy} style={{ padding: '7px 16px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            {busy ? 'Sauvegarde…' : '✅ Enregistrer GPS'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminChantiers() {
  const [chantiers, setChantiers]     = useState([])
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState('')
  const [filterStatut, setFilterStatut] = useState('tous')
  const [modal, setModal]             = useState(null)
  const [toDelete, setToDelete]       = useState(null)
  const [gpsModal, setGpsModal]       = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    chantiersAPI.list()
      .then(r => setChantiers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const total     = chantiers.length
  const enCours   = chantiers.filter(c => c.statut === 'en_cours').length
  const termines  = chantiers.filter(c => c.statut === 'termine').length
  const suspendus = chantiers.filter(c => c.statut === 'suspendu').length
  const sansGPS   = chantiers.filter(c => !c.latitude || !c.longitude).length

  const filtered = chantiers.filter(c => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      c.nom.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.localisation ?? '').toLowerCase().includes(q)
    const matchStatut = filterStatut === 'tous' || c.statut === filterStatut
    return matchSearch && matchStatut
  })

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* ── En-tête ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', letterSpacing: '-.03em', margin: 0 }}>
          Gestion des chantiers
        </h1>
        <button
          onClick={() => setModal('create')}
          style={{
            padding: '7px 16px', borderRadius: 8, border: 'none',
            background: '#16a34a', color: '#fff', fontSize: 13, fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ＋ Nouveau chantier
        </button>
      </div>

      {/* ── KPIs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8, flexShrink: 0 }}>
        <Kpi label="Total"      value={total}     color="blue"   />
        <Kpi label="En cours"   value={enCours}   color="green"  />
        <Kpi label="Terminés"   value={termines}  color="purple" />
        <Kpi label="Suspendus"  value={suspendus} color="amber"  />
        <Kpi label="Sans GPS ⚠️" value={sansGPS}  color="amber"  />
      </div>

      {/* ── Alerte si chantiers sans GPS ── */}
      {sansGPS > 0 && (
        <div style={{
          background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8,
          padding: '8px 14px', fontSize: 12, color: '#92400e', flexShrink: 0,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          ⚠️ <strong>{sansGPS} chantier{sansGPS > 1 ? 's' : ''}</strong> sans coordonnées GPS —
          le trajet ne s'affichera pas sur l'app mobile livreur.
          Cliquez sur <strong>📍 GPS</strong> pour les ajouter rapidement.
        </div>
      )}

      {/* ── Filtres ── */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher par nom, code, localisation…"
          style={{
            flex: 1, border: '1px solid #d1fae5', borderRadius: 8,
            padding: '7px 12px', fontSize: 13, outline: 'none', background: '#f9fafb',
          }}
        />
        <select
          value={filterStatut}
          onChange={e => setFilterStatut(e.target.value)}
          style={{
            border: '1px solid #d1fae5', borderRadius: 8,
            padding: '7px 12px', fontSize: 13, background: '#f9fafb', cursor: 'pointer',
          }}
        >
          <option value="tous">Tous les statuts</option>
          <option value="en_cours">En cours</option>
          <option value="termine">Terminé</option>
          <option value="suspendu">Suspendu</option>
        </select>
      </div>

      {/* ── Tableau ── */}
      <div style={{
        flex: 1, overflow: 'auto',
        border: '1px solid #d1fae5', borderRadius: 12, background: '#fff',
      }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
            Chargement…
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: 13 }}>
            Aucun chantier trouvé.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f0fdf4', position: 'sticky', top: 0 }}>
                {['Code', 'Nom', 'Localisation', 'GPS', 'Date début', 'Date fin', 'Statut', 'Actions'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '10px 14px',
                    fontSize: 11, fontWeight: 700, color: '#6b7280',
                    textTransform: 'uppercase', letterSpacing: '.06em',
                    borderBottom: '1px solid #d1fae5',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <tr key={c.id} style={{ background: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                  <td style={{ padding: '9px 14px', fontWeight: 700, color: '#1d4ed8', borderBottom: '1px solid #f0fdf4' }}>{c.code}</td>
                  <td style={{ padding: '9px 14px', color: '#111827', borderBottom: '1px solid #f0fdf4' }}>{c.nom}</td>
                  <td style={{ padding: '9px 14px', color: '#6b7280', borderBottom: '1px solid #f0fdf4' }}>{c.localisation ?? '—'}</td>
                  <td style={{ padding: '9px 14px', borderBottom: '1px solid #f0fdf4' }}>
                    {c.latitude && c.longitude
                      ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=15/${c.latitude}/${c.longitude}`}
                          target="_blank" rel="noreferrer"
                          style={{ fontSize: 11, color: '#15803d', fontWeight: 600, textDecoration: 'none' }}
                        >
                          📍 {parseFloat(c.latitude).toFixed(4)}, {parseFloat(c.longitude).toFixed(4)}
                        </a>
                      )
                      : (
                        <button
                          onClick={() => setGpsModal(c)}
                          style={{
                            fontSize: 11, color: '#d97706', fontWeight: 600,
                            background: '#fffbeb', border: '1px solid #fde68a',
                            borderRadius: 6, padding: '2px 8px', cursor: 'pointer',
                          }}
                        >
                          ⚠️ Ajouter GPS
                        </button>
                      )
                    }
                  </td>
                  <td style={{ padding: '9px 14px', color: '#6b7280', borderBottom: '1px solid #f0fdf4' }}>{c.date_debut ?? '—'}</td>
                  <td style={{ padding: '9px 14px', color: '#6b7280', borderBottom: '1px solid #f0fdf4' }}>{c.date_fin ?? '—'}</td>
                  <td style={{ padding: '9px 14px', borderBottom: '1px solid #f0fdf4' }}><Badge statut={c.statut} /></td>
                  <td style={{ padding: '9px 14px', borderBottom: '1px solid #f0fdf4' }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        onClick={() => setModal(c)}
                        style={{
                          padding: '4px 10px', borderRadius: 6, border: '1px solid #bfdbfe',
                          background: '#eff6ff', color: '#1d4ed8',
                          fontSize: 11, fontWeight: 600, cursor: 'pointer',
                        }}
                      >✏️ Modifier</button>
                      {(!c.latitude || !c.longitude) && (
                        <button
                          onClick={() => setGpsModal(c)}
                          style={{
                            padding: '4px 10px', borderRadius: 6, border: '1px solid #fde68a',
                            background: '#fffbeb', color: '#92400e',
                            fontSize: 11, fontWeight: 600, cursor: 'pointer',
                          }}
                        >📍 GPS</button>
                      )}
                      <button
                        onClick={() => setToDelete(c)}
                        style={{
                          padding: '4px 10px', borderRadius: 6, border: '1px solid #fca5a5',
                          background: '#fef2f2', color: '#b91c1c',
                          fontSize: 11, fontWeight: 600, cursor: 'pointer',
                        }}
                      >🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Modals ── */}
      {modal === 'create' && (
        <Modal initial={null} onClose={() => setModal(null)} onSaved={() => { setModal(null); load() }} />
      )}
      {modal && modal !== 'create' && (
        <Modal initial={modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load() }} />
      )}
      {toDelete && (
        <ConfirmDelete chantier={toDelete} onClose={() => setToDelete(null)} onDeleted={() => { setToDelete(null); load() }} />
      )}
      {gpsModal && (
        <ModalGPSRapide chantier={gpsModal} onClose={() => setGpsModal(null)} onSaved={() => { setGpsModal(null); load() }} />
      )}
    </div>
  )
}