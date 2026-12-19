import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import markerIconUrl from "../assets/map_icon.png"

const venueMarkerIcon = L.icon({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIconUrl,
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -36],
})

const DEFAULT_COORDS = [24.8607, 67.0011] // Karachi fallback

function hasValidCoords(lat, lng) {
  return (
    lat !== "" &&
    lng !== "" &&
    lat != null &&
    lng != null &&
    !Number.isNaN(Number(lat)) &&
    !Number.isNaN(Number(lng))
  )
}

export default function VenueMap({ venue, title, lat, lng, onClose, isOpen }) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)
  const [coords, setCoords] = useState(
    hasValidCoords(lat, lng) ? [Number(lat), Number(lng)] : null
  )

  useEffect(() => {
    if (!isOpen) return
    let active = true

    if (hasValidCoords(lat, lng)) {
      setCoords([Number(lat), Number(lng)])
      return
    }

    if (!venue) {
      setCoords(DEFAULT_COORDS)
      return
    }

    const geocodeVenue = async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(venue)}`
        )
        const data = await res.json()
        if (!active) return

        if (data?.[0]?.lat && data?.[0]?.lon) {
          setCoords([Number(data[0].lat), Number(data[0].lon)])
        } else {
          setCoords(DEFAULT_COORDS)
        }
      } catch {
        if (active) setCoords(DEFAULT_COORDS)
      }
    }

    geocodeVenue()

    return () => {
      active = false
    }
  }, [isOpen, venue, lat, lng])

  useEffect(() => {
    if (!isOpen || !mapContainerRef.current || !coords) return

    const popupContent = `<strong>${title || "Tournament Venue"}</strong>${venue ? `<br/>${venue}` : ""}`

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView(coords, 15)
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map)

      const marker = L.marker(coords, { icon: venueMarkerIcon })
        .addTo(map)
        .bindPopup(popupContent)
        .openPopup()

      mapInstanceRef.current = map
      markerRef.current = marker
    } else {
      mapInstanceRef.current.setView(coords, 15)
      if (markerRef.current) {
        markerRef.current.setLatLng(coords).bindPopup(popupContent).openPopup()
      }
    }

    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize()
    }, 50)

    return () => clearTimeout(timer)
  }, [isOpen, coords, title, venue])

  useEffect(() => {
    if (!isOpen && mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
      markerRef.current = null
    }
  }, [isOpen])

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 text-white border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold">{title || "Tournament Venue"}</h3>
            <p className="text-xs text-slate-400">{venue || "Venue Location"}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white px-2.5 py-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-4">
          <div className="w-full h-80 rounded-xl overflow-hidden border border-slate-700/60">
            <div ref={mapContainerRef} className="w-full h-full z-0" />
          </div>
        </div>
      </div>
    </div>
  )
}