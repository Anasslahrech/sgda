import AsyncStorage from "@react-native-async-storage/async-storage"
import api from "./api"

export const login = async (email, password) => {
  const res = await api.post("/auth/login", { email, password })
  const { token, user } = res.data
  await AsyncStorage.setItem("token", token)
  await AsyncStorage.setItem("user", JSON.stringify(user))
  return user
}

export const logout = async () => {
  try { await api.post("/auth/logout") } catch {}
  await AsyncStorage.removeItem("token")
  await AsyncStorage.removeItem("user")
}

export const getUser = async () => {
  const u = await AsyncStorage.getItem("user")
  return u ? JSON.parse(u) : null
}

// ── Biométrie ─────────────────────────────────────────────────
export const saveBioCredentials = async (email, password) => {
  await AsyncStorage.setItem("bio_email",    email)
  await AsyncStorage.setItem("bio_password", password)
  await AsyncStorage.setItem("bio_enabled",  "true")
}

export const getBioCredentials = async () => {
  const enabled  = await AsyncStorage.getItem("bio_enabled")
  const email    = await AsyncStorage.getItem("bio_email")
  const password = await AsyncStorage.getItem("bio_password")
  return { enabled: enabled === "true", email, password }
}

export const disableBio = async () => {
  await AsyncStorage.removeItem("bio_enabled")
  await AsyncStorage.removeItem("bio_email")
  await AsyncStorage.removeItem("bio_password")
}
