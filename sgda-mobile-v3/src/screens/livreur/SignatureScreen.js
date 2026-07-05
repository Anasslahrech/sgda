import { useRef, useState } from "react"
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image, ScrollView } from "react-native"
import SignatureCanvas from "react-native-signature-canvas"
import AsyncStorage from "@react-native-async-storage/async-storage"
import * as ImagePicker from "expo-image-picker"
import api from "../../services/api"

export default function Signature({ route, navigation }) {
  const { livraison } = route.params
  const sigRef  = useRef(null)
  const [saving,  setSaving]  = useState(false)
  const [signed,  setSigned]  = useState(false)
  const [photo,   setPhoto]   = useState(null)
  const [photoUploading, setPhotoUploading] = useState(false)

  // ── Prendre une photo (caméra directe) ───────────────────────
  const prendrePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync()
      if (status !== "granted") {
        Alert.alert("Permission refusee", "Autorisez l'acces a la camera")
        return
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        base64: true,
      })
      if (!result.canceled && result.assets?.[0]) {
        const asset  = result.assets[0]
        const base64 = `data:image/jpeg;base64,${asset.base64}`
        setPhoto(base64)
        await envoyerPhoto(base64)
      }
    } catch (e) {
      console.log("Erreur camera:", e)
      Alert.alert("Erreur", "Impossible d'ouvrir l'appareil photo : " + (e?.message ?? "erreur inconnue"))
    }
  }

  // ── Choisir une photo depuis la galerie ──────────────────────
  const choisirDepuisGalerie = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (status !== "granted") {
        Alert.alert("Permission refusee", "Autorisez l'acces a la galerie")
        return
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        base64: true,
      })
      if (!result.canceled && result.assets?.[0]) {
        const asset  = result.assets[0]
        const base64 = `data:image/jpeg;base64,${asset.base64}`
        setPhoto(base64)
        await envoyerPhoto(base64)
      }
    } catch (e) {
      console.log("Erreur galerie:", e)
      Alert.alert("Erreur", "Impossible d'ouvrir la galerie : " + (e?.message ?? "erreur inconnue"))
    }
  }

  const envoyerPhoto = async (base64) => {
    setPhotoUploading(true)
    try {
      await api.post(`/tracking/livraisons/${livraison.id}/photo`, { photo: base64 })
    } catch (e) {
      console.log("ERREUR PHOTO:", JSON.stringify(e.response?.data ?? e.message))
      Alert.alert("Erreur", `${e.response?.status ?? 'NO_STATUS'}: ${e.response?.data?.error ?? e.message}`)
    } finally {
      setPhotoUploading(false)
    }
  }

  // ── Signature ────────────────────────────────────────────────
  const handleSignature = async (signature) => {
    setSaving(true)
    try {
      const token = await AsyncStorage.getItem("token")
      if (!token) {
        Alert.alert("Erreur", "Token manquant - veuillez vous reconnecter")
        return
      }
      await api.post(`/tracking/livraisons/${livraison.id}/signature`, {
        signature,
        type: "responsable",
      })
      setSigned(true)
    } catch (error) {
      Alert.alert("Erreur", error.response?.data?.error ?? "Impossible d'enregistrer la signature")
    } finally {
      setSaving(false)
    }
  }

  const confirmerSignature = () => sigRef.current?.readSignature()
  const effacerSignature   = () => sigRef.current?.clearSignature()

  // ── Ecran succès ─────────────────────────────────────────────
  if (signed) {
    return (
      <View style={s.successContainer}>
        <View style={s.successCard}>
          <Text style={s.successEmoji}>{"\uD83C\uDF89"}</Text>
          <Text style={s.successTitle}>Livraison confirmee !</Text>
          <Text style={s.successSub}>Signature et photo enregistrees avec succes.</Text>
          <View style={s.infoBox}>
            <Text style={s.infoRow}>{"\uD83D\uDCCB"} {livraison.reference}</Text>
            <Text style={s.infoRow}>{"\uD83D\uDCCD"} {livraison.chantier ?? "-"}</Text>
            {photo && <Text style={s.infoRow}>{"\uD83D\uDCF7"} Photo jointe</Text>}
          </View>
          <TouchableOpacity style={s.btnTerminer} onPress={() => navigation.popToTop()}>
            <Text style={s.btnTerminerTxt}>Terminer</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={{ flexGrow: 1 }}>
      <Text style={s.title}>{"\uD83D\uDCDD"} Confirmation de livraison</Text>
      <Text style={s.sub}>{livraison.reference} - {livraison.chantier ?? "-"}</Text>

      {/* ── Section Photo ── */}
      <View style={s.photoSection}>
        <Text style={s.sectionLabel}>{"\uD83D\uDCF7"} Photo de livraison</Text>

        {photo ? (
          <View style={s.photoPreview}>
            <Image source={{ uri: photo }} style={s.photoImg} resizeMode="cover" />
            <View style={s.photoActions}>
              <View style={s.photoBadge}>
                <Text style={s.photoBadgeTxt}>
                  {photoUploading ? "Envoi..." : "\u2705 Photo enregistree"}
                </Text>
              </View>
              <TouchableOpacity style={s.btnReprendre} onPress={prendrePhoto}>
                <Text style={s.btnReprendreTxt}>{"\uD83D\uDD04"} Reprendre</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <TouchableOpacity style={s.btnPhoto} onPress={prendrePhoto}>
              <Text style={s.btnPhotoEmoji}>{"\uD83D\uDCF7"}</Text>
              <Text style={s.btnPhotoTxt}>Prendre une photo</Text>
              <Text style={s.btnPhotoSub}>Preuve de livraison (recommande)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnGaleries} onPress={choisirDepuisGalerie}>
              <Text style={s.btnGaleriesTxt}>{"\uD83D\uDDBC\uFE0F"} Choisir depuis la galerie</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* ── Section Signature ── */}
      <Text style={s.sectionLabel}>{"\u270F\uFE0F"} Signature du responsable</Text>
      <Text style={s.sigHint}>Signez dans l'espace ci-dessous</Text>

      <View style={s.sigContainer}>
        <SignatureCanvas
          ref={sigRef}
          onOK={handleSignature}
          onEmpty={() => Alert.alert("Vide", "Veuillez signer avant de confirmer")}
          descriptionText=""
          clearText="Effacer"
          confirmText="Valider"
          trimWhitespace
          webStyle={`
            .m-signature-pad { box-shadow: none; border: none; height: 100%; }
            .m-signature-pad--footer { display: none; }
            .m-signature-pad--body { border: none; }
          `}
        />
      </View>

      <View style={s.btns}>
        <TouchableOpacity style={s.btnEffacer} onPress={effacerSignature}>
          <Text style={s.btnEffacerTxt}>{"\uD83D\uDDD1\uFE0F"} Effacer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.btnConfirmer} onPress={confirmerSignature} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnConfirmerTxt}>{"\u2705"} Confirmer</Text>}
        </TouchableOpacity>
      </View>

      {saving && (
        <View style={s.saving}>
          <ActivityIndicator color="#15803d" size="large" />
          <Text style={s.savingTxt}>Enregistrement...</Text>
        </View>
      )}
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: "#f0fdf4" },
  title:            { fontSize: 20, fontWeight: "800", color: "#15803d", padding: 16, paddingBottom: 4 },
  sub:              { fontSize: 13, color: "#6b7280", paddingHorizontal: 16, marginBottom: 12 },
  sectionLabel:     { fontSize: 13, fontWeight: "700", color: "#374151", paddingHorizontal: 16, marginTop: 8, marginBottom: 6 },
  sigHint:          { fontSize: 11, color: "#9ca3af", paddingHorizontal: 16, marginBottom: 8 },

  // Photo
  photoSection:     { marginHorizontal: 16, marginBottom: 12 },
  btnPhoto:         { backgroundColor: "#fff", borderRadius: 16, padding: 20, alignItems: "center", borderWidth: 2, borderColor: "#bbf7d0", borderStyle: "dashed", gap: 4 },
  btnPhotoEmoji:    { fontSize: 40 },
  btnPhotoTxt:      { fontSize: 15, fontWeight: "700", color: "#15803d" },
  btnPhotoSub:      { fontSize: 11, color: "#9ca3af" },
  photoPreview:     { borderRadius: 16, overflow: "hidden", backgroundColor: "#fff" },
  photoImg:         { width: "100%", height: 200 },
  photoActions:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 10 },
  photoBadge:       { backgroundColor: "#f0fdf4", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  photoBadgeTxt:    { fontSize: 12, color: "#15803d", fontWeight: "700" },
  btnReprendre:     { backgroundColor: "#eff6ff", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5 },
  btnReprendreTxt:  { fontSize: 12, color: "#1d4ed8", fontWeight: "700" },
  btnGaleries:      { alignItems: "center", paddingVertical: 10 },
  btnGaleriesTxt:   { fontSize: 13, color: "#6b7280", fontWeight: "600" },

  // Signature
  sigContainer:     { height: 220, backgroundColor: "#fff", marginHorizontal: 16, borderRadius: 16, overflow: "hidden", elevation: 4, shadowColor: "#000", shadowOpacity: .08, shadowRadius: 8, marginBottom: 12 },
  btns:             { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  btnEffacer:       { flex: 1, backgroundColor: "#fee2e2", borderRadius: 12, padding: 14, alignItems: "center" },
  btnEffacerTxt:    { color: "#dc2626", fontWeight: "700", fontSize: 15 },
  btnConfirmer:     { flex: 2, backgroundColor: "#15803d", borderRadius: 12, padding: 14, alignItems: "center" },
  btnConfirmerTxt:  { color: "#fff", fontWeight: "700", fontSize: 15 },
  saving:           { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#00000040", justifyContent: "center", alignItems: "center" },
  savingTxt:        { color: "#fff", fontSize: 16, fontWeight: "700", marginTop: 12 },

  // Succes
  successContainer: { flex: 1, backgroundColor: "#f0fdf4", justifyContent: "center", padding: 24 },
  successCard:      { backgroundColor: "#fff", borderRadius: 20, padding: 28, alignItems: "center", elevation: 4, shadowColor: "#000", shadowOpacity: .08, shadowRadius: 12 },
  successEmoji:     { fontSize: 64, marginBottom: 16 },
  successTitle:     { fontSize: 24, fontWeight: "800", color: "#15803d", marginBottom: 8 },
  successSub:       { fontSize: 14, color: "#6b7280", marginBottom: 24, textAlign: "center" },
  infoBox:          { backgroundColor: "#f0fdf4", borderRadius: 12, padding: 16, width: "100%", marginBottom: 24, gap: 10 },
  infoRow:          { fontSize: 14, color: "#374151", fontWeight: "600" },
  btnTerminer:      { backgroundColor: "#15803d", borderRadius: 14, padding: 16, width: "100%", alignItems: "center" },
  btnTerminerTxt:   { color: "#fff", fontSize: 16, fontWeight: "800" },
})