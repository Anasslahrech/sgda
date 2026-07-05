// src/services/pushNotifications.js
import * as Notifications from "expo-notifications"
import * as Device from "expo-device"
import { Platform } from "react-native"
import api from "./api"
import AsyncStorage from "@react-native-async-storage/async-storage"

// ── Configuration handler ─────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge:  true,
  }),
})

// ── Enregistrement du token Expo Push ────────────────────────
export async function registerPushToken() {
  if (!Device.isDevice) {
    console.log("Push notifications: émulateur détecté, token simulé")
    return null
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  let finalStatus = existingStatus

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }

  if (finalStatus !== "granted") {
    console.log("Permission notifications refusée")
    return null
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("sgda", {
      name:       "SGDA",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#15803d",
    })
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: "7c6c5bec-8c0b-4320-9fa8-27972f53fe39",
    })
    const token = tokenData.data

    // Sauvegarder localement
    await AsyncStorage.setItem("expo_push_token", token)

    // Envoyer au backend
    await api.post("/auth/mobile/push-token", { token })

    console.log("Push token enregistré:", token)
    return token
  } catch (e) {
    console.log("Erreur enregistrement push token:", e)
    return null
  }
}

// ── Écouter les notifications reçues ─────────────────────────
export function setupNotificationListeners(onNotification, onResponse) {
  // Notification reçue en foreground
  const foregroundSub = Notifications.addNotificationReceivedListener(notification => {
    console.log("Notification reçue:", notification)
    onNotification?.(notification)
  })

  // Utilisateur tape sur la notification
  const responseSub = Notifications.addNotificationResponseReceivedListener(response => {
    const data = response.notification.request.content.data
    console.log("Notification cliquée:", data)
    onResponse?.(data)
  })

  return () => {
    foregroundSub.remove()
    responseSub.remove()
  }
}

// ── Envoyer une notification locale ──────────────────────────
export async function sendLocalNotification(title, body, data = {}) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
    },
    trigger: null, // immédiat
  })
}