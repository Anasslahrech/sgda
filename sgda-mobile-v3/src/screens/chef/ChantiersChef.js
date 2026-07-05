// C:\xampp\htdocs\PFEA\sgda-mobile-v3\src\screens\chef\ChantiersChef.js
import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
  TextInput
} from "react-native"
import api from "../../services/api"

const STATUT_CONFIG = {
  en_cours:  { label: "En cours",  color: "#15803d", bg: "#f0fdf4", icon: "🏗️" },
  suspendu:  { label: "Suspendu",  color: "#d97706", bg: "#fffbeb", icon: "⏸️" },
  termine:   { label: "Terminé",   color: "#6b7280", bg: "#f3f4f6", icon: "✅" },
}

function StatutBadge({ statut }) {
  const cfg = STATUT_CONFIG[statut] ?? { label: statut, color: "#6b7280", bg: "#f3f4f6" }
  return (
    <View style={[s.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[s.badgeTxt, { color: cfg.color }]}>{cfg.icon} {cfg.label}</Text>
    </View>
  )
}

function ChantierCard({ item }) {
  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardNom}>{item.nom}</Text>
          <Text style={s.cardCode}>{item.code}</Text>
        </View>
        <StatutBadge statut={item.statut} />
      </View>

      {item.localisation ? (
        <View style={s.infoRow}>
          <Text style={s.infoIcon}>📍</Text>
          <Text style={s.infoTxt}>{item.localisation}</Text>
        </View>
      ) : null}

      {(item.latitude && item.longitude) ? (
        <View style={s.infoRow}>
          <Text style={s.infoIcon}>🗺️</Text>
          <Text style={s.infoTxt}>
            {parseFloat(item.latitude).toFixed(4)}, {parseFloat(item.longitude).toFixed(4)}
          </Text>
        </View>
      ) : null}

      <View style={s.cardFooter}>
        {item.date_debut ? (
          <View style={s.dateBox}>
            <Text style={s.dateLabel}>Début</Text>
            <Text style={s.dateVal}>
              {new Date(item.date_debut).toLocaleDateString("fr-MA")}
            </Text>
          </View>
        ) : null}
        {item.date_fin ? (
          <View style={s.dateBox}>
            <Text style={s.dateLabel}>Fin prévue</Text>
            <Text style={s.dateVal}>
              {new Date(item.date_fin).toLocaleDateString("fr-MA")}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}

export default function ChantiersChef() {
  const [chantiers,   setChantiers]   = useState([])
  const [loading,     setLoading]     = useState(true)
  const [refreshing,  setRefreshing]  = useState(false)
  const [search,      setSearch]      = useState("")
  const [filtreStatut, setFiltreStatut] = useState("tous")

  const load = useCallback(async () => {
    try {
      const res  = await api.get("/chantiers")
      const data = Array.isArray(res.data) ? res.data : (res.data?.data ?? [])
      setChantiers(data)
    } catch (e) {
      console.log("Chantiers error:", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const onRefresh = () => { setRefreshing(true); load() }

  const filtres = ["tous", "en_cours", "suspendu", "termine"]

  const filtered = chantiers.filter(c => {
    const matchStatut = filtreStatut === "tous" || c.statut === filtreStatut
    const matchSearch = search.trim() === "" ||
      c.nom?.toLowerCase().includes(search.toLowerCase()) ||
      c.code?.toLowerCase().includes(search.toLowerCase()) ||
      c.localisation?.toLowerCase().includes(search.toLowerCase())
    return matchStatut && matchSearch
  })

  // Stats rapides
  const enCours = chantiers.filter(c => c.statut === "en_cours").length
  const suspendus = chantiers.filter(c => c.statut === "suspendu").length
  const termines  = chantiers.filter(c => c.statut === "termine").length

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#15803d" />
        <Text style={s.loadingTxt}>Chargement…</Text>
      </View>
    )
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Chantiers</Text>
        <Text style={s.subtitle}>{chantiers.length} chantier(s)</Text>
      </View>

      {/* KPIs */}
      <View style={s.kpiRow}>
        <View style={[s.kpi, { backgroundColor: "#f0fdf4" }]}>
          <Text style={s.kpiVal}>{enCours}</Text>
          <Text style={[s.kpiLbl, { color: "#15803d" }]}>En cours</Text>
        </View>
        <View style={[s.kpi, { backgroundColor: "#fffbeb" }]}>
          <Text style={s.kpiVal}>{suspendus}</Text>
          <Text style={[s.kpiLbl, { color: "#d97706" }]}>Suspendus</Text>
        </View>
        <View style={[s.kpi, { backgroundColor: "#f3f4f6" }]}>
          <Text style={s.kpiVal}>{termines}</Text>
          <Text style={[s.kpiLbl, { color: "#6b7280" }]}>Terminés</Text>
        </View>
      </View>

      {/* Recherche */}
      <View style={s.searchBox}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher par nom, code, localisation…"
          placeholderTextColor="#9ca3af"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Text style={s.searchClear}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filtres statut */}
      <View style={s.filtreRow}>
        {filtres.map(f => (
          <TouchableOpacity
            key={f}
            style={[s.filtrePill, filtreStatut === f && s.filtrePillActive]}
            onPress={() => setFiltreStatut(f)}
          >
            <Text style={[s.filtreTxt, filtreStatut === f && s.filtreTxtActive]}>
              {f === "tous" ? "Tous" : STATUT_CONFIG[f]?.label ?? f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={c => String(c.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#15803d"]} tintColor="#15803d" />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🏗️</Text>
            <Text style={s.emptyTxt}>
              {search ? "Aucun résultat pour « " + search + " »" : "Aucun chantier"}
            </Text>
          </View>
        }
        renderItem={({ item }) => <ChantierCard item={item} />}
        contentContainerStyle={{ padding: 12, gap: 10, flexGrow: 1 }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container:       { flex: 1, backgroundColor: "#f9fafb" },
  center:          { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingTxt:      { fontSize: 13, color: "#6b7280" },
  header:          { backgroundColor: "#15803d", padding: 20, paddingTop: 16 },
  title:           { fontSize: 20, fontWeight: "800", color: "#fff" },
  subtitle:        { fontSize: 12, color: "#bbf7d0", marginTop: 2 },
  kpiRow:          { flexDirection: "row", gap: 8, padding: 12, paddingBottom: 4 },
  kpi:             { flex: 1, borderRadius: 12, padding: 12, alignItems: "center" },
  kpiVal:          { fontSize: 22, fontWeight: "800", color: "#111827" },
  kpiLbl:          { fontSize: 10, fontWeight: "700", marginTop: 2 },
  searchBox:       { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", marginHorizontal: 12, marginVertical: 8, borderRadius: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: "#e5e7eb" },
  searchIcon:      { fontSize: 16, marginRight: 8 },
  searchInput:     { flex: 1, fontSize: 14, color: "#111827", paddingVertical: 10 },
  searchClear:     { fontSize: 14, color: "#9ca3af", paddingLeft: 8 },
  filtreRow:       { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingBottom: 8, flexWrap: "wrap" },
  filtrePill:      { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: "#f3f4f6" },
  filtrePillActive:{ backgroundColor: "#15803d" },
  filtreTxt:       { fontSize: 12, color: "#6b7280", fontWeight: "600" },
  filtreTxtActive: { color: "#fff" },
  card:            { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#e5e7eb" },
  cardHeader:      { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  cardNom:         { fontSize: 15, fontWeight: "800", color: "#111827", flex: 1, marginRight: 8 },
  cardCode:        { fontSize: 11, color: "#9ca3af", marginTop: 2, fontWeight: "600" },
  infoRow:         { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  infoIcon:        { fontSize: 13 },
  infoTxt:         { fontSize: 12, color: "#6b7280", flex: 1 },
  cardFooter:      { flexDirection: "row", gap: 16, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: "#f3f4f6" },
  dateBox:         { gap: 2 },
  dateLabel:       { fontSize: 10, color: "#9ca3af", fontWeight: "600" },
  dateVal:         { fontSize: 12, color: "#374151", fontWeight: "700" },
  badge:           { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTxt:        { fontSize: 11, fontWeight: "700" },
  empty:           { flex: 1, justifyContent: "center", alignItems: "center", gap: 8, paddingTop: 80 },
  emptyIcon:       { fontSize: 48 },
  emptyTxt:        { fontSize: 14, color: "#9ca3af", textAlign: "center" },
})