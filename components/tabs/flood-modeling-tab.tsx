"use client"

import { useState, useEffect, useRef } from "react"

// API Key Configuration
const MAP_API_KEY = "AIzaSyBtQGRGSqiUI_QbARdSO35zaSypSQWNFaY"
// CHANGED: Set a fixed height for the map to make it scrollable
const mapContainerStyle = { width: "100%", height: "800px" }
const mapCenter = { lat: 28.435, lng: 77.05 }

// Layer URLs and Configuration
const LAYERS = {
  DSE_Streams: {
    name: "7. NASA SRTM 30m (Streams)",
    url: "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/DSM_SRTM_elevation_30m_filled.png",
    bounds: { north: 28.6415, south: 28.2307, east: 77.2762, west: 76.8351 },
  },
  DSE_DTM: {
    name: "8. Natural Drainage 90m",
    url: "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/DSM_SRTM_major_streams_30m.png",
    bounds: { north: 28.6415, south: 28.2307, east: 77.2762, west: 76.8351 },
  },
  DSM: {
    name: "9. Perturbed Natural Drainage (Built-area)",
    url: "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/DTM_MERIT-Hydro_major_streams_90m_burned_buildings.png",
    bounds: { north: 28.6415, south: 28.2307, east: 77.2762, west: 76.8351 },
  },
  LandCover: {
    name: "5. Landcover",
    url: "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/landcover.png",
    bounds: { north: 28.5414, south: 28.3306, east: 77.1762, west: 76.9352 },
  },
  Buildings: {
    name: "4. Building Footprint",
    url: "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/buildings.png",
    bounds: { north: 28.5414, south: 28.3306, east: 77.1761, west: 76.9351 },
  },
}

const BOUNDARY_URL =
  "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/city_boundary_web-friendly.geojson"
const PIPES_URL = "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/stormwater_pipes.geojson"
const COLONY_BOUNDARY_URL =
  "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/colony_boundaries.geojson"
const HOTSPOTS_URL = "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/hotspots_water_logging.geojson"

const landCoverClasses = {
  Built_up: "#1f77b4",
  Cropland: "#ff7f0e",
  Grassland: "#98df8a",
  Mangroves: "#ff9896",
  Shrubland: "#8c564b",
  "Sparse Vegetation": "#e377c2",
  "Tree Cover": "#c7c7c7",
  Water: "#dbdb8d",
}

