import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import RoleGuard  from './RoleGuard'
import AppLayout  from '../components/Layout/AppLayout'
import Login      from '../pages/auth/Login'

import AdminDashboard    from '../pages/admin/Dashboard'
import AdminUsers        from '../pages/admin/Users'
import AdminRoles        from '../pages/admin/Roles'
import AdminAudit        from '../pages/admin/Audit'

import AcheteurDashboard   from '../pages/acheteur/Dashboard'
import AcheteurDemandes    from '../pages/acheteur/Demandes'
import AcheteurBonCommande from '../pages/acheteur/BonCommande'
import AcheteurPaiements   from '../pages/acheteur/Paiements'

import ResponsableDashboard  from '../pages/responsable/Dashboard'
import ResponsableValidation from '../pages/responsable/Validation'
import ResponsablePaiements  from '../pages/responsable/Paiements'
import ResponsableLivraisons from '../pages/responsable/Livraisons'

import MagasinierDashboard from '../pages/magasinier/Dashboard'
import MagasinierReception from '../pages/magasinier/Reception'

import ComptableDashboard from '../pages/comptable/Dashboard'
import ComptableFactures  from '../pages/comptable/Factures'
import ComptableCheques   from '../pages/comptable/Cheques'
import ComptablePaiements from '../pages/comptable/Paiements'

function Unauthorized() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3">
      <p className="text-6xl font-bold text-gray-100">403</p>
      <p className="text-sm text-gray-400">Accès non autorisé</p>
      <a href="/login" className="text-sm text-blue-600 hover:underline">Retour à la connexion</a>
    </div>
  )
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"        element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        <Route element={<RoleGuard roles={['admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users"     element={<AdminUsers />} />
            <Route path="/admin/roles"     element={<AdminRoles />} />
            <Route path="/admin/audit"     element={<AdminAudit />} />
          </Route>
        </Route>

        <Route element={<RoleGuard roles={['acheteur','admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/acheteur/dashboard"     element={<AcheteurDashboard />} />
            <Route path="/acheteur/demandes"      element={<AcheteurDemandes />} />
            <Route path="/acheteur/bons-commande" element={<AcheteurBonCommande />} />
            <Route path="/acheteur/paiements"     element={<AcheteurPaiements />} />
          </Route>
        </Route>

        <Route element={<RoleGuard roles={['responsable','admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/responsable/dashboard"  element={<ResponsableDashboard />} />
            <Route path="/responsable/validation" element={<ResponsableValidation />} />
            <Route path="/responsable/paiements"  element={<ResponsablePaiements />} />
            <Route path="/responsable/livraisons" element={<ResponsableLivraisons />} />
          </Route>
        </Route>

        <Route element={<RoleGuard roles={['magasinier','admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/magasinier/dashboard" element={<MagasinierDashboard />} />
            <Route path="/magasinier/reception" element={<MagasinierReception />} />
          </Route>
        </Route>

        <Route element={<RoleGuard roles={['comptable','admin']} />}>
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