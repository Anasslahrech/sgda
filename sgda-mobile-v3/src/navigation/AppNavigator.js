import { useState, useEffect } from "react"
import { NavigationContainer } from "@react-navigation/native"
import { createStackNavigator } from "@react-navigation/stack"
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
import { Text, TouchableOpacity, Alert, View, StyleSheet } from "react-native"
import "react-native-gesture-handler"
import { logout } from "../services/auth"
import api from "../services/api"

import LoginScreen       from "../screens/LoginScreen"
import ProfileScreen     from "../screens/ProfileScreen"
import MesLivraisons     from "../screens/livreur/MesLivraisons"
import TrackingScreen    from "../screens/livreur/TrackingScreen"
import SignatureScreen   from "../screens/livreur/SignatureScreen"
import CarteTracking     from "../screens/chef/CarteTracking"
import DashboardChef     from "../screens/chef/DashboardChef"
import NotificationsChef from "../screens/chef/NotificationsChef"
import DemandesChef      from "../screens/chef/DemandesChef"
import ChantiersChef     from "../screens/chef/ChantiersChef"
import FournisseursChef  from "../screens/chef/FournisseursChef"

const Stack = createStackNavigator()
const Tab   = createBottomTabNavigator()

function BadgeIcon({ emoji, count }) {
  return (
    <View>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      {count > 0 && (
        <View style={nav.badge}>
          <Text style={nav.badgeTxt}>{count > 99 ? "99+" : count}</Text>
        </View>
      )}
    </View>
  )
}

function LivreurTabs() {
  return (
    <Tab.Navigator screenOptions={{
      tabBarActiveTintColor: "#15803d",
      tabBarStyle: { borderTopColor: "#e5e7eb" },
      headerStyle: { backgroundColor: "#15803d" },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "800" },
    }}>
      <Tab.Screen
        name="MesLivraisons"
        component={MesLivraisons}
        options={{
          title: "Mes Livraisons",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>📦</Text>,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: "Mon Profil",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>👤</Text>,
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  )
}

function ChefTabs() {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res  = await api.get("/notifications")
        const data = res.data?.notifications?.data ?? res.data?.data ?? []
        setUnreadCount(data.filter(n => !n.read && !n.read_at).length)
      } catch {}
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <Tab.Navigator screenOptions={{
      tabBarActiveTintColor: "#15803d",
      tabBarInactiveTintColor: "#9ca3af",
      tabBarStyle: {
        borderTopColor: "#e5e7eb",
        backgroundColor: "#fff",
        paddingBottom: 4,
        height: 58,
      },
      headerStyle: { backgroundColor: "#15803d" },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "800" },
    }}>
      <Tab.Screen
        name="Dashboard"
        component={DashboardChef}
        options={{
          title: "Dashboard",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>📊</Text>,
        }}
      />
      <Tab.Screen
        name="CarteTracking"
        component={CarteTracking}
        options={{
          title: "Carte GPS",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🗺️</Text>,
        }}
      />
      <Tab.Screen
        name="Demandes"
        component={DemandesChef}
        options={{
          title: "Demandes",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>📝</Text>,
        }}
      />
      <Tab.Screen
        name="Chantiers"
        component={ChantiersChef}
        options={{
          title: "Chantiers",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🏗️</Text>,
        }}
      />
      <Tab.Screen
        name="Fournisseurs"
        component={FournisseursChef}
        options={{
          title: "Fournisseurs",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>🏭</Text>,
        }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationsChef}
        options={{
          title: "Notifs",
          tabBarIcon: () => <BadgeIcon emoji="🔔" count={unreadCount} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: "Profil",
          tabBarIcon: () => <Text style={{ fontSize: 22 }}>👤</Text>,
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  )
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{
        headerStyle: { backgroundColor: "#15803d" },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "800" },
      }}>
        <Stack.Screen name="Login"       component={LoginScreen}    options={{ headerShown: false }} />
        <Stack.Screen name="LivreurTabs" component={LivreurTabs}    options={{ headerShown: false }} />
        <Stack.Screen name="ChefTabs"    component={ChefTabs}       options={{ headerShown: false }} />
        <Stack.Screen name="Tracking"    component={TrackingScreen} options={{ title: "Tracking GPS" }} />
        <Stack.Screen name="Signature"   component={SignatureScreen} options={{ title: "Signature" }} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

const nav = StyleSheet.create({
  badge:    { position: "absolute", top: -4, right: -6, backgroundColor: "#b91c1c", borderRadius: 10, minWidth: 16, height: 16, justifyContent: "center", alignItems: "center", paddingHorizontal: 3 },
  badgeTxt: { fontSize: 9, color: "#fff", fontWeight: "800" },
})