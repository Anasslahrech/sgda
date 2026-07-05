import { useState, useEffect, useCallback } from "react"
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Alert } from "react-native"
import api from "../../services/api"

// ← CORRECTION : ajout en_route et arrive
const STATUT_COLOR = {
  bloque:   "#b91c1c",
  debloque: "#d97706",
  en_route: "#d97706",
  arrive:   "#2563eb",
  recu:     "#15803d",
}
const STATUT_LABEL = {
  bloque:   "Bloqué",
  debloque: "Débloqué — à livrer",
  en_route: "En route 🚚",
  arrive:   "Arrivé 📍",
  recu:     "Livré ✅",
}

export default function MesLivraisons({ navigation }) {
  const [livraisons, setLivraisons] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get("/tracking/mes-livraisons")
      setLivraisons(res.data)
    } catch { Alert.alert("Erreur", "Impossible de charger les livraisons") }
    finally { setLoading(false) }
  }, [])

  const onRefresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  useEffect(() => { load() }, [load])

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={s.card}
      onPress={() => navigation.navigate("Tracking", { livraison: item })}
    >
      <View style={s.cardHead}>
        <Text style={s.ref}>{item.reference}</Text>
        <View style={[s.badge, {
          backgroundColor: (STATUT_COLOR[item.statut] ?? "#6b7280") + "20",
          borderColor:      STATUT_COLOR[item.statut] ?? "#6b7280",
        }]}>
          <Text style={[s.badgeTxt, { color: STATUT_COLOR[item.statut] ?? "#6b7280" }]}>
            {STATUT_LABEL[item.statut] ?? item.statut}
          </Text>
        </View>
      </View>
      <Text style={s.chantier}>📍 {item.chantier || item.bon_commande?.chantier || "—"}</Text>
      <Text style={s.date}>
        📅 {item.date_livraison
          ? new Date(item.date_livraison).toLocaleDateString("fr-FR")
          : "Date non définie"}
      </Text>
      {item.statut === "debloque" && (
        <View style={s.actionHint}>
          <Text style={s.actionHintTxt}>👉 Appuyez pour démarrer le tracking GPS</Text>
        </View>
      )}
      {item.statut === "en_route" && (
        <View style={[s.actionHint, { backgroundColor: "#fffbeb" }]}>
          <Text style={[s.actionHintTxt, { color: "#92400e" }]}>🚚 Livraison en cours — appuyez pour continuer</Text>
        </View>
      )}
      {item.statut === "arrive" && (
        <View style={[s.actionHint, { backgroundColor: "#eff6ff" }]}>
          <Text style={[s.actionHintTxt, { color: "#1d4ed8" }]}>📍 Arrivé au chantier — appuyez pour confirmer</Text>
        </View>
      )}
    </TouchableOpacity>
  )

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Mes Livraisons</Text>
        <TouchableOpacity style={s.refreshBtn} onPress={onRefresh}>
          <Text style={s.refreshTxt}>{refreshing ? '⏳' : '↻'} Actualiser</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={livraisons}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#15803d"]}
            tintColor="#15803d"
          />
        }
        ListEmptyComponent={
          <Text style={s.empty}>Aucune livraison assignée</Text>
        }
        contentContainerStyle={{ padding: 16, gap: 12 }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: "#f0fdf4" },
  header:        { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingBottom: 8 },
  title:         { fontSize: 20, fontWeight: "800", color: "#15803d" },
  refreshBtn:    { backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: "#bbf7d0" },
  refreshTxt:    { fontSize: 12, color: "#15803d", fontWeight: "700" },
  card:          { backgroundColor: "#fff", borderRadius: 14, padding: 16, elevation: 2, shadowColor: "#000", shadowOpacity: .06, shadowRadius: 8 },
  cardHead:      { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  ref:           { fontSize: 15, fontWeight: "700", color: "#111827" },
  badge:         { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  badgeTxt:      { fontSize: 11, fontWeight: "700" },
  chantier:      { fontSize: 13, color: "#374151", marginBottom: 4 },
  date:          { fontSize: 12, color: "#6b7280" },
  actionHint:    { marginTop: 10, backgroundColor: "#fefce8", borderRadius: 8, padding: 8 },
  actionHintTxt: { fontSize: 12, color: "#92400e", fontWeight: "600" },
  empty:         { textAlign: "center", color: "#9ca3af", marginTop: 60, fontSize: 15 },
})