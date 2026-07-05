// components/BudgetEstimator.jsx
import { useState } from "react"
import api from "../services/api"

export default function BudgetEstimator({ formData, chantier }) {
  const [estimation, setEstimation] = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)

  const estimer = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post("/ml/budget/predire", {
        type_chantier     : chantier?.type          ?? "Résidentiel",
        region            : chantier?.region         ?? "Casablanca",
        categorie_article : formData?.categorie      ?? "Matériaux",
        quantite          : formData?.quantite        ?? 1,
        prix_unitaire     : formData?.prix_unitaire   ?? 0,
        duree_jours       : chantier?.duree_jours     ?? 30,
        nb_articles       : formData?.nb_articles     ?? 1,
        superficie_m2     : chantier?.superficie_m2   ?? 100,
      })
      setEstimation(res.data)
    } catch (e) {
      setError("Service ML indisponible")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-4 p-4 border border-blue-200 rounded-xl bg-blue-50">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-blue-800 text-sm">🤖 Estimation Budget ML</h3>
        <button
          onClick={estimer}
          disabled={loading}
          className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Calcul en cours..." : "✨ Estimer le budget"}
        </button>
      </div>

      {error && (
        <p className="text-red-500 text-xs">{error}</p>
      )}

      {estimation?.ok && (
        <div className="grid grid-cols-3 gap-3 mt-2">
          <div className="bg-white rounded-lg p-3 text-center shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Minimum</p>
            <p className="font-bold text-green-600 text-sm">
              {estimation.budget_min.toLocaleString()} MAD
            </p>
          </div>
          <div className="bg-blue-600 rounded-lg p-3 text-center shadow-sm">
            <p className="text-xs text-blue-100 mb-1">Estimé</p>
            <p className="font-bold text-white text-sm">
              {estimation.budget_estime.toLocaleString()} MAD
            </p>
          </div>
          <div className="bg-white rounded-lg p-3 text-center shadow-sm">
            <p className="text-xs text-gray-500 mb-1">Maximum</p>
            <p className="font-bold text-orange-600 text-sm">
              {estimation.budget_max.toLocaleString()} MAD
            </p>
          </div>
          <div className="col-span-3 text-center">
            <p className="text-xs text-gray-400">
              Modèle : {estimation.modele} · R² = {estimation.r2_score}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}