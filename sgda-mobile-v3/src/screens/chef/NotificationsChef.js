// C:\xampp\htdocs\PFEA\sgda-mobile-v3\src\screens\chef\NotificationsChef.js
import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator
} from "react-native"
import api from "../../services/api"

function NotifItem({ item, onRead, onDelete }) {
  const TYPE_MAP = {
    tracking: { icon: "🚚", color: "#d97706", bg: "#fffbeb" },
    info:     { icon: "ℹ️",  color: "#2563eb", bg: "#eff6ff" },
    success:  { icon: "✅", color: "#15803d", bg: "#f0fdf4" },
    warning:  { icon: "⚠️", color: "#d97706", bg: "#fffbeb" },
    error:    { icon: "🚨", color: "#b91c1c", bg: "#fef2f2" },
  }
  const cfg      = TYPE_MAP[item.type] ?? TYPE_MAP.info
  const isUnread = item.read === false || !item.read_at

  return (
    <View style={[s.card, isUnread && s.cardUnread, { borderLeftColor: cfg.color }]}>
      <View style={[s.iconBox, { backgroundColor: cfg.bg }]}>
        <Text style={s.iconTxt}>{item.icon ?? cfg.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.cardTitle, isUnread && s.cardTitleUnread]}>
          {item.title ?? "Notification"}
        </Text>
        <Text style={s.cardMsg} numberOfLines={2}>
          {item.message ?? ""}
        </Text>
        <Text style={s.cardTime}>
          {item.created_at ? new Date(item.created_at).toLocaleString("fr-MA") : ""}
        </Text>
      </View>
      <View style={s.actions}>
        {isUnread && (
          <TouchableOpacity style={s.btnRead} onPress={() => onRead(item.id)}>
            <Text style={s.btnReadTxt}>✓</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={s.btnDelete} onPress={() => onDelete(item.id)}>
          <Text style={s.btnDeleteTxt}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

export default function NotificationsChef() {
  const [notifs,      setNotifs]      = useState([])
  const [loading,     setLoading]     = useState(true)
  const [refreshing,  setRefreshing]  = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  const load = useCallback(async () => {
    try {
      const res  = await api.get("/notifications")
      // Structure réelle : { notifications: { current_page, data: [...] } }
      const data = res.data?.notifications?.data ?? []
      setNotifs(data)
      setUnreadCount(data.filter(n => n.read === false || !n.read_at).length)
    } catch (e) {
      console.log("Notifs error:", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [load])

  const onRefresh = () => { setRefreshing(true); load() }

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`)
      setNotifs(prev => prev.map(n =>
        n.id === id ? { ...n, read: true, read_at: new Date().toISOString() } : n
      ))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch {}
  }

  const markAllRead = async () => {
    try {
      await api.post("/notifications/read-all")
      setNotifs(prev => prev.map(n => ({
        ...n, read: true, read_at: n.read_at ?? new Date().toISOString()
      })))
      setUnreadCount(0)
    } catch {}
  }

  const deleteNotif = async (id) => {
    try {
      await api.delete(`/notifications/${id}`)
      setNotifs(prev => prev.filter(n => n.id !== id))
    } catch {}
  }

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
      <View style={s.header}>
        <View>
          <Text style={s.title}>Notifications</Text>
          <Text style={s.subtitle}>
            {unreadCount > 0 ? `${unreadCount} non lue(s)` : "Tout lu ✓"}
          </Text>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity style={s.btnReadAll} onPress={markAllRead}>
            <Text style={s.btnReadAllTxt}>Tout marquer lu</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={notifs}
        keyExtractor={n => String(n.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#15803d"]}
            tintColor="#15803d"
          />
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🔔</Text>
            <Text style={s.emptyTxt}>Aucune notification</Text>
          </View>
        }
        renderItem={({ item }) => (
          <NotifItem item={item} onRead={markRead} onDelete={deleteNotif} />
        )}
        contentContainerStyle={{ padding: 12, gap: 8, flexGrow: 1 }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container:       { flex: 1, backgroundColor: "#f9fafb" },
  center:          { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingTxt:      { fontSize: 13, color: "#6b7280" },
  header:          { backgroundColor: "#15803d", padding: 20, paddingTop: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title:           { fontSize: 20, fontWeight: "800", color: "#fff" },
  subtitle:        { fontSize: 12, color: "#bbf7d0", marginTop: 2 },
  btnReadAll:      { backgroundColor: "#ffffff30", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  btnReadAllTxt:   { fontSize: 11, color: "#fff", fontWeight: "700" },
  card:            { flexDirection: "row", backgroundColor: "#fff", borderRadius: 12, padding: 12, gap: 10, borderLeftWidth: 4 },
  cardUnread:      { backgroundColor: "#fafffe" },
  iconBox:         { width: 40, height: 40, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  iconTxt:         { fontSize: 18 },
  cardTitle:       { fontSize: 13, fontWeight: "600", color: "#374151" },
  cardTitleUnread: { fontWeight: "800", color: "#111827" },
  cardMsg:         { fontSize: 12, color: "#6b7280", marginTop: 2 },
  cardTime:        { fontSize: 10, color: "#9ca3af", marginTop: 4 },
  actions:         { justifyContent: "center", gap: 6 },
  btnRead:         { backgroundColor: "#f0fdf4", borderRadius: 6, width: 28, height: 28, justifyContent: "center", alignItems: "center" },
  btnReadTxt:      { fontSize: 12, color: "#15803d", fontWeight: "800" },
  btnDelete:       { backgroundColor: "#fef2f2", borderRadius: 6, width: 28, height: 28, justifyContent: "center", alignItems: "center" },
  btnDeleteTxt:    { fontSize: 12, color: "#b91c1c", fontWeight: "800" },
  empty:           { flex: 1, justifyContent: "center", alignItems: "center", gap: 8, paddingTop: 80 },
  emptyIcon:       { fontSize: 48 },
  emptyTxt:        { fontSize: 14, color: "#9ca3af" },
})