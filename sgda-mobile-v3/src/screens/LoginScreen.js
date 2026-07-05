import { useState, useEffect, useCallback } from "react"
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform
} from "react-native"
import * as LocalAuthentication from "expo-local-authentication"
import { login, saveBioCredentials, getBioCredentials, disableBio } from "../services/auth"

export default function LoginScreen({ navigation }) {
  const [email,        setEmail]        = useState("")
  const [password,     setPassword]     = useState("")
  const [loading,      setLoading]      = useState(false)
  const [showPwd,      setShowPwd]      = useState(false)
  const [bioAvailable, setBioAvailable] = useState(false)
  const [bioEnabled,   setBioEnabled]   = useState(false)
  const [bioLoading,   setBioLoading]   = useState(false)
  const [bioType,      setBioType]      = useState("biometrie")

  useEffect(() => {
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
          const { enabled, email: savedEmail } = await getBioCredentials()
          if (enabled && savedEmail) setBioEnabled(true)
        }
      } catch {}
    }
    checkBio()
  }, [])

  const navigateByRole = (user) => {
    if (user.role === "livreur") {
      navigation.replace("LivreurTabs")
    } else if (user.role === "chef_chantier") {
      navigation.replace("ChefTabs")
    } else {
      Alert.alert("Acces refuse", "Ce role n'est pas supporte dans l'app mobile")
    }
  }

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert("Erreur", "Remplissez tous les champs")
    setLoading(true)
    try {
      const user = await login(email, password)
      if (bioAvailable && !bioEnabled) {
        Alert.alert(
          "Activer " + bioType + " ?",
          "Connectez-vous plus rapidement la prochaine fois.",
          [
            { text: "Pas maintenant", style: "cancel", onPress: () => navigateByRole(user) },
            { text: "Activer", onPress: async () => {
              await saveBioCredentials(email, password)
              setBioEnabled(true)
              navigateByRole(user)
            }},
          ]
        )
      } else {
        navigateByRole(user)
      }
    } catch (err) {
      Alert.alert("Erreur", err.response?.data?.message || "Identifiants incorrects")
    } finally {
      setLoading(false)
    }
  }

  const handleBioLogin = useCallback(async () => {
    setBioLoading(true)
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage:         "Connexion SGDA",
        cancelLabel:           "Annuler",
        fallbackLabel:         "Mot de passe",
        disableDeviceFallback: false,
      })
      if (!result.success) {
        if (result.error !== "user_cancel") Alert.alert("Echec", "Authentification echouee.")
        return
      }
      const { email: savedEmail, password: savedPassword } = await getBioCredentials()
      if (!savedEmail || !savedPassword) {
        Alert.alert("Erreur", "Credentials introuvables. Reconnectez-vous manuellement.")
        await disableBio()
        setBioEnabled(false)
        return
      }
      const user = await login(savedEmail, savedPassword)
      navigateByRole(user)
    } catch (err) {
      Alert.alert("Erreur", err.response?.data?.message || "Connexion impossible")
    } finally {
      setBioLoading(false)
    }
  }, [bioType])

  useEffect(() => {
    if (bioEnabled && bioAvailable) {
      const timer = setTimeout(() => handleBioLogin(), 500)
      return () => clearTimeout(timer)
    }
  }, [bioEnabled, bioAvailable])

  const handleDisableBio = () => {
    Alert.alert(
      "Desactiver " + bioType,
      "Vous devrez vous reconnecter manuellement.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Desactiver", style: "destructive", onPress: async () => {
          await disableBio()
          setBioEnabled(false)
        }},
      ]
    )
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={s.card}>
        <Text style={s.logo}>SGDA</Text>
        <Text style={s.title}>Connexion</Text>
        <Text style={s.sub}>Livreur & Chef de Chantier</Text>

        <TextInput
          style={s.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor="#9ca3af"
        />
        <TextInput
          style={s.input}
          placeholder="Mot de passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPwd}
          placeholderTextColor="#9ca3af"
        />
        <TouchableOpacity onPress={() => setShowPwd(p => !p)} style={s.eyeBtn}>
          <Text style={s.eyeTxt}>{showPwd ? "Masquer" : "Afficher"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.btn} onPress={handleLogin} disabled={loading}>
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnTxt}>Se connecter</Text>}
        </TouchableOpacity>

        {bioAvailable && bioEnabled && (
          <TouchableOpacity style={s.btnBio} onPress={handleBioLogin} disabled={bioLoading}>
            {bioLoading
              ? <ActivityIndicator color="#15803d" size="small" />
              : <Text style={s.btnBioTxt}>
                  {bioType === "Face ID" ? "Face ID" : "Empreinte"} — Connexion rapide
                </Text>
            }
          </TouchableOpacity>
        )}

        {bioEnabled && (
          <TouchableOpacity onPress={handleDisableBio} style={s.disableBtn}>
            <Text style={s.disableTxt}>Desactiver {bioType}</Text>
          </TouchableOpacity>
        )}

        {bioAvailable && !bioEnabled && email.length > 0 && password.length > 0 && (
          <TouchableOpacity
            style={s.enableBtn}
            onPress={async () => {
              await saveBioCredentials(email, password)
              setBioEnabled(true)
              Alert.alert("Active", bioType + " active pour les prochaines connexions.")
            }}
          >
            <Text style={s.enableTxt}>Activer {bioType}</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: "#f0fdf4", justifyContent: "center", padding: 24 },
  card:       { backgroundColor: "#fff", borderRadius: 16, padding: 28, elevation: 4, shadowColor: "#000", shadowOpacity: .08, shadowRadius: 12 },
  logo:       { fontSize: 40, textAlign: "center", marginBottom: 8 },
  title:      { fontSize: 22, fontWeight: "800", color: "#15803d", textAlign: "center" },
  sub:        { fontSize: 13, color: "#6b7280", textAlign: "center", marginBottom: 28, marginTop: 4 },
  input:      { borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 10, padding: 14, fontSize: 15, marginBottom: 14, color: "#111827" },
  eyeBtn:     { alignSelf: "flex-end", marginTop: -6, marginBottom: 10 },
  eyeTxt:     { fontSize: 13, color: "#6b7280" },
  btn:        { backgroundColor: "#15803d", borderRadius: 10, padding: 16, alignItems: "center", marginTop: 8 },
  btnTxt:     { color: "#fff", fontWeight: "700", fontSize: 16 },
  btnBio:     { backgroundColor: "#f0fdf4", borderRadius: 10, padding: 14, alignItems: "center", marginTop: 12, borderWidth: 1, borderColor: "#bbf7d0" },
  btnBioTxt:  { fontSize: 15, fontWeight: "700", color: "#15803d" },
  disableBtn: { alignItems: "center", marginTop: 12 },
  disableTxt: { fontSize: 12, color: "#9ca3af" },
  enableBtn:  { alignItems: "center", marginTop: 12, backgroundColor: "#eff6ff", borderRadius: 10, padding: 10 },
  enableTxt:  { fontSize: 13, color: "#2563eb", fontWeight: "600" },
})
