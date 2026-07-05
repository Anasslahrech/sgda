import { useState, useEffect, useRef } from "react"
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Platform, Linking } from "react-native"
import * as Location from "expo-location"
import api from "../../services/api"
import MapView, { Marker, Polyline } from "../../components/MapWrapper"

const isWeb = Platform.OS === "web"

const parseCoord = (val) => {
  const n = parseFloat(val)
  return isNaN(n) ? null : n
}

const makeCoord = (lat, lng) => {
  const la = parseCoord(lat)
  const lo = parseCoord(lng)
  return (la !== null && lo !== null) ? { latitude: la, longitude: lo } : null
}

export default function TrackingScreen({ route, navigation }) {
  const { livraison } = route.params
  const [position,      setPosition]      = useState(null)
  const [depart,        setDepart]        = useState(null)
  const [historique,    setHistorique]    = useState([])
  const [routeCoords,   setRouteCoords]   = useState([])
  const [statut,        setStatut]        = useState(livraison.statut)
  const [tracking,      setTracking]      = useState(
    livraison.statut === "en_route" || livraison.statut === "arrive"
  )
  const [loading,       setLoading]       = useState(false)
  const [refreshing,    setRefreshing]    = useState(false)
  const [distance,      setDistance]      = useState(0)
  const [chantierCoord, setChantierCoord] = useState(
    makeCoord(livraison.chantier_lat, livraison.chantier_lng)
  )
  const watchRef    = useRef(null)
  const mapRef      = useRef(null)
  const departRef   = useRef(null)
  const chantierRef = useRef(makeCoord(livraison.chantier_lat, livraison.chantier_lng))

  useEffect(() => {
    rafraichir()
    return () => { if (watchRef.current?.remove) watchRef.current.remove() }
  }, [])

  const rafraichir = async () => {
    setRefreshing(true)
    try {
      const res = await api.get("/tracking/mes-livraisons")
      const bl  = res.data.find(b => b.id === livraison.id)
      if (bl) {
        setStatut(bl.statut)
        if (bl.statut === "en_route" || bl.statut === "arrive") {
          setTracking(true)
        }
        const coord = makeCoord(bl.chantier_lat, bl.chantier_lng)
        if (coord) {
          setChantierCoord(coord)
          chantierRef.current = coord
        }
      }
    } catch {}
    finally { setRefreshing(false) }
  }

  const calcDistance = (lat1, lon1, lat2, lon2) => {
    const R    = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a    = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2)
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  }

  const getRoute = async (from, to) => {
    try {
      const res  = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=full&geometries=geojson`
      )
      const data = await res.json()
      if (data.routes?.length > 0) {
        const coords = data.routes[0].geometry.coordinates.map(([lng, lat]) => ({
          latitude: lat, longitude: lng,
        }))
        setRouteCoords(coords)
      }
    } catch {}
  }

  const ouvrirNavigation = (app) => {
    if (!chantierCoord) {
      Alert.alert("Erreur", "Coordonnées du chantier non disponibles")
      return
    }
    const { latitude, longitude } = chantierCoord
    const urls = {
      google: `google.navigation:q=${latitude},${longitude}&mode=d`,
      waze:   `waze://?ll=${latitude},${longitude}&navigate=yes`,
      web:    `https://maps.google.com/maps?daddr=${latitude},${longitude}`,
    }
    Linking.canOpenURL(urls[app])
      .then(supported => Linking.openURL(supported ? urls[app] : urls.web))
      .catch(() => Linking.openURL(urls.web))
  }

  const demarrerTracking = async () => {
    if (isWeb) {
      Alert.alert("Non disponible", "Le tracking GPS nécessite l'application mobile (Expo Go)")
      return
    }

    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== "granted") return Alert.alert("Permission refusée", "Activez la localisation")

    setTracking(true)

    let positionInitiale = null
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
      positionInitiale = { latitude: loc.coords.latitude, longitude: loc.coords.longitude }
      setPosition(positionInitiale)
      departRef.current = positionInitiale
      setDepart(positionInitiale)
      if (chantierRef.current) {
        getRoute(positionInitiale, chantierRef.current)
      }
    } catch {}

    if (statut !== "en_route") {
      setLoading(true)
      try {
        await api.post(`/tracking/livraisons/${livraison.id}/statut`, {
          statut:    "en_route",
          latitude:  positionInitiale?.latitude ?? null,
          longitude: positionInitiale?.longitude ?? null,
        })
        setStatut("en_route")
      } catch (e) {
        const msg = e?.response?.data?.error ?? "Impossible de mettre à jour le statut"
        Alert.alert("Erreur", msg)
        setTracking(false)
        setLoading(false)
        return
      } finally {
        setLoading(false)
      }
    }

    watchRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 5000 },
      async loc => {
        const { latitude, longitude, speed } = loc.coords
        const newPoint = { latitude, longitude }

        setPosition(newPoint)
        setHistorique(prev => {
          if (prev.length === 0) {
            departRef.current = newPoint
            setDepart(newPoint)
          } else {
            const last = prev[prev.length - 1]
            const d    = calcDistance(last.latitude, last.longitude, latitude, longitude)
            setDistance(dist => dist + d)
          }
          return [...prev, newPoint]
        })

        const destination = chantierRef.current ?? newPoint
        if (departRef.current) getRoute(departRef.current, destination)

        mapRef.current?.animateToRegion({
          latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01
        }, 500)

        try {
          await api.post(`/tracking/livraisons/${livraison.id}/position`, {
            latitude, longitude, vitesse: speed ?? 0
          })
        } catch {}
      }
    )
  }

  const arreterTracking = () => {
    if (watchRef.current?.remove) { watchRef.current.remove(); watchRef.current = null }
    setTracking(false)
  }

  const updateStatut = async (newStatut) => {
    setLoading(true)
    try {
      await api.post(`/tracking/livraisons/${livraison.id}/statut`, {
        statut:    newStatut,
        latitude:  position?.latitude ?? null,
        longitude: position?.longitude ?? null,
      })
      setStatut(newStatut)
    } catch (e) {
      const msg = e?.response?.data?.error ?? "Impossible de mettre à jour le statut"
      Alert.alert("Erreur", msg)
    } finally {
      setLoading(false)
    }
  }

  const marquerArrive = async () => {
    await updateStatut("arrive")
    Alert.alert("✅ Arrivé", "Le chef de chantier a été notifié")
  }

  const marquerLivre = async () => {
    Alert.alert("Confirmer", "Marquer cette livraison comme terminée ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Confirmer", onPress: async () => {
        arreterTracking()
        await updateStatut("livre")
        Alert.alert(
          "🎉 Livraison terminée !",
          `Distance parcourue : ${distance.toFixed(2)} km\nPoints GPS : ${historique.length}`,
          [{ text: "Signature", onPress: () => navigation.navigate("Signature", { livraison }) }]
        )
      }}
    ])
  }

  const zoomSurTrajet = () => {
    if (!mapRef.current) return
    const coords = routeCoords.length > 1 ? routeCoords : historique
    if (coords.length < 2) return
    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 80, right: 50, bottom: 50, left: 50 },
      animated: true,
    })
  }

  const STATUT_COLOR = {
    en_route: "#d97706",
    arrive:   "#2563eb",
    livre:    "#15803d",
    recu:     "#15803d",
    debloque: "#6b7280",
  }
  const STATUT_LABEL = {
    en_route: "En route 🚚",
    arrive:   "Arrivé 📍",
    livre:    "Livré ✅",
    recu:     "Livraison terminée ✅",
    debloque: "Pas démarré",
  }

  return (
    <View style={s.container}>
      <MapView
        ref={mapRef}
        style={s.map}
        initialRegion={
          chantierCoord
            ? { ...chantierCoord, latitudeDelta: 2, longitudeDelta: 2 }
            : { latitude: 34.0, longitude: -6.8, latitudeDelta: 2, longitudeDelta: 2 }
        }
        showsUserLocation={!isWeb}
        showsMyLocationButton={!isWeb}
      >
        {!isWeb && depart && (
          <Marker coordinate={depart} title="Départ" anchor={{ x: 0.5, y: 0.5 }}>
            <View style={s.markerDepart}><Text style={s.markerEmoji}>🟢</Text></View>
          </Marker>
        )}
        {!isWeb && position && (
          <Marker coordinate={position} title="Position actuelle" anchor={{ x: 0.5, y: 0.5 }}>
            <View style={s.markerContainer}><Text style={s.markerEmoji}>🚚</Text></View>
          </Marker>
        )}
        {!isWeb && chantierCoord && (
          <Marker coordinate={chantierCoord} title={livraison.chantier || "Chantier"} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={s.markerChantier}><Text style={s.markerEmoji}>🏗️</Text></View>
          </Marker>
        )}
        {!isWeb && routeCoords.length > 1 && (
          <Polyline coordinates={routeCoords} strokeColor="#2563eb" strokeWidth={5} />
        )}
        {!isWeb && historique.length > 1 && (
          <Polyline coordinates={historique} strokeColor="#86efac" strokeWidth={2} lineDashPattern={[5, 3]} />
        )}
      </MapView>

      <View style={s.panel}>
        {/* Header */}
        <View style={s.panelHeader}>
          <View style={{ flex: 1 }}>
            <Text style={s.ref}>{livraison.reference}</Text>
            <Text style={s.chantier}>📍 {livraison.chantier || "—"}</Text>
            {chantierCoord && (
              <Text style={s.chantierCoords}>
                🗺️ {chantierCoord.latitude.toFixed(4)}, {chantierCoord.longitude.toFixed(4)}
              </Text>
            )}
          </View>
          <TouchableOpacity style={s.refreshBtn} onPress={rafraichir} disabled={refreshing}>
            <Text style={s.refreshTxt}>{refreshing ? '⏳' : '↻'} Actualiser</Text>
          </TouchableOpacity>
        </View>

        {/* Infos trajet */}
        {tracking && (
          <View style={s.trajetInfo}>
            <Text style={s.trajetTxt}>📏 {distance.toFixed(2)} km</Text>
            <Text style={s.trajetTxt}>📡 {historique.length} points GPS</Text>
            {(routeCoords.length > 1 || historique.length > 1) && !isWeb && (
              <TouchableOpacity onPress={zoomSurTrajet} style={s.zoomBtn}>
                <Text style={s.zoomTxt}>🔍 Voir trajet complet</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Statut */}
        <View style={[s.statutBadge, { backgroundColor: (STATUT_COLOR[statut] ?? "#6b7280") + "20" }]}>
          <Text style={[s.statutTxt, { color: STATUT_COLOR[statut] ?? "#6b7280" }]}>
            {STATUT_LABEL[statut] ?? statut}
          </Text>
        </View>

        {/* Boutons navigation externe */}
        {chantierCoord && !isWeb && (
          <View style={s.navRow}>
            <Text style={s.navLabel}>🗺️ Naviguer vers le chantier :</Text>
            <View style={s.navBtns}>
              <TouchableOpacity style={s.btnGoogleMaps} onPress={() => ouvrirNavigation("google")}>
                <Text style={s.navBtnTxt}>🗺 Google Maps</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.btnWaze} onPress={() => ouvrirNavigation("waze")}>
                <Text style={s.navBtnTxt}>🚗 Waze</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Boutons actions */}
        <View style={s.btns}>
          {!tracking && (statut === "debloque" || statut === "bloque") && (
            <TouchableOpacity style={[s.btn, s.btnGreen]} onPress={demarrerTracking} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.btnTxt}>{isWeb ? "📱 Disponible sur mobile" : "🚀 Démarrer le tracking"}</Text>}
            </TouchableOpacity>
          )}
          {!tracking && statut === "en_route" && (
            <TouchableOpacity style={[s.btn, s.btnGreen]} onPress={demarrerTracking} disabled={loading}>
              <Text style={s.btnTxt}>▶️ Reprendre le tracking</Text>
            </TouchableOpacity>
          )}
          {tracking && statut === "en_route" && (
            <TouchableOpacity style={[s.btn, s.btnBlue]} onPress={marquerArrive} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.btnTxt}>📍 Je suis arrivé</Text>}
            </TouchableOpacity>
          )}
          {tracking && statut === "arrive" && (
            <TouchableOpacity style={[s.btn, s.btnGreen]} onPress={marquerLivre} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.btnTxt}>✅ Livraison terminée</Text>}
            </TouchableOpacity>
          )}
          {tracking && (
            <TouchableOpacity style={[s.btn, s.btnRed]} onPress={arreterTracking}>
              <Text style={s.btnTxt}>⏹ Arrêter</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container:       { flex: 1 },
  map:             { flex: 1 },
  panel:           { backgroundColor: "#fff", padding: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  panelHeader:     { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 },
  ref:             { fontSize: 16, fontWeight: "800", color: "#111827", marginBottom: 2 },
  chantier:        { fontSize: 13, color: "#6b7280" },
  chantierCoords:  { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  refreshBtn:      { backgroundColor: "#f0fdf4", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: "#bbf7d0" },
  refreshTxt:      { fontSize: 12, color: "#15803d", fontWeight: "700" },
  trajetInfo:      { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8, flexWrap: "wrap" },
  trajetTxt:       { fontSize: 12, color: "#374151", fontWeight: "600" },
  zoomBtn:         { backgroundColor: "#eff6ff", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  zoomTxt:         { fontSize: 12, color: "#2563eb", fontWeight: "600" },
  statutBadge:     { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, alignSelf: "flex-start", marginBottom: 8 },
  statutTxt:       { fontSize: 13, fontWeight: "700" },
  navRow:          { marginBottom: 10 },
  navLabel:        { fontSize: 12, color: "#6b7280", fontWeight: "600", marginBottom: 6 },
  navBtns:         { flexDirection: "row", gap: 8 },
  btnGoogleMaps:   { flex: 1, backgroundColor: "#4285F4", borderRadius: 10, padding: 10, alignItems: "center" },
  btnWaze:         { flex: 1, backgroundColor: "#33CCFF", borderRadius: 10, padding: 10, alignItems: "center" },
  navBtnTxt:       { color: "#fff", fontWeight: "700", fontSize: 13 },
  btns:            { gap: 10 },
  btn:             { borderRadius: 12, padding: 14, alignItems: "center" },
  btnGreen:        { backgroundColor: "#15803d" },
  btnBlue:         { backgroundColor: "#2563eb" },
  btnRed:          { backgroundColor: "#dc2626" },
  btnTxt:          { color: "#fff", fontWeight: "700", fontSize: 15 },
  markerContainer: { backgroundColor: "#fff", borderRadius: 20, padding: 4 },
  markerDepart:    { backgroundColor: "#fff", borderRadius: 20, padding: 4 },
  markerChantier:  { backgroundColor: "#fff", borderRadius: 20, padding: 4, borderWidth: 2, borderColor: "#dc2626" },
  markerEmoji:     { fontSize: 24 },
})