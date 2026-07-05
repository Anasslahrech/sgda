// src/components/BudgetEstimatorML.js
import { useState } from "react"
import {
  View, Text, TouchableOpacity, ActivityIndicator, StyleSheet
} from "react-native"
import api from "../services/api"

const CATEGORIES = [
  "Matériaux", "Équipements", "Outillage", "Transport", "Services"
]

export default function BudgetEstimatorML({ lignes = [], chantier = null, onUtiliser }) {
  const [estimation, setEstimation] = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const [expanded,   setExpanded]   = useState(false)

  const premiereLigne = lignes?.[0] ?? {}

  const estimer = async () => {
    if (!chantier) {
      setError("Sélectionnez d'abord un chantier.")
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await api.post("/ml/budget/predire", {
        type_chantier:     "Résidentiel",
        ville_chantier:    chantier?.localisation ?? "Casablanca",
        ville_fournisseur: "Casablanca",
        categorie_article: "Matériaux",
        quantite:          parseFloat(premiereLigne?.quantite)     || 1,
        prix_unitaire:     parseFloat(premiereLigne?.prix_unitaire) || 0,
        duree_jours:       30,
        nb_articles:       lignes?.length || 1,
        superficie_m2:     100,
      })
      setEstimation(res.data)
      setExpanded(true)
    } catch (e) {
      setError("Service ML indisponible")
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Text style={s.icon}>🤖</Text>
          <View>
            <Text style={s.title}>Estimation Budget ML</Text>
            <Text style={s.subtitle}>IA · NLP · Distance · Niveau de vie</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[s.btn, (!chantier || loading) && s.btnDisabled]}
          onPress={estimer}
          disabled={!chantier || loading}
        >
          {loading
            ? <ActivityIndicator color="#7c3aed" size="small" />
            : <Text style={s.btnTxt}>✨ Estimer</Text>
          }
        </TouchableOpacity>
      </View>

      {/* Hint si pas de chantier */}
      {!chantier && (
        <View style={s.hint}>
          <Text style={s.hintTxt}>⚠️ Sélectionnez d'abord un <Text style={s.hintBold}>chantier</Text>.</Text>
        </View>
      )}

      {/* Erreur */}
      {error && (
        <Text style={s.errorTxt}>{error}</Text>
      )}

      {/* Résultat */}
      {estimation?.ok && expanded && (
        <View style={s.result}>
          <View style={s.cards}>
            {/* Min */}
            <View style={s.cardMin}>
              <Text style={s.cardLabel}>Minimum</Text>
              <Text style={s.cardValGreen}>
                {estimation.budget_min.toLocaleString("fr-MA")} MAD
              </Text>
            </View>

            {/* Estimé */}
            <View style={s.cardMain}>
              <Text style={s.cardLabelWhite}>Estimé</Text>
              <Text style={s.cardValWhite}>
                {estimation.budget_estime.toLocaleString("fr-MA")} MAD
              </Text>
            </View>

            {/* Max */}
            <View style={s.cardMax}>
              <Text style={s.cardLabel}>Maximum</Text>
              <Text style={s.cardValOrange}>
                {estimation.budget_max.toLocaleString("fr-MA")} MAD
              </Text>
            </View>
          </View>

          {/* Détails */}
          <View style={s.details}>
            <Text style={s.detailTxt}>
              📏 Distance : {estimation.detail?.distance_km?.toFixed(0)} km
            </Text>
            <Text style={s.detailTxt}>
              🚚 Transport : {estimation.detail?.cout_transport?.toLocaleString("fr-MA")} MAD
            </Text>
            <Text style={s.detailTxt}>
              👷 Main d'œuvre : {estimation.detail?.cout_mo_region?.toLocaleString("fr-MA")} MAD/j
            </Text>
          </View>

          <Text style={s.modeleTxt}>
            Modèle : {estimation.modele} · R² = {estimation.r2_score}
          </Text>

          {/* Bouton utiliser */}
          {onUtiliser && (
            <TouchableOpacity
              style={s.btnUtiliser}
              onPress={() => onUtiliser(estimation.budget_estime)}
            >
              <Text style={s.btnUtiliserTxt}>
                ↑ Utiliser {estimation.budget_estime.toLocaleString("fr-MA")} MAD
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  container:      { backgroundColor: "#f5f3ff", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "#ddd6fe", marginTop: 8 },
  header:         { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerLeft:     { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  icon:           { fontSize: 24 },
  title:          { fontSize: 13, fontWeight: "800", color: "#5b21b6" },
  subtitle:       { fontSize: 10, color: "#7c3aed", marginTop: 1 },
  btn:            { backgroundColor: "#ede9fe", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: "#c4b5fd" },
  btnDisabled:    { opacity: 0.5 },
  btnTxt:         { fontSize: 12, color: "#7c3aed", fontWeight: "700" },
  hint:           { marginTop: 8, backgroundColor: "#fefce8", borderRadius: 8, padding: 8 },
  hintTxt:        { fontSize: 12, color: "#92400e" },
  hintBold:       { fontWeight: "800", color: "#d97706" },
  errorTxt:       { fontSize: 12, color: "#b91c1c", marginTop: 6 },
  result:         { marginTop: 12 },
  cards:          { flexDirection: "row", gap: 8, marginBottom: 10 },
  cardMin:        { flex: 1, backgroundColor: "#fff", borderRadius: 10, padding: 10, alignItems: "center", elevation: 1 },
  cardMain:       { flex: 1, backgroundColor: "#7c3aed", borderRadius: 10, padding: 10, alignItems: "center", elevation: 2 },
  cardMax:        { flex: 1, backgroundColor: "#fff", borderRadius: 10, padding: 10, alignItems: "center", elevation: 1 },
  cardLabel:      { fontSize: 10, color: "#6b7280", marginBottom: 4 },
  cardLabelWhite: { fontSize: 10, color: "#ddd6fe", marginBottom: 4 },
  cardValGreen:   { fontSize: 12, fontWeight: "800", color: "#15803d" },
  cardValWhite:   { fontSize: 12, fontWeight: "800", color: "#fff" },
  cardValOrange:  { fontSize: 12, fontWeight: "800", color: "#d97706" },
  details:        { backgroundColor: "#fff", borderRadius: 10, padding: 10, gap: 4, marginBottom: 8 },
  detailTxt:      { fontSize: 11, color: "#374151" },
  modeleTxt:      { fontSize: 10, color: "#9ca3af", textAlign: "center", marginBottom: 8 },
  btnUtiliser:    { backgroundColor: "#7c3aed", borderRadius: 10, padding: 12, alignItems: "center" },
  btnUtiliserTxt: { fontSize: 13, color: "#fff", fontWeight: "800" },
})