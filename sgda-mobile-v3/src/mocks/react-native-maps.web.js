import { View, Text, StyleSheet } from "react-native"

export function Marker()   { return null }
export function Polyline() { return null }

export default function MapView({ children, style }) {
  return (
    <View style={[s.container, style]}>
      <Text style={s.txt}>🗺️ Carte disponible sur mobile uniquement</Text>
      <Text style={s.sub}>Téléchargez Expo Go pour tester le GPS</Text>
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f0fdf4", justifyContent: "center", alignItems: "center" },
  txt:       { fontSize: 18, fontWeight: "700", color: "#15803d", marginBottom: 8 },
  sub:       { fontSize: 13, color: "#6b7280" },
})