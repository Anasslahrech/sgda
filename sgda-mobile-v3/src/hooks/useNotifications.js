// src/hooks/useNotifications.js
import { useEffect, useRef, useState } from "react"
import { AppState } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { getEcho } from "../services/echo"
import { registerPushToken, setupNotificationListeners, sendLocalNotification } from "../services/pushNotifications"

export default function useNotifications(navigation) {
  const [unread, setUnread]   = useState(0)
  const echoRef               = useRef(null)
  const channelRef            = useRef(null)
  const appState              = useRef(AppState.currentState)

  useEffect(() => {
    let cleanup = null

    const init = async () => {
      // 1. Enregistrer le token push
      await registerPushToken()

      // 2. Récupérer l'user depuis AsyncStorage
      const userStr = await AsyncStorage.getItem("user")
      if (!userStr) return
      const user = JSON.parse(userStr)

      // 3. Écouter le canal WebSocket privé
      try {
        let echo
      try { echo = getEcho() } catch { console.log('Echo init failed'); return }
        echoRef.current = echo

        const channel = echo.private(`notifications.${user.id}`)
        channelRef.current = channel

        channel.listen(".notification.new", async (data) => {
          console.log("Notification WebSocket reçue:", data)

          // Incrémenter le badge
          setUnread(prev => prev + 1)

          // Afficher notification locale si app en arrière-plan
          if (appState.current !== "active") {
            await sendLocalNotification(
              data.title ?? "SGDA",
              data.message ?? "",
              { link: data.link, type: data.type }
            )
          } else {
            // App en foreground → notification locale aussi
            await sendLocalNotification(
              data.title ?? "SGDA",
              data.message ?? "",
              { link: data.link, type: data.type }
            )
          }
        })
      } catch (e) {
        console.log("WebSocket non disponible:", e)
      }

      // 4. Écouter les taps sur notifications
      cleanup = setupNotificationListeners(
        null,
        (data) => {
          // Navigation selon le type
          if (!navigation) return
          const type = data?.type
          if (type === "bl_debloque") {
            navigation.navigate("LivreurTabs", { screen: "Livraisons" })
          } else if (type === "demande_validee" || type === "demande_rejetee") {
            navigation.navigate("ChefTabs", { screen: "Demandes" })
          }
        }
      )
    }

    init()

    // Surveiller l'état de l'app
    const appStateSub = AppState.addEventListener("change", nextState => {
      appState.current = nextState
    })

    return () => {
      cleanup?.()
      appStateSub.remove()
      if (channelRef.current) {
        try { echoRef.current?.leave(`notifications.${channelRef.current._name}`) } catch {}
      }
    }
  }, [])

  const resetUnread = () => setUnread(0)

  return { unread, resetUnread }
}