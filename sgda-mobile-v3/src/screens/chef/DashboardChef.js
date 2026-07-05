// C:\xampp\htdocs\PFEA\sgda-mobile-v3\src\screens\chef\DashboardChef.js
import { useState, useEffect, useCallback } from "react"
import {
  View, Text, ScrollView, StyleSheet,
  RefreshControl, ActivityIndicator, TouchableOpacity
} from "react-native"
import api from "../../services/api"

const STATUT_COLOR = {
  bloque:   "#b91c1c",
  debloque: "#d97706",
  en_route: "#2563eb",
  arrive:   "#7c3aed",
  recu:     "#15803d",
}
const STATUT_LABEL = {
  bloque:   "Bloqué",
  debloque: "Débloqué",
  en_route: "En route 🚚",
  arrive:   "Arrivé 📍",
  recu:     "Reçu ✅",
}

function KpiCard({ label, value, color = "#15803d", bg = "#f0fdf4", icon }) {
  return (
    <View style={[s.kpiCard, { backgroundColor: bg, borderColor: color + "40" }]}>
      <Text style={s.kpiIcon}>{icon}</Text>
      <Text style={[s.kpiValue, { color }]}>{value ?? "—"}</Text>
      <Text style={s.kpiLabel}>{label}</Text>
    </View>
  )
}

function StatutBadge({ statut }) {
  const color = STATUT_COLOR[statut] ?? "#6b7280"
  return (
    <View style={[s.badge, { backgroundColor: color + "20" }]}>
      <Text style={[s.badgeTxt, { color }]}>{STATUT_LABEL[statut] ?? statut}</Text>
    </View>
  )
}

export default function DashboardChef() {
  const [stats,      setStats]      = useState(null)
  const [livraisons, setLivraisons] = useState([])
  const [demandes,   setDemandes]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [statsRes, blRes, demRes] = await Promise.all([
        api.get("/stats/chef-chantier"),
        api.get("/bons-livraison"),
        api.get("/demandes"),
      ])
      setStats(statsRes.data)
      setLivraisons((blRes.data.data || []).slice(0, 10))
      setDemandes((demRes.data.data || demRes.data || []).slice(0, 5))
    } catch (e) {
      console.log("Dashboard load error:", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const onRefresh = () => { setRefreshing(true); load() }

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#15803d" />
        <Text style={s.loadingTxt}>Chargement…</Text>
      </View>
    )
  }

  const enRoute = livraisons.filter(b => b.statut === "en_route").length
  const arrives = livraisons.filter(b => b.statut === "arrive").length
  const bloques = livraisons.filter(b => b.statut === "bloque").length
  const total   = livraisons.length

  return (
    <ScrollView
      style={s.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#15803d"]}
          tintColor="#15803d"
        />
      }
    >
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Tableau de bord</Text>
        <Text style={s.subtitle}>Chef de chantier · Aujourd'hui</Text>
      </View>

      {/* KPIs livraisons */}
      <Text style={s.sectionTitle}>📦 Livraisons</Text>
      <View style={s.kpiGrid}>
        <KpiCard label="Total"    value={total}   color="#1d4ed8" bg="#eff6ff" icon="📋" />
        <KpiCard label="En route" value={enRoute} color="#d97706" bg="#fffbeb" icon="🚚" />
        <KpiCard label="Arrivés"  value={arrives} color="#7c3aed" bg="#f5f3ff" icon="📍" />
        <KpiCard label="Bloqués"  value={bloques} color="#b91c1c" bg="#fef2f2" icon="🔒" />
      </View>

      {/* Stats API */}
      {stats && (
        <>
          <Text style={s.sectionTitle}>📊 Statistiques</Text>
          <View style={s.kpiGrid}>
            {stats.total_demandes !== undefined && (
              <KpiCard label="Demandes"   value={stats.total_demandes}      color="#15803d" bg="#f0fdf4" icon="📝" />
            )}
            {stats.demandes_en_attente !== undefined && (
              <KpiCard label="En attente" value={stats.demandes_en_attente} color="#d97706" bg="#fffbeb" icon="⏳" />
            )}
            {stats.total_bons_commande !== undefined && (
              <KpiCard label="Bons cmd"   value={stats.total_bons_commande} color="#1d4ed8" bg="#eff6ff" icon="🧾" />
            )}
            {stats.total_bons_livraison !== undefined && (
              <KpiCard label="Bons liv"   value={stats.total_bons_livraison} color="#7c3aed" bg="#f5f3ff" icon="📦" />
            )}
          </View>
        </>
      )}

      {/* Livraisons récentes */}
      <Text style={s.sectionTitle}>🚚 Livraisons récentes</Text>
      {livraisons.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTxt}>Aucune livraison</Text>
        </View>
      ) : (
        livraisons.map(bl => (
          <View key={bl.id} style={s.blRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.blRef}>{bl.reference}</Text>
              <Text style={s.blSub}>
                {bl.bon_commande?.chantier ?? bl.chantier ?? "—"} · {bl.date_livraison ?? "—"}
              </Text>
            </View>
            <StatutBadge statut={bl.statut} />
          </View>
        ))
      )}

      {/* Demandes récentes */}
      <Text style={s.sectionTitle}>📝 Mes demandes récentes</Text>
      {demandes.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTxt}>Aucune demande</Text>
        </View>
      ) : (
        demandes.map((d, i) => (
          <View key={d.id ?? i} style={s.blRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.blRef}>{d.reference ?? `Demande #${d.id}`}</Text>
              <Text style={s.blSub}>{d.objet ?? d.description ?? "—"}</Text>
            </View>
            <View style={[s.badge, { backgroundColor: "#f0fdf4" }]}>
              <Text style={[s.badgeTxt, { color: "#15803d" }]}>{d.statut ?? "—"}</Text>
            </View>
          </View>
        ))
      )}

      <View style={{ height: 30 }} />
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: "#f9fafb" },
  center:       { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingTxt:   { fontSize: 13, color: "#6b7280" },
  header:       { backgroundColor: "#15803d", padding: 20, paddingTop: 16 },
  title:        { fontSize: 20, fontWeight: "800", color: "#fff", letterSpacing: -0.5 },
  subtitle:     { fontSize: 12, color: "#bbf7d0", marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: "#374151", marginTop: 16, marginBottom: 8, paddingHorizontal: 16 },
  kpiGrid:      { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16 },
  kpiCard:      { flex: 1, minWidth: "44%", borderRadius: 12, padding: 14, borderWidth: 1, alignItems: "center", gap: 4 },
  kpiIcon:      { fontSize: 22 },
  kpiValue:     { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  kpiLabel:     { fontSize: 10, fontWeight: "600", color: "#6b7280", textAlign: "center" },
  blRow:        { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", marginHorizontal: 16, marginBottom: 8, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#f0fdf4" },
  blRef:        { fontSize: 13, fontWeight: "700", color: "#111827" },
  blSub:        { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  badge:        { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTxt:     { fontSize: 10, fontWeight: "700" },
  empty:        { marginHorizontal: 16, backgroundColor: "#fff", borderRadius: 12, padding: 20, alignItems: "center" },
  emptyTxt:     { fontSize: 13, color: "#9ca3af" },
})