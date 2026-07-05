// C:\xampp\htdocs\PFEA\sgda-mobile-v3\src\screens\chef\FournisseursChef.js
import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator,
  TextInput, Modal, ScrollView
} from "react-native"
import api from "../../services/api"

function FournisseurCard({ item, onPress }) {
  return (
    <TouchableOpacity style={s.card} onPress={() => onPress(item)}>
      <View style={s.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardNom}>{item.nom}</Text>
          {item.ville ? <Text style={s.cardVille}>📍 {item.ville}</Text> : null}
        </View>
        <View style={[s.badge, { backgroundColor: item.actif ? "#f0fdf4" : "#f3f4f6" }]}>
          <Text style={[s.badgeTxt, { color: item.actif ? "#15803d" : "#6b7280" }]}>
            {item.actif ? "✅ Actif" : "⛔ Inactif"}
          </Text>
        </View>
      </View>

      <View style={s.infoGrid}>
        {item.telephone ? (
          <View style={s.infoItem}>
            <Text style={s.infoIcon}>📞</Text>
            <Text style={s.infoTxt}>{item.telephone}</Text>
          </View>
        ) : null}
        {item.email ? (
          <View style={s.infoItem}>
            <Text style={s.infoIcon}>✉️</Text>
            <Text style={s.infoTxt} numberOfLines={1}>{item.email}</Text>
          </View>
        ) : null}
        {item.ice ? (
          <View style={s.infoItem}>
            <Text style={s.infoIcon}>🪪</Text>
            <Text style={s.infoTxt}>ICE: {item.ice}</Text>
          </View>
        ) : null}
        {item.delai_livraison_jours != null ? (
          <View style={s.infoItem}>
            <Text style={s.infoIcon}>🚚</Text>
            <Text style={s.infoTxt}>Délai: {item.delai_livraison_jours}j</Text>
          </View>
        ) : null}
      </View>

      <Text style={s.detailHint}>Appuyer pour voir les détails →</Text>
    </TouchableOpacity>
  )
}

function ModalDetail({ fournisseur, onClose }) {
  const [detail,  setDetail]  = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!fournisseur) return
    const fetchDetail = async () => {
      try {
        const res = await api.get(`/fournisseurs/${fournisseur.id}`)
        setDetail(res.data)
      } catch {}
      finally { setLoading(false) }
    }
    fetchDetail()
  }, [fournisseur])

  const f    = detail?.fournisseur ?? fournisseur
  const stats = detail?.stats

  return (
    <Modal visible={!!fournisseur} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.modalOverlay}>
        <View style={s.modalBox}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>{f?.nom}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={s.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color="#15803d" style={{ marginTop: 30 }} />
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>

              {/* Infos contact */}
              <Text style={s.sectionTitle}>📋 Informations</Text>
              <View style={s.detailBlock}>
                {f?.adresse ? <DetailRow icon="📍" label="Adresse" val={f.adresse} /> : null}
                {f?.ville   ? <DetailRow icon="🏙️" label="Ville"   val={f.ville}   /> : null}
                {f?.telephone ? <DetailRow icon="📞" label="Tél"   val={f.telephone} /> : null}
                {f?.email   ? <DetailRow icon="✉️" label="Email"   val={f.email}   /> : null}
                {f?.ice     ? <DetailRow icon="🪪" label="ICE"     val={f.ice}     /> : null}
                {f?.rc      ? <DetailRow icon="📄" label="RC"      val={f.rc}      /> : null}
                {f?.delai_livraison_jours != null
                  ? <DetailRow icon="🚚" label="Délai" val={`${f.delai_livraison_jours} jours`} />
                  : null}
                {f?.notes   ? <DetailRow icon="📝" label="Notes"   val={f.notes}   /> : null}
              </View>

              {/* Stats commandes */}
              {stats && (
                <>
                  <Text style={s.sectionTitle}>📊 Historique commandes</Text>
                  <View style={s.statsRow}>
                    <View style={s.statBox}>
                      <Text style={s.statVal}>{stats.nb_commandes ?? 0}</Text>
                      <Text style={s.statLbl}>Commandes</Text>
                    </View>
                    <View style={s.statBox}>
                      <Text style={s.statVal}>
                        {Number(stats.montant_total ?? 0).toLocaleString("fr-MA")}
                      </Text>
                      <Text style={s.statLbl}>Total MAD</Text>
                    </View>
                    <View style={s.statBox}>
                      <Text style={s.statVal}>
                        {stats.derniere_cmd
                          ? new Date(stats.derniere_cmd).toLocaleDateString("fr-MA")
                          : "—"}
                      </Text>
                      <Text style={s.statLbl}>Dernière cmd</Text>
                    </View>
                  </View>
                </>
              )}

              {/* Articles */}
              {detail?.fournisseur?.articles?.length > 0 && (
                <>
                  <Text style={s.sectionTitle}>📦 Articles ({detail.fournisseur.articles.length})</Text>
                  {detail.fournisseur.articles.map(a => (
                    <View key={a.id} style={s.articleRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.articleNom}>{a.designation}</Text>
                        <Text style={s.articleUnite}>{a.unite ?? "—"}</Text>
                      </View>
                      {a.dernier_prix_reel != null && (
                        <Text style={s.articlePrix}>
                          {Number(a.dernier_prix_reel).toLocaleString("fr-MA")} MAD
                        </Text>
                      )}
                    </View>
                  ))}
                </>
              )}

              <View style={{ height: 20 }} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  )
}

