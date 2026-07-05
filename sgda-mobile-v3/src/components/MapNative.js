import { useRef, useImperativeHandle, forwardRef } from "react"
import { View } from "react-native"
import { WebView } from "react-native-webview"

// ─── Polyline ────────────────────────────────────────────────────────────────
export const Polyline = () => null   // géré directement dans la WebView via postMessage

// ─── Marker ──────────────────────────────────────────────────────────────────
export const Marker  = () => null    // idem

// ─── MapView ─────────────────────────────────────────────────────────────────
const MapView = forwardRef(function MapView(
  { style, initialRegion, children, showsUserLocation },
  ref
) {
  const webRef = useRef(null)

  // Expose les mêmes méthodes que react-native-maps
  useImperativeHandle(ref, () => ({
    animateToRegion: ({ latitude, longitude, latitudeDelta, longitudeDelta }, duration) => {
      webRef.current?.injectJavaScript(`
        map.setView([${latitude}, ${longitude}], 14);
        true;
      `)
    },
    fitToCoordinates: (coords, { edgePadding, animated } = {}) => {
      if (!coords || coords.length < 2) return
      const latLngs = coords.map(c => [c.latitude, c.longitude])
      webRef.current?.injectJavaScript(`
        map.fitBounds(${JSON.stringify(latLngs)}, { padding: [60, 40] });
        true;
      `)
    },
  }))

  // Collecter les props des enfants (Marker, Polyline)
  const markers  = []
  const polylines = []

  const collectChildren = (nodes) => {
    if (!nodes) return
    const arr = Array.isArray(nodes) ? nodes : [nodes]
    arr.forEach(child => {
      if (!child || !child.type) return
      const name = child.type?.displayName || child.type?.name || ""
      if (name === "Marker" || child.type === Marker) {
        markers.push(child.props)
      } else if (name === "Polyline" || child.type === Polyline) {
        polylines.push(child.props)
      }
      if (child.props?.children) collectChildren(child.props.children)
    })
  }
  collectChildren(children)

  const lat = initialRegion?.latitude  ?? 33.5
  const lng = initialRegion?.longitude ?? -7.6
  const zoom = 6

  // Creuse récursivement dans les enfants React (View > Text > "🏗️")
  // pour récupérer la string finale, peu importe la profondeur d'imbrication.
  const extractText = (node) => {
    if (node == null) return ""
    if (typeof node === "string" || typeof node === "number") return String(node)
    if (Array.isArray(node)) return node.map(extractText).join("")
    if (node.props?.children !== undefined) return extractText(node.props.children)
    return ""
  }

  const markersJS = markers.map((m, i) => {
    if (!m?.coordinate) return ""
    const { latitude, longitude } = m.coordinate
    const title = m.title || ""
    const emoji = extractText(m.children) || "📍"
    return `
      L.marker([${latitude}, ${longitude}], {
        icon: L.divIcon({
          html: '<div style="font-size:28px;line-height:1">' + ${JSON.stringify(emoji)} + '</div>',
          iconSize: [36, 36],
          iconAnchor: [18, 18],
          className: ''
        })
      }).addTo(map).bindPopup(${JSON.stringify(title)});
    `
  }).join("\n")

  const polylinesJS = polylines.map((p, i) => {
    if (!p?.coordinates || p.coordinates.length < 2) return ""
    const latlngs = p.coordinates.map(c => [c.latitude, c.longitude])
    const color   = p.strokeColor || "#2563eb"
    const weight  = p.strokeWidth || 4
    const dash    = p.lineDashPattern ? "8,6" : ""
    return `
      L.polyline(${JSON.stringify(latlngs)}, {
        color: "${color}", weight: ${weight},
        dashArray: "${dash}"
      }).addTo(map);
    `
  }).join("\n")

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width:100%; height:100%; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: true }).setView([${lat}, ${lng}], ${zoom});

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19
    }).addTo(map);

    ${markersJS}
    ${polylinesJS}

    // Écouter les mises à jour depuis React Native
    document.addEventListener('message', function(e) {
      try {
        var msg = JSON.parse(e.data);
        if (msg.type === 'setView') {
          map.setView([msg.lat, msg.lng], msg.zoom || 14);
        }
        if (msg.type === 'fitBounds' && msg.bounds.length > 1) {
          map.fitBounds(msg.bounds, { padding: [60, 40] });
        }
        if (msg.type === 'updateMarkers') {
          // géré par reload via injectJavaScript
        }
      } catch(err) {}
    });
  </script>
</body>
</html>
  `

  return (
    <View style={style}>
      <WebView
        ref={webRef}
        source={{ html }}
        style={{ flex: 1 }}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["*"]}
        scrollEnabled={false}
        onMessage={() => {}}
      />
    </View>
  )
})

MapView.displayName = "MapView"
export default MapView