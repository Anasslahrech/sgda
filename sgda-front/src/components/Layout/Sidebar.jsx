import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const MENUS = {
  admin: [
    { to: '/admin/dashboard', label: 'Tableau de bord', icon: '📊' },
    { to: '/admin/users',     label: 'Utilisateurs',    icon: '👥' },
    { to: '/admin/roles',     label: 'Rôles',           icon: '🔐' },
    { to: '/admin/audit',     label: 'Journal d\'audit', icon: '📜' },
  ],
  acheteur: [
    { to: '/acheteur/dashboard',     label: 'Tableau de bord',  icon: '📊' },
    { to: '/acheteur/demandes',      label: "Demandes d'achat", icon: '📋' },
    { to: '/acheteur/bons-commande', label: 'Bons de commande', icon: '📦' },
    { to: '/acheteur/paiements',     label: 'Paiements',        icon: '💳' },
  ],
  responsable: [
    { to: '/responsable/dashboard',  label: 'Tableau de bord', icon: '📊' },
    { to: '/responsable/validation', label: 'Validation',      icon: '✅' },
    { to: '/responsable/paiements',  label: 'Approbations',    icon: '💰' },
    { to: '/responsable/livraisons', label: 'Livraisons',      icon: '🚚' },
  ],
  magasinier: [
    { to: '/magasinier/dashboard', label: 'Tableau de bord', icon: '📊' },
    { to: '/magasinier/reception', label: 'Réception BL',    icon: '📬' },
  ],
  comptable: [
    { to: '/comptable/dashboard', label: 'Tableau de bord', icon: '📊' },
    { to: '/comptable/factures',  label: 'Factures',        icon: '🧾' },
    { to: '/comptable/cheques',   label: 'Chèques',         icon: '📑' },
    { to: '/comptable/paiements', label: 'Paiements',       icon: '💰' },
  ],
}

const ROLE_LABELS = {
  admin:       'Administrateur',
  acheteur:    'Acheteur',
  responsable: 'Responsable',
  magasinier:  'Magasinier',
  comptable:   'Comptable',
}

const SECTION_LABELS = {
  admin:       'Administration',
  acheteur:    'Achats',
  responsable: 'Responsable',
  magasinier:  'Magasin',
  comptable:   'Comptabilité',
}

export default function Sidebar() {
  const { user, roles, logout } = useAuthStore()
  const role  = roles?.[0]
  const menu  = MENUS[role] || []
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
        <div className="sidebar-logo-icon">
          <span>SG</span>
        </div>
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

      {/* ── Action buttons ── */}
      <div className="sidebar-actions">
        <button className="sidebar-btn-green">
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Nouveau dossier
        </button>
        <button className="sidebar-btn-red">
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Signaler
        </button>
      </div>

      {/* ── Logout ── */}
      <div className="sidebar-footer">
        <button onClick={logout} className="sidebar-logout-btn">
          <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Déconnexion
        </button>
      </div>
    </aside>
  )
}