import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import markerIconUrl from "leaflet/dist/images/marker-icon.png"
import markerIconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png"
import markerShadowUrl from "leaflet/dist/images/marker-shadow.png"
import { MapPinIcon } from "./Icons"

const pickerMarkerIcon = L.icon({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIconRetinaUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

const DEFAULT_COORDS = [24.8607, 67.0011] // Karachi default

function formatDisplayAddress(displayName, fallback) {
  if (!displayName) return fallback
  return displayName
    .split(",")
    .slice(0, 3)
    .map((part) => part.trim())
    .join(", ")
}

function formatPhotonAddress(props, fallback) {
  if (!props) return fallback
  const parts = [props.name, props.street, props.district || props.locality || props.city]
    .filter(Boolean)
    .map((p) => String(p).trim())
  const unique = [...new Set(parts)]
  return unique.length > 0 ? unique.join(", ") : fallback
}

export default function MapModal({
  initialCoords = DEFAULT_COORDS,
  searchQuery = "",
  searchTrigger = 0,
  onSelectVenue, // ({ venue, lat, lng }) => void
}) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)
  const onSelectVenueRef = useRef(onSelectVenue)
  const searchQueryRef = useRef(searchQuery)
  const lastInternalCoordsRef = useRef(null)

  const startLatLng =
    Array.isArray(initialCoords) &&
    initialCoords.length === 2 &&
    !Number.isNaN(Number(initialCoords[0])) &&
    !Number.isNaN(Number(initialCoords[1]))
      ? [Number(initialCoords[0]), Number(initialCoords[1])]
      : DEFAULT_COORDS

  const [selectedCoords, setSelectedCoords] = useState(startLatLng)
  const [loadingAddress, setLoadingAddress] = useState(false)
  const [searchError, setSearchError] = useState("")
  const [searchResults, setSearchResults] = useState([])

  useEffect(() => {
    onSelectVenueRef.current = onSelectVenue
  }, [onSelectVenue])

  useEffect(() => {
    searchQueryRef.current = searchQuery
  }, [searchQuery])

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current).setView(startLatLng, 13)

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map)

    const marker = L.marker(startLatLng, { draggable: true, icon: pickerMarkerIcon }).addTo(map)
    markerRef.current = marker

    const handlePickLocation = async (lat, lng) => {
      lastInternalCoordsRef.current = [lat, lng]
      setSelectedCoords([lat, lng])
      setSearchError("")
      marker.setLatLng([lat, lng])
      setLoadingAddress(true)

      let resolvedAddress = `${lat.toFixed(5)}, ${lng.toFixed(5)}`

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&accept-language=en&lat=${lat}&lon=${lng}`
        )
        const data = await res.json()
        if (data?.display_name) {
          resolvedAddress = formatDisplayAddress(data.display_name, resolvedAddress)
        }
      } catch {
        // Fallback to coordinate string if reverse geocode fails
      } finally {
        setLoadingAddress(false)
      }

      marker.bindPopup(resolvedAddress).openPopup()
      onSelectVenueRef.current?.({
        venue: resolvedAddress,
        lat,
        lng,
      })
    }

    map.on("click", (e) => {
      handlePickLocation(e.latlng.lat, e.latlng.lng)
    })

    marker.on("dragend", () => {
      const pos = marker.getLatLng()
      handlePickLocation(pos.lat, pos.lng)
    })

    mapInstanceRef.current = map

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize()
    })
    resizeObserver.observe(mapContainerRef.current)

    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 100)

    return () => {
      clearTimeout(timer)
      resizeObserver.disconnect()
      map.remove()
      mapInstanceRef.current = null
      markerRef.current = null
    }
  }, [])

  const selectLocationOnMap = (lat, lng, label) => {
    lastInternalCoordsRef.current = [lat, lng]
    setSelectedCoords([lat, lng])
    setSearchError("")
    if (markerRef.current && mapInstanceRef.current) {
      markerRef.current.setLatLng([lat, lng]).bindPopup(label).openPopup()
      mapInstanceRef.current.setView([lat, lng], 15)
      mapInstanceRef.current.invalidateSize()
    }
    onSelectVenueRef.current?.({
      venue: label,
      lat,
      lng,
    })
  }

  // Trigger forward geocode only when user explicitly clicks Locate or presses Enter
  useEffect(() => {
    const trimmed = searchQueryRef.current.trim()
    if (!searchTrigger || !trimmed || !mapInstanceRef.current || !markerRef.current) return
    let active = true

    const locateQuery = async () => {
      setLoadingAddress(true)
      setSearchError("")
      setSearchResults([])

      const cleaned = trimmed.replace(/,/g, " ").replace(/\s+/g, " ").trim()
      const biasedQuery = cleaned.toLowerCase().includes("karachi")
        ? cleaned
        : `${cleaned} Karachi`

      let matches = []

      // 1. Try Photon (OSM fuzzy/partial geocoder biased toward Karachi)
      try {
        const photonRes = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(biasedQuery)}&lat=24.8607&lon=67.0011&limit=5&lang=en`
        )
        const photonData = await photonRes.json()
        if (!active) return

        if (Array.isArray(photonData?.features) && photonData.features.length > 0) {
          matches = photonData.features
            .filter((f) => Array.isArray(f?.geometry?.coordinates))
            .map((f) => {
              const [lng, lat] = f.geometry.coordinates
              return {
                lat: Number(lat),
                lng: Number(lng),
                label: formatPhotonAddress(f.properties, trimmed),
              }
            })
        }
      } catch {
        // Fall through to Nominatim fallback
      }

      // 2. Fallback to Nominatim if Photon returned nothing
      if (matches.length === 0) {
        try {
          const nomQuery = trimmed.toLowerCase().includes("karachi")
            ? trimmed
            : `${trimmed}, Karachi, Pakistan`
          const nomRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&accept-language=en&limit=3&q=${encodeURIComponent(nomQuery)}`
          )
          const nomData = await nomRes.json()
          if (!active) return

          if (Array.isArray(nomData) && nomData.length > 0) {
            matches = nomData.map((item) => ({
              lat: Number(item.lat),
              lng: Number(item.lon),
              label: formatDisplayAddress(item.display_name, trimmed),
            }))
          }
        } catch {
          // Handled below
        }
      }

      if (!active) return
      setLoadingAddress(false)

      if (matches.length > 0) {
        setSearchResults(matches.slice(0, 3))
        selectLocationOnMap(matches[0].lat, matches[0].lng, matches[0].label)
      } else {
        setSearchError("Location not found. Try a neighborhood or nearby landmark.")
      }
    }

    locateQuery()

    return () => {
      active = false
    }
  }, [searchTrigger])

  // Sync map view and marker only when initialCoords changes externally (e.g. switching tournament to edit)
  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current) return
    if (
      Array.isArray(initialCoords) &&
      initialCoords.length === 2 &&
      !Number.isNaN(Number(initialCoords[0])) &&
      !Number.isNaN(Number(initialCoords[1]))
    ) {
      const next = [Number(initialCoords[0]), Number(initialCoords[1])]
      const last = lastInternalCoordsRef.current
      if (last && last[0] === next[0] && last[1] === next[1]) {
        return
      }
      setSelectedCoords(next)
      markerRef.current.setLatLng(next)
      mapInstanceRef.current.setView(next, 13)
      mapInstanceRef.current.invalidateSize()
    }
  }, [initialCoords?.[0], initialCoords?.[1]])

  return (
    <div className="space-y-2">
      {searchError && <div className="text-xs text-red-400">{searchError}</div>}
      {searchResults.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {searchResults.map((item, idx) => (
            <button
              key={`${item.lat}-${item.lng}-${idx}`}
              type="button"
              onClick={() => selectLocationOnMap(item.lat, item.lng, item.label)}
              className={`text-[11px] px-2.5 py-1 rounded-md border transition cursor-pointer truncate max-w-full inline-flex items-center gap-1 ${
                selectedCoords[0] === item.lat && selectedCoords[1] === item.lng
                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                  : "bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
              title={item.label}
            >
              <MapPinIcon className="w-3 h-3 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Click on the map or drag the pin to pick the venue</span>
        {loadingAddress && <span className="text-emerald-400">Looking up address...</span>}
      </div>

      <div
        className="w-full rounded-xl overflow-hidden border border-slate-700/70 bg-slate-800"
        style={{ height: "240px", minHeight: "240px" }}
      >
        <div
          ref={mapContainerRef}
          className="w-full h-full z-0"
          style={{ height: "100%", width: "100%" }}
        />
      </div>

      <div className="text-[11px] text-slate-400">
        Coordinates:{" "}
        <span className="font-mono text-slate-200">
          {selectedCoords[0].toFixed(5)}, {selectedCoords[1].toFixed(5)}
        </span>
      </div>
    </div>
  )
}
