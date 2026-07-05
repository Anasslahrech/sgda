import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const MENUS = {
  admin: [
    { to: '/admin/dashboard',    label: 'Tableau de bord', icon: '📊' },
    { to: '/admin/users',        label: 'Utilisateurs',    icon: '👥' },
    { to: '/admin/roles',        label: 'Rôles',           icon: '🔐' },
    { to: '/admin/audit',        label: "Journal d'audit", icon: '📜' },
    { to: '/admin/fournisseurs', label: 'Fournisseurs',    icon: '🏭' },
    { to: '/admin/chantiers',    label: 'Chantiers',       icon: '🏗️' },
    { to: '/admin/alertes',      label: 'Alertes',         icon: '🔔' },
  ],
  chef_chantier: [
    { to: '/chef-chantier/dashboard',     label: 'Tableau de bord',  icon: '📊' },
    { to: '/chef-chantier/chantiers',     label: 'Mes chantiers',    icon: '🏗️' }, 
    { to: '/chef-chantier/demandes',      label: "Brouillons", icon: '📋' },
  
    { to: '/chef-chantier/livraisons',    label: 'Livraisons',       icon: '🚚' },
    { to: '/chef-chantier/alertes',       label: 'Alertes',          icon: '🔔' },
  ],
  magasinier: [
  { to: '/magasinier/dashboard',     label: 'Tableau de bord',  icon: '📊' },
  { to: '/magasinier/bons-commande', label: 'Bons Commandes', icon: '📦' },
  { to: '/magasinier/reception',     label: 'Réception BL',     icon: '📬' },
  { to: '/magasinier/bons-sortie',   label: 'Bons de sortie',   icon: '📤' },
  { to: '/magasinier/alertes',       label: 'Alertes',          icon: '🔔' },
],
  comptable: [
  { to: '/comptable/dashboard', label: 'Tableau de bord', icon: '📊' },
  { to: '/comptable/bons-commande', label: 'Bons de commande', icon: '📦' },
  { to: '/comptable/factures', label: 'Factures', icon: '🧾' },
  { to: '/comptable/cheques', label: 'Chèques', icon: '📑' },
  { to: '/comptable/historique-paiements', label: 'Paiements', icon: '💰' },
  { to: '/comptable/alertes', label: 'Alertes', icon: '🔔' },
]
}

const ROLE_LABELS = {
  admin:         'Administrateur',
  chef_chantier: 'Chef de Chantier',
  magasinier:    'Magasinier',
  comptable:     'Comptable',
}

const SECTION_LABELS = {
  admin:         'Administration',
  chef_chantier: 'Chantier & Achats',
  magasinier:    'Magasin',
  comptable:     'Comptabilité',
}

export default function Sidebar() {
  const { user, roles, logout } = useAuthStore()
  const role     = roles?.[0]
  const menu     = MENUS[role] || []
  const initials = user?.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U'

  return (
    <aside className="sidebar-shell">

      {/* ── Logo ── */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon"><span>SG</span></div>
        <div>
          <p className="sidebar-logo-name">SGDA</p>
          <p className="sidebar-logo-sub">Gestion des achats</p>
        </div>
      </div>

      {/* ── User block ── */}
      <div className="sidebar-user">
        <div className="sidebar-avatar">{initials}</div>
        <div className="sidebar-user-info">
          <p className="sidebar-user-name">{user?.name || 'Utilisateur'}</p>
          <p className="sidebar-user-role">{ROLE_LABELS[role] || role}</p>
        </div>
        <span className="sidebar-online-dot" />
      </div>

      {/* ── Nav ── */}
      <nav className="sidebar-nav">
        {menu.length > 0 && (
          <p className="sidebar-section-title">{SECTION_LABELS[role] || 'Navigation'}</p>
        )}
        {menu.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              isActive ? 'sidebar-link sidebar-link--active' : 'sidebar-link'
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="sidebar-active-bar" />}
                <span className="sidebar-link-icon">{item.icon}</span>
                <span className="sidebar-link-label">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── Logout ── */}
      <div className="sidebar-footer">
        <button onClick={logout} className="sidebar-logout-btn">
          <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Déconnexion
        </button>
      </div>
    </aside>
  )
}