import axios from "axios"
import AsyncStorage from "@react-native-async-storage/async-storage"


const API_URL = "http://192.168.1.42:8000/api"


const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
  timeout: 15000,
})

api.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem("token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  async err => {
    if (err.response?.status === 401) {
      await AsyncStorage.removeItem("token")
    }
    return Promise.reject(err)
  }
)

export default api