import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function RoleGuard({ roles }) {
  const { user, roles: userRoles } = useAuthStore()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.some(r => userRoles.includes(r))) return <Navigate to="/unauthorized" replace />
  return <Outlet />
}