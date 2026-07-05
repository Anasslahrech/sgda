// C:\xampp\htdocs\PFEA\sgda-mobile-v3\src\screens\chef\CarteTracking.js
import { useState, useEffect, useRef } from "react"
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform, RefreshControl } from "react-native"
import api from "../../services/api"

const isWeb = Platform.OS === "web"
let MapView, Marker, Polyline
if (!isWeb) {
  const Maps = require("react-native-maps")
  MapView  = Maps.default
  Marker   = Maps.Marker
  Polyline = Maps.Polyline
}

const STATUT_COLOR = {
  bloque:   "#b91c1c",
  debloque: "#d97706",
  en_route: "#2563eb",
  arrive:   "#7c3aed",
  recu:     "#15803d",
}
const STATUT_LABEL = {
  bloque:   "Bloqué 🔒",
  debloque: "Débloqué",
  en_route: "En route 🚚",
  arrive:   "Arrivé 📍",
  recu:     "Reçu ✅",
}

export default function CarteTracking() {
  const [livraisons,  setLivraisons]  = useState([])
  const [selected,    setSelected]    = useState(null)
  const [positions,   setPositions]   = useState({})
  const [historiques, setHistoriques] = useState({})
  const [refreshing,  setRefreshing]  = useState(false)
  const mapRef = useRef(null)

  // ── Charge les livraisons ─────────────────────────────
  const loadLivraisons = async () => {
    try {
      const res = await api.get("/bons-livraison")
      const bls = (res.data.data || []).filter(b => b.statut !== "recu")
      setLivraisons(bls)
    } catch {}
  }

  // ── Charge les positions ──────────────────────────────
  const loadPositions = async () => {
    try {
      const res = await api.get("/bons-livraison")
      const bls = (res.data.data || []).filter(b => b.statut !== "recu")

      for (const bl of bls) {
        try {
          const posRes = await api.get(`/tracking/livraisons/${bl.id}/historique`)
          const pts    = posRes.data
          if (pts.length > 0) {
            const last = pts[pts.length - 1]
            setPositions(prev => ({
              ...prev,
              [bl.id]: {
                latitude:   parseFloat(last.latitude),
                longitude:  parseFloat(last.longitude),
                livreurNom: bl.bon_commande?.user?.name || "Livreur",
                vitesse:    last.vitesse ?? 0,
              }
            }))
            setHistoriques(prev => ({
              ...prev,
              [bl.id]: pts.map(p => ({
                latitude:  parseFloat(p.latitude),
                longitude: parseFloat(p.longitude),
              }))
            }))
            if (selected?.id === bl.id && mapRef.current) {
              mapRef.current.animateToRegion({
                latitude:       parseFloat(last.latitude),
                longitude:      parseFloat(last.longitude),
                latitudeDelta:  0.05,
                longitudeDelta: 0.05,
              }, 500)
            }
          }
        } catch {}
      }
    } catch {}
  }

  // ── Débloquer une livraison ───────────────────────────
  const debloquer = async (bl) => {
    Alert.alert(
      "Débloquer la livraison",
      `Confirmer le déblocage de ${bl.reference} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Débloquer 🔓",
          style: "default",
          onPress: async () => {
            try {
              await api.post(`/bons-livraison/${bl.id}/debloquer`)
              // Mise à jour locale immédiate
              setLivraisons(prev =>
                prev.map(b => b.id === bl.id ? { ...b, statut: "debloque" } : b)
              )
              if (selected?.id === bl.id) {
                setSelected(prev => ({ ...prev, statut: "debloque" }))
              }
            } catch (e) {
              Alert.alert("Erreur", e.response?.data?.message ?? "Impossible de débloquer.")
            }
          }
        }
      ]
    )
  }

  // ── Init + polling ────────────────────────────────────
  useEffect(() => {
    loadLivraisons()
    loadPositions()
    const interval = setInterval(loadPositions, 5000)
    return () => clearInterval(interval)
  }, [])

  const onRefresh = async () => {
    setRefreshing(true)
    await loadLivraisons()
    await loadPositions()
    setRefreshing(false)
  }

  const selectLivraison = async (bl) => {
    setSelected(bl)
    try {
      const res = await api.get(`/tracking/livraisons/${bl.id}/historique`)
      const pts  = res.data
      setHistoriques(prev => ({
        ...prev,
        [bl.id]: pts.map(p => ({
          latitude:  parseFloat(p.latitude),
          longitude: parseFloat(p.longitude),
        }))
      }))
      if (pts.length > 0 && mapRef.current) {
        const last = pts[pts.length - 1]
        mapRef.current.animateToRegion({
          latitude:       parseFloat(last.latitude),
          longitude:      parseFloat(last.longitude),
          latitudeDelta:  0.05,
          longitudeDelta: 0.05,
        }, 500)
      }
    } catch {}
  }

  return (
    <View style={s.container}>
      {isWeb ? (
        // ── Vue Web ───────────────────────────────────────
        <View style={s.mapWeb}>
          <Text style={s.mapWebTxt}>🗺️ Carte GPS temps réel</Text>
          <Text style={s.mapWebSub}>
            {Object.keys(positions).length} livreur(s) en ligne · Mise à jour toutes les 5s
          </Text>
          {Object.keys(positions).length === 0 ? (
            <View style={s.noLivreur}>
              <Text style={s.noLivreurTxt}>⏳ Aucun livreur en déplacement</Text>
            </View>
          ) : (
            Object.entries(positions).map(([blId, pos]) => (
              <View key={blId} style={s.posCard}>
                <Text style={s.posCardTxt}>🚚 BL #{blId} · {pos.livreurNom}</Text>
                <Text style={s.posCardSub}>
                  📡 {pos.latitude?.toFixed(4)}, {pos.longitude?.toFixed(4)} · {Number(pos.vitesse ?? 0).toFixed(0)} km/h
                </Text>
              </View>
            ))
          )}
          <TouchableOpacity style={s.refreshBtnWeb} onPress={onRefresh}>
            <Text style={s.refreshTxt}>{refreshing ? "⏳ Chargement…" : "↻ Actualiser"}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // ── Vue Mobile ────────────────────────────────────
        <MapView
          ref={mapRef}
          style={s.map}
          initialRegion={{ latitude: 33.9, longitude: -6.8, latitudeDelta: 3, longitudeDelta: 3 }}
          showsUserLocation
        >
          {Object.entries(positions).map(([blId, pos]) => (
            <Marker
              key={blId}
              coordinate={{ latitude: pos.latitude, longitude: pos.longitude }}
              title={`BL #${blId} · ${pos.livreurNom}`}
              description={`Vitesse: ${Number(pos.vitesse ?? 0).toFixed(0)} km/h`}
            >
              <View style={s.marker}>
                <Text style={s.markerTxt}>🚚</Text>
              </View>
            </Marker>
          ))}
          {selected && historiques[selected.id]?.length > 1 && (
            <Polyline
              coordinates={historiques[selected.id]}
              strokeColor="#15803d"
              strokeWidth={3}
            />
          )}
          {selected && historiques[selected.id]?.length > 0 && (
            <Marker
              coordinate={historiques[selected.id][0]}
              title="Départ"
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={s.markerDepart}>
                <Text style={s.markerTxt}>🟢</Text>
              </View>
            </Marker>
          )}
        </MapView>
      )}

      {/* ── Panel bas ──────────────────────────────────── */}
      <View style={s.panel}>
        <View style={s.panelHeader}>
          <Text style={s.panelTitle}>
            Livraisons en cours ({livraisons.length})
          </Text>
          <TouchableOpacity style={s.refreshBtn} onPress={onRefresh}>
            <Text style={s.refreshTxt}>
              {refreshing ? "⏳" : "↻"} Actualiser
            </Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={livraisons}
          horizontal
          keyExtractor={i => String(i.id)}
          showsHorizontalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.emptyContainer}>
              <Text style={s.emptyTxt}>Aucune livraison en cours</Text>
            </View>
          }
          renderItem={({ item }) => {
            const pos        = positions[item.id]
            const statut     = item.statut
            const isSelected = selected?.id === item.id
            const isBloque   = statut === "bloque"

            return (
              <TouchableOpacity
                style={[s.blCard, isSelected && s.blCardSelected, isBloque && s.blCardBloque]}
                onPress={() => selectLivraison(item)}
              >
                <Text style={s.blRef}>{item.reference}</Text>
                <View style={[s.badge, { backgroundColor: (STATUT_COLOR[statut] ?? "#6b7280") + "20" }]}>
                  <Text style={[s.badgeTxt, { color: STATUT_COLOR[statut] ?? "#6b7280" }]}>
                    {STATUT_LABEL[statut] ?? statut}
                  </Text>
                </View>
                {pos ? (
                  <Text style={s.posInfo}>
                    📡 {Number(pos.vitesse ?? 0).toFixed(0)} km/h · {pos.latitude?.toFixed(3)}, {pos.longitude?.toFixed(3)}
                  </Text>
                ) : (
                  <Text style={s.posInfo}>⏳ Pas encore démarré</Text>
                )}

                {/* ── Bouton débloquer ── */}
                {isBloque && (
                  <TouchableOpacity
                    style={s.btnDebloquer}
                    onPress={(e) => {
                      e.stopPropagation?.()
                      debloquer(item)
                    }}
                  >
                    <Text style={s.btnDebloquerTxt}>🔓 Débloquer</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            )
          }}
          contentContainerStyle={{ padding: 12, gap: 10 }}
        />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container:       { flex: 1 },
  map:             { flex: 1 },
  mapWeb:          { flex: 1, backgroundColor: "#f0fdf4", justifyContent: "center", alignItems: "center", padding: 20 },
  mapWebTxt:       { fontSize: 22, fontWeight: "800", color: "#15803d", marginBottom: 8 },
  mapWebSub:       { fontSize: 14, color: "#6b7280", marginBottom: 20 },
  posCard:         { backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 10, width: 300, elevation: 2 },
  posCardTxt:      { fontSize: 14, fontWeight: "700", color: "#111827" },
  posCardSub:      { fontSize: 12, color: "#6b7280", marginTop: 4 },
  noLivreur:       { backgroundColor: "#fff", borderRadius: 12, padding: 20, marginBottom: 16 },
  noLivreurTxt:    { fontSize: 14, color: "#9ca3af", textAlign: "center" },
  panel:           { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: 240 },
  panelHeader:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14, paddingBottom: 4 },
  panelTitle:      { fontSize: 13, fontWeight: "700", color: "#374151" },
  refreshBtn:      { backgroundColor: "#f0fdf4", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  refreshBtnWeb:   { backgroundColor: "#f0fdf4", borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10, marginTop: 16, borderWidth: 1, borderColor: "#bbf7d0" },
  refreshTxt:      { fontSize: 12, color: "#15803d", fontWeight: "700" },
  blCard:          { backgroundColor: "#f9fafb", borderRadius: 12, padding: 12, width: 210, borderWidth: 1, borderColor: "#e5e7eb" },
  blCardSelected:  { borderColor: "#15803d", backgroundColor: "#f0fdf4", borderWidth: 2 },
  blCardBloque:    { borderColor: "#fca5a5", backgroundColor: "#fff5f5" },
  blRef:           { fontSize: 13, fontWeight: "700", color: "#111827", marginBottom: 6 },
  badge:           { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start", marginBottom: 6 },
  badgeTxt:        { fontSize: 10, fontWeight: "700" },
  posInfo:         { fontSize: 10, color: "#6b7280" },
  btnDebloquer:    { backgroundColor: "#15803d", borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10, marginTop: 8, alignItems: "center" },
  btnDebloquerTxt: { fontSize: 11, color: "#fff", fontWeight: "800" },
  marker:          { backgroundColor: "#fff", borderRadius: 20, padding: 4, elevation: 3 },
  markerDepart:    { backgroundColor: "#fff", borderRadius: 20, padding: 4 },
  markerTxt:       { fontSize: 22 },
  emptyContainer:  { padding: 20, alignItems: "center" },
  emptyTxt:        { fontSize: 13, color: "#9ca3af" },
})