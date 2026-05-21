import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import RoleGuard from './RoleGuard'
import AppLayout from '../components/Layout/AppLayout'
import Login     from '../pages/auth/Login'

import AdminDashboard    from '../pages/admin/Dashboard'
import AdminUsers        from '../pages/admin/Users'
import AdminRoles        from '../pages/admin/Roles'
import AdminAudit        from '../pages/admin/Audit'
import AdminFournisseurs from '../pages/admin/Fournisseurs'
import AdminChantiers    from '../pages/admin/Chantiers'
import AdminAlertes      from '../pages/admin/Alertes'      // ✅ AJOUTÉ

import ChefDashboard   from '../pages/chef_chantier/Dashboard'
import ChefDemandes    from '../pages/chef_chantier/Demandes'
import ChefBonCommande from '../pages/chef_chantier/BonCommande'
import ChefPaiements   from '../pages/chef_chantier/Paiements'
import ChefValidation  from '../pages/chef_chantier/Validation'
import ChefLivraisons  from '../pages/chef_chantier/Livraisons'

import MagasinierDashboard    from '../pages/magasinier/Dashboard'
import MagasinierReception    from '../pages/magasinier/Reception'
import MagasinierBonsCommande from '../pages/magasinier/BonsCommande'
import BonsSortie             from '../pages/magasinier/BonsSortie'

import ComptableDashboard from '../pages/comptable/Dashboard'
import ComptableFactures  from '../pages/comptable/Factures'
import ComptableCheques   from '../pages/comptable/Cheques'
import ComptablePaiements from '../pages/comptable/Paiements'

function Unauthorized() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3">
      <p className="text-6xl font-bold text-gray-100">403</p>
      <p className="text-sm text-gray-400">Accès non autorisé</p>
      <a href="/login" className="text-sm text-blue-600 hover:underline">
        Retour à la connexion
      </a>
    </div>
  )
}

export default function AppRouter() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/login"        element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* ── ADMIN ── */}
        <Route element={<RoleGuard roles={['admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/admin/dashboard"    element={<AdminDashboard />} />
            <Route path="/admin/users"        element={<AdminUsers />} />
            <Route path="/admin/roles"        element={<AdminRoles />} />
            <Route path="/admin/audit"        element={<AdminAudit />} />
            <Route path="/admin/fournisseurs" element={<AdminFournisseurs />} />
            <Route path="/admin/chantiers"    element={<AdminChantiers />} />
            <Route path="/admin/alertes"      element={<AdminAlertes />} />  {/* ✅ AJOUTÉ */}
          </Route>
        </Route>

        {/* ── CHEF CHANTIER ── */}
        <Route element={<RoleGuard roles={['chef_chantier', 'admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/chef-chantier/dashboard"     element={<ChefDashboard />} />
            <Route path="/chef-chantier/demandes"      element={<ChefDemandes />} />
            <Route path="/chef-chantier/bons-commande" element={<ChefBonCommande />} />
            <Route path="/chef-chantier/paiements"     element={<ChefPaiements />} />
            <Route path="/chef-chantier/validation"    element={<ChefValidation />} />
            <Route path="/chef-chantier/livraisons"    element={<ChefLivraisons />} />
          </Route>
        </Route>

        {/* ── MAGASINIER ── */}
        <Route element={<RoleGuard roles={['magasinier', 'admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/magasinier/dashboard"     element={<MagasinierDashboard />} />
            <Route path="/magasinier/reception"     element={<MagasinierReception />} />
            <Route path="/magasinier/bons-sortie"   element={<BonsSortie />} />
            <Route path="/magasinier/bons-commande" element={<MagasinierBonsCommande />} />
          </Route>
        </Route>

        {/* ── COMPTABLE ── */}
        <Route element={<RoleGuard roles={['comptable', 'admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/comptable/dashboard" element={<ComptableDashboard />} />
            <Route path="/comptable/factures"  element={<ComptableFactures />} />
            <Route path="/comptable/cheques"   element={<ComptableCheques />} />
            <Route path="/comptable/paiements" element={<ComptablePaiements />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}