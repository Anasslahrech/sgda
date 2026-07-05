// C:\xampp\htdocs\PFEA\sgda-mobile-v3\src\screens\chef\DemandesChef.js
import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, RefreshControl, ActivityIndicator,
  Modal, ScrollView, KeyboardAvoidingView, Platform
} from "react-native"
import api from "../../services/api"

const STATUT_CONFIG = {
  brouillon: { label: "Brouillon",  color: "#6b7280", bg: "#f3f4f6" },
  soumis:    { label: "Soumis ⏳",  color: "#d97706", bg: "#fffbeb" },
  valide:    { label: "Validé ✅",  color: "#15803d", bg: "#f0fdf4" },
  rejete:    { label: "Rejeté ❌",  color: "#b91c1c", bg: "#fef2f2" },
}

function StatutBadge({ statut }) {
  const cfg = STATUT_CONFIG[statut] ?? STATUT_CONFIG.brouillon
  return (
    <View style={[s.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[s.badgeTxt, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  )
}

function DemandeCard({ item, onSoumettre, onDelete }) {
  const canSoumettre = item.statut === "brouillon"
  const canDelete    = item.statut === "brouillon"

  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <Text style={s.cardRef}>{item.reference ?? `#${item.id}`}</Text>
        <StatutBadge statut={item.statut} />
      </View>
      <Text style={s.cardObjet}>{item.objet}</Text>
      {item.description ? (
        <Text style={s.cardDesc} numberOfLines={2}>{item.description}</Text>
      ) : null}
      <View style={s.cardFooter}>
        <Text style={s.cardDate}>
          {item.created_at ? new Date(item.created_at).toLocaleDateString("fr-MA") : ""}
        </Text>
      </View>
      {item.motif_rejet ? (
        <View style={s.rejetBox}>
          <Text style={s.rejetTxt}>⚠️ {item.motif_rejet}</Text>
        </View>
      ) : null}
      {(canSoumettre || canDelete) && (
        <View style={s.cardActions}>
          {canSoumettre && (
            <TouchableOpacity style={s.btnSoumettre} onPress={() => onSoumettre(item)}>
              <Text style={s.btnSoumettreText}>📤 Soumettre</Text>
            </TouchableOpacity>
          )}
          {canDelete && (
            <TouchableOpacity style={s.btnDelete} onPress={() => onDelete(item)}>
              <Text style={s.btnDeleteTxt}>🗑️</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  )
}

// ── Modal Créer (Brouillon) ─────────────────────────────────────
function ModalCreer({ visible, chantiers, onClose, onSuccess }) {
  const [objet,       setObjet]       = useState("")
  const [description, setDescription] = useState("")
  const [chantier,    setChantier]    = useState(null)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState("")
  const [showChantier, setShowChantier] = useState(false)

  const reset = () => {
    setObjet(""); setDescription(""); setChantier(null); setError("")
  }

  const submit = async () => {
    if (!objet.trim()) { setError("L'objet est obligatoire."); return }
    setLoading(true); setError("")
    try {
      await api.post("/demandes", {
        objet:       objet.trim(),
        description: description.trim() || undefined,
        chantier_id: chantier?.id || undefined,
      })
      reset()
      onSuccess()
      onClose()
    } catch (e) {
      setError(e.response?.data?.message ?? "Erreur lors de la création.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => { reset(); onClose() }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.modalOverlay}>
        <View style={s.modalBox}>
          <Text style={s.modalTitle}>📝 Nouvelle demande (brouillon)</Text>
          <Text style={s.label}>Objet *</Text>
          <TextInput style={s.input} value={objet} onChangeText={setObjet} placeholder="Ex: Achat ciment Portland…" placeholderTextColor="#9ca3af" />
          <Text style={s.label}>Description</Text>
          <TextInput style={[s.input, { height: 70, textAlignVertical: "top" }]} value={description} onChangeText={setDescription} placeholder="Détails optionnels…" placeholderTextColor="#9ca3af" multiline />
          <Text style={s.label}>Chantier concerné</Text>
          <TouchableOpacity style={s.selector} onPress={() => setShowChantier(true)}>
            <Text style={chantier ? s.selectorVal : s.selectorPlaceholder}>
              {chantier ? `🏗️ ${chantier.nom}` : "Sélectionner un chantier (optionnel)…"}
            </Text>
            <Text style={s.selectorArrow}>▼</Text>
          </TouchableOpacity>
          {error ? <Text style={s.errorTxt}>{error}</Text> : null}
          <View style={s.modalActions}>
            <TouchableOpacity style={s.btnCancel} onPress={() => { reset(); onClose() }}>
              <Text style={s.btnCancelTxt}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnConfirm} onPress={submit} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnConfirmTxt}>Créer en brouillon</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Picker Chantier */}
      <Modal visible={showChantier} animationType="slide" transparent onRequestClose={() => setShowChantier(false)}>
        <View style={s.pickerOverlay}>
          <View style={s.pickerBox}>
            <View style={s.pickerHeader}>
              <Text style={s.pickerTitle}>🏗️ Chantier</Text>
              <TouchableOpacity onPress={() => setShowChantier(false)}>
                <Text style={s.pickerClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={chantiers}
              keyExtractor={c => String(c.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.pickerItem, chantier?.id === item.id && s.pickerItemActive]}
                  onPress={() => { setChantier(item); setShowChantier(false) }}
                >
                  <Text style={[s.pickerItemTxt, chantier?.id === item.id && s.pickerItemTxtActive]}>
                    {item.nom}
                  </Text>
                  {item.localisation ? <Text style={s.pickerItemSub}>📍 {item.localisation}</Text> : null}
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={s.pickerEmpty}>Aucun chantier actif</Text>}
            />
            <TouchableOpacity
              style={[s.pickerItem, !chantier && s.pickerItemActive]}
              onPress={() => { setChantier(null); setShowChantier(false) }}
            >
              <Text style={[s.pickerItemTxt, !chantier && s.pickerItemTxtActive]}>— Aucun chantier —</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  )
}

// ── Modal Soumettre (sans fournisseur, sans TVA, sans estimation) ──
function ModalSoumettre({ visible, demande, chantiers, onClose, onSuccess }) {
  const [chantier, setChantier] = useState(null)
  const [notes,    setNotes]    = useState("")
  const [lignes,   setLignes]   = useState([{ designation: "", unite: "U", quantite: "1" }])
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState("")
  const [showChantier, setShowChantier] = useState(false)

  useEffect(() => {
    if (!visible || !demande) return
    const ch = chantiers.find(c => String(c.id) === String(demande.chantier_id))
    setChantier(ch || null)
    setLignes(
      demande.lignes?.length
        ? demande.lignes.map(l => ({ designation: l.designation, unite: l.unite || "U", quantite: String(l.quantite || 1) }))
        : [{ designation: demande.objet, unite: "U", quantite: "1" }]
    )
    setNotes("")
    setError("")
  }, [visible, demande])

  const addLigne = () => setLignes(p => [...p, { designation: "", unite: "U", quantite: "1" }])
  const removeLigne = idx => setLignes(p => p.filter((_, i) => i !== idx))
  const updateLigne = (idx, key, val) => setLignes(p => {
    const copy = [...p]
    copy[idx] = { ...copy[idx], [key]: val }
    return copy
  })

  const submit = async () => {
    const lignesValides = lignes.filter(l => l.designation?.trim())
    if (lignesValides.length === 0) { setError("Ajoutez au moins une ligne avec une désignation."); return }
    setLoading(true); setError("")
    try {
      await api.post(`/demandes/${demande.id}/soumettre`, {
        chantier_id: chantier?.id || undefined,
        notes:       notes.trim() || undefined,
        lignes:      lignesValides.map(l => ({
          designation: l.designation,
          unite:       l.unite || "U",
          quantite:    parseFloat(l.quantite) || 1,
        })),
      })
      onSuccess()
      onClose()
    } catch (e) {
      setError(e.response?.data?.message ?? "Erreur lors de la soumission.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.modalOverlay}>
        <ScrollView style={{ maxHeight: "85%" }}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>📤 Soumettre la demande</Text>
            {demande && <Text style={s.modalSub}>{demande.reference} · {demande.objet}</Text>}

            <View style={s.infoBox}>
              <Text style={s.infoTxt}>
                Le magasinier recevra cette demande et créera le bon de commande avec fournisseur et prix.
              </Text>
            </View>

            {/* Chantier */}
            <Text style={s.label}>Chantier concerné</Text>
            <TouchableOpacity style={s.selector} onPress={() => setShowChantier(true)}>
              <Text style={chantier ? s.selectorVal : s.selectorPlaceholder}>
                {chantier ? `🏗️ ${chantier.nom}` : "Sélectionner un chantier (optionnel)…"}
              </Text>
              <Text style={s.selectorArrow}>▼</Text>
            </TouchableOpacity>

            {/* Lignes — sans prix, sans fournisseur */}
            <View style={{ marginTop: 12 }}>
              <View style={s.lignesHeader}>
                <Text style={s.lignesTitle}>Articles / Produits demandés *</Text>
                <TouchableOpacity onPress={addLigne}>
                  <Text style={s.addLigneTxt}>+ Ajouter</Text>
                </TouchableOpacity>
              </View>
              {lignes.map((ligne, idx) => (
                <View key={idx} style={s.ligneRow}>
                  <TextInput
                    style={[s.input, s.ligneDesignation]}
                    placeholder="Désignation"
                    placeholderTextColor="#9ca3af"
                    value={ligne.designation}
                    onChangeText={v => updateLigne(idx, "designation", v)}
                  />
                  <TextInput
                    style={[s.input, s.ligneUnite]}
                    placeholder="U"
                    placeholderTextColor="#9ca3af"
                    value={ligne.unite}
                    onChangeText={v => updateLigne(idx, "unite", v)}
                  />
                  <TextInput
                    style={[s.input, s.ligneQte]}
                    placeholder="Qté"
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={ligne.quantite}
                    onChangeText={v => updateLigne(idx, "quantite", v)}
                  />
                  {lignes.length > 1 && (
                    <TouchableOpacity onPress={() => removeLigne(idx)} style={s.removeLigneBtn}>
                      <Text style={s.removeLigneTxt}>×</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            <Text style={s.label}>Notes</Text>
            <TextInput
              style={[s.input, { height: 60, textAlignVertical: "top" }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Urgence, spécifications particulières…"
              placeholderTextColor="#9ca3af"
              multiline
            />

            {error ? <Text style={s.errorTxt}>{error}</Text> : null}

            <View style={s.modalActions}>
              <TouchableOpacity style={s.btnCancel} onPress={onClose}>
                <Text style={s.btnCancelTxt}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.btnConfirm} onPress={submit} disabled={loading}>
                {loading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={s.btnConfirmTxt}>Envoyer au magasinier</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Picker Chantier */}
      <Modal visible={showChantier} animationType="slide" transparent onRequestClose={() => setShowChantier(false)}>
        <View style={s.pickerOverlay}>
          <View style={s.pickerBox}>
            <View style={s.pickerHeader}>
              <Text style={s.pickerTitle}>🏗️ Chantier</Text>
              <TouchableOpacity onPress={() => setShowChantier(false)}>
                <Text style={s.pickerClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={chantiers}
              keyExtractor={c => String(c.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[s.pickerItem, chantier?.id === item.id && s.pickerItemActive]}
                  onPress={() => { setChantier(item); setShowChantier(false) }}
                >
                  <Text style={[s.pickerItemTxt, chantier?.id === item.id && s.pickerItemTxtActive]}>
                    {item.nom}
                  </Text>
                  {item.localisation ? <Text style={s.pickerItemSub}>📍 {item.localisation}</Text> : null}
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={s.pickerEmpty}>Aucun chantier actif</Text>}
            />
            <TouchableOpacity
              style={[s.pickerItem, !chantier && s.pickerItemActive]}
              onPress={() => { setChantier(null); setShowChantier(false) }}
            >
              <Text style={[s.pickerItemTxt, !chantier && s.pickerItemTxtActive]}>— Aucun chantier —</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  )
}

// ── Écran principal ───────────────────────────────────────────
export default function DemandesChef() {
  const [demandes,      setDemandes]      = useState([])
  const [chantiers,     setChantiers]     = useState([])
  const [loading,        setLoading]       = useState(true)
  const [refreshing,     setRefreshing]    = useState(false)
  const [showCreer,      setShowCreer]     = useState(false)
  const [soumettreItem,  setSoumettreItem] = useState(null)
  const [filtreStatut,   setFiltreStatut]  = useState("tous")

  const load = useCallback(async () => {
    try {
      const res  = await api.get("/demandes")
      const data = res.data?.data ?? res.data ?? []
      setDemandes(Array.isArray(data) ? data : [])
    } catch (e) {
      console.log("Demandes error:", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    api.get("/chantiers/actifs")
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : (res.data?.data ?? [])
        setChantiers(data)
      })
      .catch(() => {})
  }, [])

  useEffect(() => { load() }, [load])

  const onRefresh = () => { setRefreshing(true); load() }

  const deleteDemande = async (item) => {
    try {
      await api.delete(`/demandes/${item.id}`)
      setDemandes(prev => prev.filter(d => d.id !== item.id))
    } catch (e) {
      console.log("Delete error:", e)
    }
  }

  const filtres = ["tous", "brouillon", "soumis", "valide", "rejete"]
  const filtered = filtreStatut === "tous"
    ? demandes
    : demandes.filter(d => d.statut === filtreStatut)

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
        <View>
          <Text style={s.title}>Mes Demandes</Text>
          <Text style={s.subtitle}>{demandes.length} demande(s)</Text>
        </View>
        <TouchableOpacity style={s.btnNew} onPress={() => setShowCreer(true)}>
          <Text style={s.btnNewTxt}>+ Brouillon</Text>
        </TouchableOpacity>
      </View>

      {/* Filtres */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filtreScroll} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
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
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={d => String(d.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#15803d"]} tintColor="#15803d" />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📝</Text>
            <Text style={s.emptyTxt}>Aucune demande</Text>
            <TouchableOpacity style={s.btnNew} onPress={() => setShowCreer(true)}>
              <Text style={s.btnNewTxt}>+ Créer un brouillon</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <DemandeCard
            item={item}
            onSoumettre={d => setSoumettreItem(d)}
            onDelete={deleteDemande}
          />
        )}
        contentContainerStyle={{ padding: 12, gap: 10, flexGrow: 1 }}
      />

      <ModalCreer
        visible={showCreer}
        chantiers={chantiers}
        onClose={() => setShowCreer(false)}
        onSuccess={load}
      />
      <ModalSoumettre
        visible={!!soumettreItem}
        demande={soumettreItem}
        chantiers={chantiers}
        onClose={() => setSoumettreItem(null)}
        onSuccess={load}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: "#f9fafb" },
  center:           { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingTxt:       { fontSize: 13, color: "#6b7280" },
  header:           { backgroundColor: "#15803d", padding: 20, paddingTop: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title:            { fontSize: 20, fontWeight: "800", color: "#fff" },
  subtitle:         { fontSize: 12, color: "#bbf7d0", marginTop: 2 },
  btnNew:           { backgroundColor: "#fff", borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  btnNewTxt:        { fontSize: 13, color: "#15803d", fontWeight: "800" },
  filtreScroll:     { flexGrow: 0, flexShrink: 0, backgroundColor: "#fff", borderBottomWidth: 1, borderColor: "#f0fdf4" },
  filtrePill:       { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: "#f3f4f6" },
  filtrePillActive: { backgroundColor: "#15803d" },
  filtreTxt:        { fontSize: 12, color: "#6b7280", fontWeight: "600" },
  filtreTxtActive:  { color: "#fff" },
  card:             { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#e5e7eb" },
  cardHeader:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  cardRef:          { fontSize: 12, fontWeight: "700", color: "#6b7280" },
  cardObjet:        { fontSize: 15, fontWeight: "700", color: "#111827", marginBottom: 4 },
  cardDesc:         { fontSize: 12, color: "#6b7280", marginBottom: 8 },
  cardFooter:       { flexDirection: "row", justifyContent: "flex-end", marginTop: 4 },
  cardDate:         { fontSize: 11, color: "#9ca3af" },
  cardActions:      { flexDirection: "row", gap: 8, marginTop: 10, alignItems: "center" },
  btnSoumettre:     { flex: 1, backgroundColor: "#15803d", borderRadius: 8, paddingVertical: 8, alignItems: "center" },
  btnSoumettreText: { fontSize: 13, color: "#fff", fontWeight: "700" },
  btnDelete:        { backgroundColor: "#fef2f2", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  btnDeleteTxt:     { fontSize: 16 },
  rejetBox:         { backgroundColor: "#fef2f2", borderRadius: 8, padding: 8, marginTop: 8 },
  rejetTxt:         { fontSize: 12, color: "#b91c1c" },
  badge:            { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTxt:         { fontSize: 11, fontWeight: "700" },
  empty:            { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, paddingTop: 80 },
  emptyIcon:        { fontSize: 48 },
  emptyTxt:         { fontSize: 14, color: "#9ca3af" },
  modalOverlay:     { flex: 1, backgroundColor: "#00000060", justifyContent: "flex-end" },
  modalBox:         { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 40 },
  modalTitle:       { fontSize: 18, fontWeight: "800", color: "#111827", marginBottom: 4 },
  modalSub:         { fontSize: 12, color: "#6b7280", marginBottom: 16 },
  label:            { fontSize: 12, fontWeight: "700", color: "#374151", marginBottom: 4, marginTop: 12 },
  input:            { backgroundColor: "#f9fafb", borderRadius: 10, borderWidth: 1, borderColor: "#e5e7eb", paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: "#111827" },
  errorTxt:         { fontSize: 12, color: "#b91c1c", marginTop: 8 },
  modalActions:     { flexDirection: "row", gap: 10, marginTop: 20 },
  btnCancel:        { flex: 1, backgroundColor: "#f3f4f6", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  btnCancelTxt:     { fontSize: 14, color: "#6b7280", fontWeight: "700" },
  btnConfirm:       { flex: 1, backgroundColor: "#15803d", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  btnConfirmTxt:    { fontSize: 14, color: "#fff", fontWeight: "800" },
  infoBox:          { backgroundColor: "#eff6ff", borderRadius: 10, borderWidth: 1, borderColor: "#bfdbfe", padding: 10, marginBottom: 8 },
  infoTxt:          { fontSize: 11, color: "#1d4ed8", lineHeight: 16 },
  // Selector
  selector:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#f9fafb", borderRadius: 10, borderWidth: 1, borderColor: "#e5e7eb", paddingHorizontal: 14, paddingVertical: 12, marginBottom: 4 },
  selectorVal:        { fontSize: 14, color: "#111827", flex: 1 },
  selectorPlaceholder:{ fontSize: 14, color: "#9ca3af", flex: 1 },
  selectorArrow:      { fontSize: 12, color: "#9ca3af" },
  // Picker modal
  pickerOverlay:      { flex: 1, backgroundColor: "#00000060", justifyContent: "flex-end" },
  pickerBox:          { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "70%", paddingBottom: 30 },
  pickerHeader:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderColor: "#f3f4f6" },
  pickerTitle:        { fontSize: 16, fontWeight: "800", color: "#111827" },
  pickerClose:        { fontSize: 18, color: "#9ca3af", fontWeight: "700" },
  pickerItem:         { padding: 16, borderBottomWidth: 1, borderColor: "#f9fafb" },
  pickerItemActive:   { backgroundColor: "#f0fdf4" },
  pickerItemTxt:      { fontSize: 14, color: "#111827", fontWeight: "600" },
  pickerItemTxtActive:{ color: "#15803d", fontWeight: "800" },
  pickerItemSub:      { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  pickerEmpty:        { padding: 20, textAlign: "center", color: "#9ca3af", fontSize: 13 },
  // Lignes (articles)
  lignesHeader:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  lignesTitle:        { fontSize: 11, fontWeight: "700", color: "#374151", textTransform: "uppercase", letterSpacing: 0.5 },
  addLigneTxt:        { fontSize: 12, color: "#15803d", fontWeight: "700" },
  ligneRow:           { flexDirection: "row", gap: 6, marginBottom: 6, alignItems: "center" },
  ligneDesignation:   { flex: 3 },
  ligneUnite:         { flex: 1 },
  ligneQte:           { flex: 1 },
  removeLigneBtn:     { padding: 6 },
  removeLigneTxt:     { fontSize: 18, color: "#dc2626", fontWeight: "700" },
})