// src/components/Layout/Header.jsx
import { useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { NotificationBell } from '../Notifications'

const TITLES = {
  '/admin/dashboard':        { title: 'Tableau de bord',    sub: 'Vue globale du système' },
  '/admin/users':            { title: 'Utilisateurs',        sub: 'Gérer les comptes' },
  '/admin/roles':            { title: 'Rôles & permissions', sub: 'Contrôle d\'accès' },
  '/acheteur/dashboard':     { title: 'Tableau de bord',    sub: 'Mes activités' },
  '/acheteur/demandes':      { title: "Demandes d'achat",   sub: 'Créer et suivre vos demandes' },
  '/acheteur/bons-commande': { title: 'Bons de commande',   sub: 'Gérer les commandes fournisseurs' },
  '/acheteur/paiements':     { title: 'Paiements',           sub: 'Soumettre des paiements' },
  '/responsable/dashboard':  { title: 'Tableau de bord',    sub: 'Demandes en attente' },
  '/responsable/validation': { title: 'Validation',          sub: 'Demandes à traiter' },
  '/responsable/paiements':  { title: 'Approbations',        sub: 'Paiements en attente' },
  '/responsable/livraisons': { title: 'Livraisons',          sub: 'Déblocage des bons' },
  '/magasinier/dashboard':   { title: 'Tableau de bord',    sub: 'État du stock' },
  '/magasinier/reception':   { title: 'Réception BL',        sub: 'Gérer les livraisons' },
  '/comptable/dashboard':    { title: 'Tableau de bord',    sub: 'Situation financière' },
  '/comptable/factures':     { title: 'Factures',            sub: 'Gestion des factures' },
  '/comptable/cheques':      { title: 'Chèques',             sub: 'Encaissement des chèques' },
  '/comptable/paiements':    { title: 'Paiements',           sub: 'Suivi des paiements' },
}

export default function Header() {
  const location = useLocation()
  const { user } = useAuthStore()
  const info     = TITLES[location.pathname] || { title: 'SGDA', sub: '' }

  return (
    <header style={{
      height: 56, background: '#fff', borderBottom: '1px solid #f1f5f9',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 1.5rem', flexShrink: 0,
    }}>
      <div>
        <p style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', margin: 0, letterSpacing: '-.02em' }}>
          {info.title}
        </p>
        <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>
          {info.sub}
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 11, color: '#cbd5e1' }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>

        {/* Cloche notifications */}
        <NotificationBell />

        {/* Avatar */}
        <div style={{
          width: 34, height: 34, borderRadius: 10,
          background: 'linear-gradient(135deg,#2563eb,#7c3aed)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'default',
          boxShadow: '0 2px 8px rgba(37,99,235,.3)',
        }} title={user?.name}>
          {user?.name?.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  )
}