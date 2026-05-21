export default function AdminRoles() {
  const roles = [
    {
      name: 'admin', label: 'Administrateur', color: 'purple',
      desc: 'Accès complet au système',
      perms: ['Gérer tous les utilisateurs', 'Assigner les rôles', 'Voir tous les tableaux de bord', 'Accéder à tous les modules'],
    },
    {
      name: 'chef_chantier', label: 'Chef chantier', color: 'green',
      desc: 'Création et suivi des demandes',
      perms: ["Créer des demandes d'achat", 'Soumettre des demandes', 'Suivre l\'état des bons de commande', 'Recevoir les notifications'],
    },
    {
      name: 'responsable', label: 'Responsable', color: 'blue',
      desc: 'Validation et approbation',
      perms: ['Valider/rejeter les demandes', 'Approuver les paiements', 'Débloquer les bons de livraison'],
    },
    {
      name: 'magasinier', label: 'Magasinier', color: 'amber',
      desc: 'Gestion du stock et réception',
      perms: ['Voir les bons de livraison', 'Réceptionner les livraisons', 'Enregistrer les observations'],
    },
    {
      name: 'comptable', label: 'Comptable', color: 'red',
      desc: 'Gestion financière',
      perms: ['Gérer les factures', 'Gérer les chèques', 'Encaisser les chèques', 'Suivre les paiements'],
    },
  ]

  const C = {
    purple: { bg: '#f5f3ff', border: '#ddd6fe', accent: '#7c3aed', light: '#ede9fe', text: '#6d28d9' },
    green:  { bg: '#f0fdf4', border: '#bbf7d0', accent: '#16a34a', light: '#dcfce7', text: '#15803d' },
    blue:   { bg: '#eff6ff', border: '#bfdbfe', accent: '#2563eb', light: '#dbeafe', text: '#1d4ed8' },
    amber:  { bg: '#fffbeb', border: '#fde68a', accent: '#d97706', light: '#fef3c7', text: '#92400e' },
    red:    { bg: '#fef2f2', border: '#fecaca', accent: '#dc2626', light: '#fee2e2', text: '#b91c1c' },
  }

  const ICONS = {
    purple: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
    green:  'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    blue:   'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
    amber:  'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    red:    'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M12 7v4m6 0a9 9 0 11-18 0 9 9 0 0118 0z',
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>

      {/* En-tête */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-.03em' }}>Rôles & permissions</h1>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>5 rôles configurés dans le système</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', background: 'var(--green-pale)', border: '1px solid var(--border-mid)', borderRadius: 8 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--green-darker)' }}>Lecture seule — géré par Spatie</span>
        </div>
      </div>

      {/* Grille 2 colonnes haut + 3 colonnes bas */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 10, overflow: 'hidden' }}>

        {roles.slice(0, 2).map((r, i) => <RoleCard key={r.name} r={r} c={C[r.color]} icon={ICONS[r.color]} style={{ gridColumn: i + 1 }} />)}

        {/* Ligne 2 : 3 cartes */}
        <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          {roles.slice(2).map(r => <RoleCard key={r.name} r={r} c={C[r.color]} icon={ICONS[r.color]} />)}
        </div>

      </div>
    </div>
  )
}

function RoleCard({ r, c, icon, style = {} }) {
  return (
    <div style={{
      background: c.bg,
      border: `1px solid ${c.border}`,
      borderRadius: 12,
      padding: '14px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      overflow: 'hidden',
      ...style,
    }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9,
          background: c.light,
          border: `1px solid ${c.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c.accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={icon} />
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: c.text, letterSpacing: '-.02em' }}>{r.label}</p>
          <p style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 1 }}>{r.desc}</p>
        </div>
        <span style={{
          fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em',
          padding: '3px 8px', borderRadius: 99,
          background: c.light, color: c.text, border: `1px solid ${c.border}`,
          flexShrink: 0,
        }}>{r.name}</span>
      </div>

      {/* Séparateur */}
      <div style={{ height: 1, background: c.border }} />

      {/* Permissions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
        {r.perms.map(p => (
          <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ width: 5, height: 5, borderRadius: '50%', background: c.accent, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: 'var(--text-2)', lineHeight: 1.3 }}>{p}</span>
          </div>
        ))}
      </div>

    </div>
  )
}