function useGoogleMapsApi(apiKey: string) {
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    if (window.google?.maps) {
      setIsLoaded(true)
      return
    }

    const script = document.createElement("script")
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=core`
    script.async = true
    script.defer = true
    script.onload = () => setIsLoaded(true)
    document.head.appendChild(script)
  }, [apiKey])

  return { isLoaded }
}

export default function FloodModelingTab() {
  const { isLoaded } = useGoogleMapsApi(MAP_API_KEY)

  const [boundary, setBoundary] = useState(null)
  const [pipes, setPipes] = useState([])
  const [colonyBoundaries, setColonyBoundaries] = useState([])
  const [hotspots, setHotspots] = useState([])
  const [openPopover, setOpenPopover] = useState(false)
  const [visibleLayers, setVisibleLayers] = useState({
    DSE_Streams: false,
    DSE_DTM: false,
    DSM: false,
    LandCover: false,
    Buildings: false,
    Boundary: true,
    StormwaterPipes: false,
    ColonyBoundaries: false,
    Hotspots: false,
  })
  const [mapType, setMapType] = useState("satellite")

  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const infoWindowRef = useRef(null)
  const boundaryPolygonRef = useRef(null)
  const pipesPolylinesRef = useRef([])
  const colonyPolygonsRef = useRef([])
  const hotspotsMarkersRef = useRef([])
  const groundOverlayRefs = useRef({})

  // Load GeoJSON data
  useEffect(() => {
    fetch(BOUNDARY_URL)
      .then((r) => r.json())
      .then((data) => {
        const coords = data.features[0].geometry.coordinates[0].map((c: number[]) => ({
          lng: c[0],
          lat: c[1],
        }))
        setBoundary(coords)
      })
  }, [])

  useEffect(() => {
    fetch(PIPES_URL)
      .then((r) => r.json())
      .then((data) => {
        const pipeGeometries = []
        data.features.forEach((feature: any) => {
          const type = feature.geometry.type
          const coords = feature.geometry.coordinates
          if (type === "LineString") {
            pipeGeometries.push(coords.map((c: number[]) => ({ lng: c[0], lat: c[1] })))
          } else if (type === "MultiLineString") {
            coords.forEach((line: number[][]) => {
              pipeGeometries.push(line.map((c: number[]) => ({ lng: c[0], lat: c[1] })))
            })
          }
        })
        setPipes(pipeGeometries)
      })
  }, [])

  useEffect(() => {
    fetch(COLONY_BOUNDARY_URL)
      .then((r) => r.json())
      .then((data) => {
        const colonyPaths = []
        data.features.forEach((feature: any) => {
          const type = feature.geometry.type
          const coords = feature.geometry.coordinates
          if (type === "Polygon") {
            colonyPaths.push(coords[0].map((c: number[]) => ({ lng: c[0], lat: c[1] })))
          } else if (type === "MultiPolygon") {
            coords.forEach((polygon: number[][][]) => {
              colonyPaths.push(polygon[0].map((c: number[]) => ({ lng: c[0], lat: c[1] })))
            })
          }
        })
        setColonyBoundaries(colonyPaths)
      })
  }, [])

  useEffect(() => {
    fetch(HOTSPOTS_URL)
      .then((r) => r.json())
      .then((data) => {
        const hotspotPoints = []
        data.features.forEach((feature: any) => {
          const type = feature.geometry.type
          const coords = feature.geometry.coordinates
          if (type === "Point") {
            hotspotPoints.push({
              position: { lng: coords[0], lat: coords[1] },
              properties: feature.properties,
            })
          }
        })
        setHotspots(hotspotPoints)
      })
  }, [])

  // Initialize Map
  useEffect(() => {
    if (!isLoaded || !mapContainerRef.current || mapInstanceRef.current) return

    const map = new window.google.maps.Map(mapContainerRef.current, {
      center: mapCenter,
      zoom: 11,
      mapTypeId: mapType,
      disableDefaultUI: true,
      zoomControl: true,
    })
    mapInstanceRef.current = map
    infoWindowRef.current = new window.google.maps.InfoWindow()

    map.addListener("click", () => {
      infoWindowRef.current?.close()
    })
  }, [isLoaded, mapType])

  // Manage Ground Overlays
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google) return
    const map = mapInstanceRef.current

    Object.entries(LAYERS).forEach(([key, layer]) => {
      const existing = groundOverlayRefs.current[key]
      if (visibleLayers[key] && !existing) {
        const overlay = new window.google.maps.GroundOverlay(layer.url, layer.bounds, {
          opacity: 1.0,
        })
        overlay.setMap(map)
        groundOverlayRefs.current[key] = overlay
      }
      if (!visibleLayers[key] && existing) {
        existing.setMap(null)
        delete groundOverlayRefs.current[key]
      }
    })
  }, [visibleLayers])

  // Manage Boundary Polygon
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google) return
    const map = mapInstanceRef.current

    if (visibleLayers.Boundary && boundary && !boundaryPolygonRef.current) {
      boundaryPolygonRef.current = new window.google.maps.Polygon({
        paths: boundary,
        strokeColor: "#3b82f6",
        strokeWeight: 2,
        fillOpacity: 0,
        zIndex: 2,
        map: map,
      })
    } else if (!visibleLayers.Boundary && boundaryPolygonRef.current) {
      boundaryPolygonRef.current.setMap(null)
      boundaryPolygonRef.current = null
    }
  }, [visibleLayers.Boundary, boundary])

  // Manage Pipes
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google) return
    const map = mapInstanceRef.current

    pipesPolylinesRef.current.forEach((p) => p.setMap(null))
    pipesPolylinesRef.current = []

    if (visibleLayers.StormwaterPipes && pipes.length > 0) {
      pipesPolylinesRef.current = pipes.map(
        (path) =>
          new window.google.maps.Polyline({
            path: path,
            strokeColor: "#06b6d4",
            strokeWeight: 2,
            zIndex: 3,
            map: map,
          }),
      )
    }
  }, [visibleLayers.StormwaterPipes, pipes])

  // Manage Colony Boundaries
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google) return
    const map = mapInstanceRef.current

    colonyPolygonsRef.current.forEach((p) => p.setMap(null))
    colonyPolygonsRef.current = []

    if (visibleLayers.ColonyBoundaries && colonyBoundaries.length > 0) {
      colonyPolygonsRef.current = colonyBoundaries.map(
        (path) =>
          new window.google.maps.Polygon({
            path: path,
            strokeColor: "#8b5cf6",
            strokeWeight: 1,
            fillOpacity: 0,
            zIndex: 2,
            map: map,
          }),
      )
    }
  }, [visibleLayers.ColonyBoundaries, colonyBoundaries])

  // Manage Hotspots
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google || !infoWindowRef.current) return
    const map = mapInstanceRef.current
    const infoWindow = infoWindowRef.current

    const hotspotIcon = {
      path: window.google.maps.SymbolPath.marker,
      fillColor: "#ef4444",
      fillOpacity: 0.8,
      strokeColor: "#fff",
      strokeWeight: 1,
      scale: 8,
    }

    hotspotsMarkersRef.current.forEach((m) => m.setMap(null))
    hotspotsMarkersRef.current = []

    if (visibleLayers.Hotspots && hotspots.length > 0) {
      hotspotsMarkersRef.current = hotspots.map((hotspot) => {
        const marker = new window.google.maps.Marker({
          position: hotspot.position,
          icon: hotspotIcon,
          zIndex: 4,
          map: map,
        })

        marker.addListener("click", () => {
          const { Sr__No_, Points, Location_R } = hotspot.properties
          const contentString = `
            <div style="font-family: system-ui; font-size: 14px; color: #333; max-width: 250px; padding: 5px;">
              <h4 style="margin: 0 0 8px 0; font-size: 16px; color: #111;">Hotspot #${Sr__No_}</h4>
              <p style="margin: 0 0 5px 0;"><strong>Point:</strong> ${Points || "N/A"}</p>
              <p style="margin: 0;"><strong>Location:</strong> ${Location_R || "N/A"}</p>
            </div>
          `
          infoWindow.setContent(contentString)
          infoWindow.open(map, marker)
        })

        return marker
      })
    }
  }, [visibleLayers.Hotspots, hotspots])

  const toggleLayer = (key: string) => {
    setVisibleLayers((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-[800px] flex items-center justify-center bg-slate-900">
        <div className="text-white">🗺️ Loading map...</div>
      </div>
    )
  }

  return (
    // CHANGED: Removed h-full to allow parent to control layout
    <div className="relative w-full">
      <div ref={mapContainerRef} style={mapContainerStyle} />

      <div className="absolute top-4 left-4 z-30 flex gap-2">
        <button
          onClick={() => {
            setMapType("satellite")
            mapInstanceRef.current?.setMapTypeId("satellite")
          }}
          className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
            mapType === "satellite" ? "bg-blue-600 text-white" : "bg-white/80 text-slate-900 hover:bg-white"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
          </svg>
          Satellite
        </button>
        <button
          onClick={() => {
            setMapType("terrain")
            mapInstanceRef.current?.setMapTypeId("terrain")
          }}
          className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
            mapType === "terrain" ? "bg-blue-600 text-white" : "bg-white/80 text-slate-900 hover:bg-white"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 13.5h12V12H6v1.5zm0 4h12v-1.5H6v1.5zm0-9h12V8H6v.5zM5 3v18h14V3H5zm2 2h10v12H7V5z" />
          </svg>
          Terrain
        </button>
      </div>

      {/* Layer Controls */}
      <div className="absolute top-4 right-4 z-30">
        <button
          onClick={() => setOpenPopover(!openPopover)}
          className="w-12 h-12 rounded-full bg-white/80 backdrop-blur border border-slate-300 flex items-center justify-center hover:bg-white transition shadow-lg"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#0f172a">
            <path d="M12 4L3 9l9 5 9-5-9-5zm0 7l9-5v2l-9 5-9-5V6l9 5zm0 3l9-5v2l-9 5-9-5v-2l9 5z" />
          </svg>
        </button>

        {openPopover && (
          <div className="absolute top-16 right-0 bg-white/95 backdrop-blur border border-slate-300 rounded-lg shadow-xl p-4 w-64 max-h-96 overflow-y-auto">
            <h4 className="font-semibold text-slate-900 mb-3">🗺️ Layer Order</h4>
            <div className="space-y-2 text-sm">
              {/* Ordered layers */}
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.Boundary} onChange={() => toggleLayer("Boundary")} />
                <span>1. City Boundary</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input
                  type="checkbox"
                  checked={visibleLayers.ColonyBoundaries}
                  onChange={() => toggleLayer("ColonyBoundaries")}
                />
                <span>2. Colony Boundaries</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.Hotspots} onChange={() => toggleLayer("Hotspots")} />
                <span>3. Waterlogging Hotspots (MCG)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.Buildings} onChange={() => toggleLayer("Buildings")} />
                <span>4. Building Footprint</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.LandCover} onChange={() => toggleLayer("LandCover")} />
                <span>5. Landcover</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input
                  type="checkbox"
                  checked={visibleLayers.StormwaterPipes}
                  onChange={() => toggleLayer("StormwaterPipes")}
                />
                <span>6. Stormwater Drainage</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input
                  type="checkbox"
                  checked={visibleLayers.DSE_Streams}
                  onChange={() => toggleLayer("DSE_Streams")}
                />
                <span>7. NASA SRTM 30m</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.DSE_DTM} onChange={() => toggleLayer("DSE_DTM")} />
                <span>8. Natural Drainage DTM MERIT-Hydro 90m</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.DSM} onChange={() => toggleLayer("DSM")} />
                <span>9. Perturbed Natural Drainage</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      {visibleLayers.LandCover && (
        <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur border border-slate-300 rounded-lg shadow-lg p-3 text-xs font-medium">
          <h4 className="font-semibold text-slate-900 mb-2">Land Cover Legend</h4>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(landCoverClasses).map(([name, color]) => (
              <div key={name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
                <span className="text-slate-700">{name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
