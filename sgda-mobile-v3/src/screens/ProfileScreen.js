import { useState, useEffect } from "react"
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator
} from "react-native"
import * as LocalAuthentication from "expo-local-authentication"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { logout, saveBioCredentials, getBioCredentials, disableBio } from "../services/auth"
import api from "../services/api"

export default function ProfileScreen({ navigation }) {
  const [user,         setUser]         = useState(null)
  const [name,         setName]         = useState("")
  const [email,        setEmail]        = useState("")
  const [phone,        setPhone]        = useState("")
  const [oldPassword,  setOldPassword]  = useState("")
  const [newPassword,  setNewPassword]  = useState("")
  const [confirmPwd,   setConfirmPwd]   = useState("")
  const [bioAvailable, setBioAvailable] = useState(false)
  const [bioEnabled,   setBioEnabled]   = useState(false)
  const [bioType,      setBioType]      = useState("Biométrie")
  const [loading,      setLoading]      = useState(false)
  const [section,      setSection]      = useState("info") // "info" | "password" | "bio"

  useEffect(() => {
    loadUser()
    checkBio()
  }, [])

  const loadUser = async () => {
    const stored = await AsyncStorage.getItem("user")
    if (stored) {
      const u = JSON.parse(stored)
      setUser(u)
      setName(u.name  || "")
      setEmail(u.email || "")
      setPhone(u.phone || "")
    }
  }

  const checkBio = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync()
      const enrolled   = await LocalAuthentication.isEnrolledAsync()
      if (compatible && enrolled) {
        setBioAvailable(true)
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync()
        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBioType("Face ID")
        } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBioType("Empreinte digitale")
        }
        const { enabled } = await getBioCredentials()
        setBioEnabled(enabled)
      }
    } catch {}
  }

  // ── Mise à jour infos ────────────────────────────────────────
  const handleUpdateInfo = async () => {
    if (!name || !email) return Alert.alert("Erreur", "Nom et email obligatoires")
    setLoading(true)
    try {
      const res = await api.put("/profile", { name, email, phone })
      const updated = { ...user, name, email, phone }
      await AsyncStorage.setItem("user", JSON.stringify(updated))
      setUser(updated)
      Alert.alert("Succès", "Profil mis à jour")
    } catch (err) {
      Alert.alert("Erreur", err.response?.data?.message || "Impossible de mettre à jour")
    } finally {
      setLoading(false)
    }
  }

  // ── Changement mot de passe ──────────────────────────────────
  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPwd)
      return Alert.alert("Erreur", "Remplissez tous les champs")
    if (newPassword !== confirmPwd)
      return Alert.alert("Erreur", "Les mots de passe ne correspondent pas")
    if (newPassword.length < 6)
      return Alert.alert("Erreur", "Minimum 6 caractères")
    setLoading(true)
    try {
      await api.put("/profile/password", {
        current_password: oldPassword,
        password:         newPassword,
        password_confirmation: confirmPwd,
      })
      setOldPassword("")
      setNewPassword("")
      setConfirmPwd("")
      Alert.alert("Succès", "Mot de passe modifié")
    } catch (err) {
      Alert.alert("Erreur", err.response?.data?.message || "Mot de passe actuel incorrect")
    } finally {
      setLoading(false)
    }
  }

  // ── Biométrie ────────────────────────────────────────────────
  const handleEnableBio = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Confirmer votre identité",
      cancelLabel:   "Annuler",
    })
    if (!result.success) return
    const { email: storedEmail, password: storedPwd } = await getBioCredentials()
    if (storedEmail && storedPwd) {
      await saveBioCredentials(storedEmail, storedPwd)
    } else {
      Alert.alert("Info", "Reconnectez-vous une fois pour activer " + bioType)
      return
    }
    setBioEnabled(true)
    Alert.alert("Activé", bioType + " activé avec succès")
  }

  const handleDisableBio = async () => {
    Alert.alert("Désactiver " + bioType, "Confirmer ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Désactiver", style: "destructive", onPress: async () => {
        await disableBio()
        setBioEnabled(false)
        Alert.alert("Désactivé", bioType + " désactivé")
      }}
    ])
  }

  // ── Déconnexion ──────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert("Déconnexion", "Voulez-vous vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Déconnecter", style: "destructive", onPress: async () => {
        await logout()
        navigation.replace("Login")
      }}
    ])
  }

  const Tab = ({ id, label, emoji }) => (
    <TouchableOpacity
      style={[s.tab, section === id && s.tabActive]}
      onPress={() => setSection(id)}
    >
      <Text style={s.tabEmoji}>{emoji}</Text>
      <Text style={[s.tabTxt, section === id && s.tabTxtActive]}>{label}</Text>
    </TouchableOpacity>
  )

  return (
    <ScrollView style={s.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Avatar */}
      <View style={s.avatarBox}>
        <View style={s.avatar}>
          <Text style={s.avatarTxt}>{user?.name?.[0]?.toUpperCase() || "?"}</Text>
        </View>
        <Text style={s.userName}>{user?.name}</Text>
        <Text style={s.userRole}>{user?.role === "chef_chantier" ? "Chef de Chantier" : "Livreur"}</Text>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        <Tab id="info"     label="Infos"       emoji="👤" />
        <Tab id="password" label="Mot de passe" emoji="🔒" />
        <Tab id="bio"      label={bioType}      emoji="🔑" />
      </View>

      {/* Section Infos */}
      {section === "info" && (
        <View style={s.card}>
          <Text style={s.cardTitle}>Informations personnelles</Text>
          <Text style={s.label}>Nom complet</Text>
          <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Nom" placeholderTextColor="#9ca3af" />
          <Text style={s.label}>Email</Text>
          <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" placeholderTextColor="#9ca3af" />
          <Text style={s.label}>Téléphone</Text>
          <TextInput style={s.input} value={phone} onChangeText={setPhone} placeholder="06XXXXXXXX" keyboardType="phone-pad" placeholderTextColor="#9ca3af" />
          <TouchableOpacity style={s.btn} onPress={handleUpdateInfo} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Enregistrer</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* Section Mot de passe */}
      {section === "password" && (
        <View style={s.card}>
          <Text style={s.cardTitle}>Changer le mot de passe</Text>
          <Text style={s.label}>Mot de passe actuel</Text>
          <TextInput style={s.input} value={oldPassword} onChangeText={setOldPassword} secureTextEntry placeholder="••••••••" placeholderTextColor="#9ca3af" />
          <Text style={s.label}>Nouveau mot de passe</Text>
          <TextInput style={s.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="••••••••" placeholderTextColor="#9ca3af" />
          <Text style={s.label}>Confirmer</Text>
          <TextInput style={s.input} value={confirmPwd} onChangeText={setConfirmPwd} secureTextEntry placeholder="••••••••" placeholderTextColor="#9ca3af" />
          <TouchableOpacity style={s.btn} onPress={handleChangePassword} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Modifier</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* Section Biométrie */}
      {section === "bio" && (
        <View style={s.card}>
          <Text style={s.cardTitle}>{bioType}</Text>
          {!bioAvailable ? (
            <Text style={s.noSupport}>Votre appareil ne supporte pas la biométrie</Text>
          ) : (
            <>
              <View style={s.bioStatus}>
                <Text style={s.bioStatusTxt}>
                  {bioEnabled ? "✅ " + bioType + " activé" : "❌ " + bioType + " désactivé"}
                </Text>
              </View>
              <Text style={s.bioDesc}>
                {bioEnabled
                  ? "Vous pouvez vous connecter rapidement sans saisir votre mot de passe."
                  : "Activez " + bioType + " pour vous connecter plus rapidement."}
              </Text>
              {bioEnabled ? (
                <TouchableOpacity style={s.btnDanger} onPress={handleDisableBio}>
                  <Text style={s.btnTxt}>Désactiver {bioType}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={s.btn} onPress={handleEnableBio}>
                  <Text style={s.btnTxt}>Activer {bioType}</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      )}

      {/* Déconnexion */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
        <Text style={s.logoutTxt}>🚪 Se déconnecter</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: "#f0fdf4" },
  avatarBox:      { alignItems: "center", paddingVertical: 28, backgroundColor: "#15803d" },
  avatar:         { width: 80, height: 80, borderRadius: 40, backgroundColor: "#fff", justifyContent: "center", alignItems: "center", marginBottom: 10 },
  avatarTxt:      { fontSize: 36, fontWeight: "800", color: "#15803d" },
  userName:       { fontSize: 20, fontWeight: "800", color: "#fff" },
  userRole:       { fontSize: 13, color: "#bbf7d0", marginTop: 4 },
  tabs:           { flexDirection: "row", backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  tab:            { flex: 1, alignItems: "center", paddingVertical: 12 },
  tabActive:      { borderBottomWidth: 2, borderBottomColor: "#15803d" },
  tabEmoji:       { fontSize: 20 },
  tabTxt:         { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  tabTxtActive:   { color: "#15803d", fontWeight: "700" },
  card:           { margin: 16, backgroundColor: "#fff", borderRadius: 16, padding: 20, elevation: 2 },
  cardTitle:      { fontSize: 16, fontWeight: "800", color: "#15803d", marginBottom: 16 },
  label:          { fontSize: 13, color: "#6b7280", marginBottom: 6 },
  input:          { borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 10, padding: 13, fontSize: 15, color: "#111827", marginBottom: 14 },
  btn:            { backgroundColor: "#15803d", borderRadius: 10, padding: 15, alignItems: "center", marginTop: 4 },
  btnDanger:      { backgroundColor: "#b91c1c", borderRadius: 10, padding: 15, alignItems: "center", marginTop: 4 },
  btnTxt:         { color: "#fff", fontWeight: "700", fontSize: 15 },
  bioStatus:      { backgroundColor: "#f0fdf4", borderRadius: 10, padding: 14, alignItems: "center", marginBottom: 12 },
  bioStatusTxt:   { fontSize: 15, fontWeight: "700", color: "#111827" },
  bioDesc:        { fontSize: 13, color: "#6b7280", textAlign: "center", marginBottom: 16, lineHeight: 20 },
  noSupport:      { fontSize: 14, color: "#9ca3af", textAlign: "center", padding: 20 },
  logoutBtn:      { margin: 16, backgroundColor: "#fff", borderRadius: 12, padding: 16, alignItems: "center", borderWidth: 1, borderColor: "#fca5a5" },
  logoutTxt:      { color: "#b91c1c", fontWeight: "700", fontSize: 15 },
})