function DetailRow({ icon, label, val }) {
  return (
    <View style={s.detailRow}>
      <Text style={s.detailIcon}>{icon}</Text>
      <Text style={s.detailLabel}>{label}</Text>
      <Text style={s.detailVal}>{val}</Text>
    </View>
  )
}

export default function FournisseursChef() {
  const [fournisseurs,  setFournisseurs]  = useState([])
  const [loading,       setLoading]       = useState(true)
  const [refreshing,    setRefreshing]    = useState(false)
  const [search,        setSearch]        = useState("")
  const [filtreActif,   setFiltreActif]   = useState("tous")
  const [selected,      setSelected]      = useState(null)

  const load = useCallback(async () => {
    try {
      const res  = await api.get("/fournisseurs")
      const data = res.data?.data ?? res.data ?? []
      setFournisseurs(Array.isArray(data) ? data : [])
    } catch (e) {
      console.log("Fournisseurs error:", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const onRefresh = () => { setRefreshing(true); load() }

  const filtered = fournisseurs.filter(f => {
    const matchActif = filtreActif === "tous"
      || (filtreActif === "actif"   &&  f.actif)
      || (filtreActif === "inactif" && !f.actif)
    const matchSearch = search.trim() === ""
      || f.nom?.toLowerCase().includes(search.toLowerCase())
      || f.ville?.toLowerCase().includes(search.toLowerCase())
      || f.ice?.toLowerCase().includes(search.toLowerCase())
    return matchActif && matchSearch
  })

  const actifs   = fournisseurs.filter(f =>  f.actif).length
  const inactifs = fournisseurs.filter(f => !f.actif).length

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
        <Text style={s.title}>Fournisseurs</Text>
        <Text style={s.subtitle}>{fournisseurs.length} fournisseur(s)</Text>
      </View>

      {/* KPIs */}
      <View style={s.kpiRow}>
        <View style={[s.kpi, { backgroundColor: "#f0fdf4" }]}>
          <Text style={s.kpiVal}>{actifs}</Text>
          <Text style={[s.kpiLbl, { color: "#15803d" }]}>Actifs</Text>
        </View>
        <View style={[s.kpi, { backgroundColor: "#f3f4f6" }]}>
          <Text style={s.kpiVal}>{inactifs}</Text>
          <Text style={[s.kpiLbl, { color: "#6b7280" }]}>Inactifs</Text>
        </View>
        <View style={[s.kpi, { backgroundColor: "#eff6ff" }]}>
          <Text style={s.kpiVal}>{fournisseurs.length}</Text>
          <Text style={[s.kpiLbl, { color: "#2563eb" }]}>Total</Text>
        </View>
      </View>

      {/* Recherche */}
      <View style={s.searchBox}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher par nom, ville, ICE…"
          placeholderTextColor="#9ca3af"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Text style={s.searchClear}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filtres */}
      <View style={s.filtreRow}>
        {["tous", "actif", "inactif"].map(f => (
          <TouchableOpacity
            key={f}
            style={[s.filtrePill, filtreActif === f && s.filtrePillActive]}
            onPress={() => setFiltreActif(f)}
          >
            <Text style={[s.filtreTxt, filtreActif === f && s.filtreTxtActive]}>
              {f === "tous" ? "Tous" : f === "actif" ? "✅ Actifs" : "⛔ Inactifs"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={f => String(f.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#15803d"]} tintColor="#15803d" />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🏭</Text>
            <Text style={s.emptyTxt}>
              {search ? `Aucun résultat pour « ${search} »` : "Aucun fournisseur"}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <FournisseurCard item={item} onPress={setSelected} />
        )}
        contentContainerStyle={{ padding: 12, gap: 10, flexGrow: 1 }}
      />

      <ModalDetail fournisseur={selected} onClose={() => setSelected(null)} />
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
  filtreRow:       { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  filtrePill:      { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: "#f3f4f6" },
  filtrePillActive:{ backgroundColor: "#15803d" },
  filtreTxt:       { fontSize: 12, color: "#6b7280", fontWeight: "600" },
  filtreTxtActive: { color: "#fff" },
  card:            { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#e5e7eb" },
  cardHeader:      { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  cardNom:         { fontSize: 15, fontWeight: "800", color: "#111827" },
  cardVille:       { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  infoGrid:        { gap: 6 },
  infoItem:        { flexDirection: "row", alignItems: "center", gap: 6 },
  infoIcon:        { fontSize: 13, width: 20 },
  infoTxt:         { fontSize: 12, color: "#6b7280", flex: 1 },
  detailHint:      { fontSize: 10, color: "#bbf7d0", marginTop: 10, textAlign: "right", color: "#9ca3af" },
  badge:           { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTxt:        { fontSize: 11, fontWeight: "700" },
  empty:           { flex: 1, justifyContent: "center", alignItems: "center", gap: 8, paddingTop: 80 },
  emptyIcon:       { fontSize: 48 },
  emptyTxt:        { fontSize: 14, color: "#9ca3af", textAlign: "center" },
  // Modal
  modalOverlay:    { flex: 1, backgroundColor: "#00000060", justifyContent: "flex-end" },
  modalBox:        { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "85%" },
  modalHeader:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  modalTitle:      { fontSize: 18, fontWeight: "800", color: "#111827", flex: 1, marginRight: 12 },
  modalClose:      { fontSize: 18, color: "#9ca3af", fontWeight: "700" },
  sectionTitle:    { fontSize: 13, fontWeight: "700", color: "#374151", marginTop: 16, marginBottom: 8 },
  detailBlock:     { backgroundColor: "#f9fafb", borderRadius: 12, padding: 12, gap: 8 },
  detailRow:       { flexDirection: "row", alignItems: "center", gap: 8 },
  detailIcon:      { fontSize: 14, width: 22 },
  detailLabel:     { fontSize: 12, color: "#9ca3af", width: 60, fontWeight: "600" },
  detailVal:       { fontSize: 13, color: "#111827", flex: 1, fontWeight: "500" },
  statsRow:        { flexDirection: "row", gap: 8 },
  statBox:         { flex: 1, backgroundColor: "#f0fdf4", borderRadius: 12, padding: 12, alignItems: "center" },
  statVal:         { fontSize: 15, fontWeight: "800", color: "#15803d" },
  statLbl:         { fontSize: 10, color: "#6b7280", marginTop: 2, textAlign: "center" },
  articleRow:      { flexDirection: "row", alignItems: "center", backgroundColor: "#f9fafb", borderRadius: 10, padding: 10, marginBottom: 6 },
  articleNom:      { fontSize: 13, fontWeight: "600", color: "#111827" },
  articleUnite:    { fontSize: 11, color: "#9ca3af" },
  articlePrix:     { fontSize: 13, fontWeight: "700", color: "#15803d" },
})