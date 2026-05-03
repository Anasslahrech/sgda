import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const ROLE_ROUTES = {
  admin:       '/admin/dashboard',
  acheteur:    '/acheteur/dashboard',
  responsable: '/responsable/dashboard',
  magasinier:  '/magasinier/dashboard',
  comptable:   '/comptable/dashboard',
}

const TEST_ACCOUNTS = [
  { email: 'admin@sgda.com',       role: 'Admin',       color: 'bg-purple-100 text-purple-700' },
  { email: 'acheteur@sgda.com',    role: 'Acheteur',    color: 'bg-blue-100 text-blue-700' },
  { email: 'responsable@sgda.com', role: 'Responsable', color: 'bg-green-100 text-green-700' },
  { email: 'magasinier@sgda.com',  role: 'Magasinier',  color: 'bg-amber-100 text-amber-700' },
  { email: 'comptable@sgda.com',   role: 'Comptable',   color: 'bg-red-100 text-red-700' },
]

export default function Login() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const { login }  = useAuthStore()
  const navigate   = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await login(email, password)
      const role = data.user.roles[0]
      navigate(ROLE_ROUTES[role] || '/login')
    } catch (err) {
      setError(err.response?.data?.message || 'Email ou mot de passe incorrect')
    } finally {
      setLoading(false)
    }
  }

  const fill = (em) => { setEmail(em); setPassword('password123') }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <span className="text-white text-lg font-bold">SG</span>
          </div>
          <h1 className="text-xl font-semibold text-gray-900">SGDA</h1>
          <p className="text-sm text-gray-500 mt-1">Système de Gestion des Achats</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-7 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 mb-5">Connexion</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="input-base"
                placeholder="votre@email.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Mot de passe</label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="input-base"
                required
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full btn-primary py-2.5 mt-1"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Connexion...
                </span>
              ) : 'Se connecter'}
            </button>
          </form>

          {/* Quick login */}
          <div className="mt-6 pt-5 border-t border-gray-100">
  <p className="text-xs text-gray-400 mb-3">Comptes de test</p>
  <div className="flex flex-col gap-1.5">
    {TEST_ACCOUNTS.map(a => (
      <button
        key={a.email}
        type="button"
        onClick={() => fill(a.email)}
        className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors group"
      >
        <span className="text-xs text-gray-500 group-hover:text-gray-700">{a.email}</span>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${a.color}`}>
          {a.role}
        </span>
      </button>
    ))}
  </div>
</div>
         
        </div>
      </div>
    </div>
  )
}