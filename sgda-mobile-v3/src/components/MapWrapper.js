import { Platform } from "react-native"

const Maps = Platform.OS === "web"
  ? require("./MapWeb")
  : require("./MapNative")

export default Maps.default
export const Marker   = Maps.Marker
export const Polyline = Maps.Polyline