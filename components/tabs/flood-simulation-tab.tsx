"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import RainfallChart from "@/components/rainfall-chart"

const MAP_API_KEY = "AIzaSyBtQGRGSqiUI_QbARdSO35zaSypSQWNFaY"
const START_INDEX = 11
const END_INDEX = 99
const TOTAL_FRAMES = END_INDEX - START_INDEX + 1
const imageBounds = {
  north: 28.5414,
  south: 28.3306,
  east: 77.1762,
  west: 76.9352,
}
const BOUNDARY_URL =
  "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-dem-data/city_boundary_web-friendly.geojson"
const BASE_URL = "https://gurugram-poc.s3.ap-south-1.amazonaws.com/gurugram-binary-data"

const getTimeFromFrame = (frameIndex: number): string => {
  const minutesPassed = (frameIndex - START_INDEX) * 15
  const hours = Math.floor(minutesPassed / 60)
  const minutes = minutesPassed % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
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

export default function FloodSimulationTab() {
  const { isLoaded } = useGoogleMapsApi(MAP_API_KEY)

  const [mapRef, setMapRef] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(START_INDEX)
  const [isPlaying, setIsPlaying] = useState(false)
  const [overlay, setOverlay] = useState(null)
  const [boundary, setBoundary] = useState(null)
  const [boundaryPolygon, setBoundaryPolygon] = useState(null)
  const [visibleLayers, setVisibleLayers] = useState({
    Boundary: true,
  })
  const [imageCache, setImageCache] = useState({})
  const [openPopover, setOpenPopover] = useState(false)
  const intervalRef = useRef(null)

  const mapCenter = { lat: 28.45, lng: 77.05 }

  useEffect(() => {
    const preloadImages = async () => {
      const cache = {}
      for (let i = START_INDEX; i <= END_INDEX; i++) {
        const paddedIndex = String(i).padStart(3, "0")
        const imageUrl = `${BASE_URL}/15min_withoutBuildings_300mm_${paddedIndex}.png`
        const img = new Image()
        img.src = imageUrl
        cache[i] = imageUrl
      }
      setImageCache(cache)
    }
    preloadImages()
  }, [])

  useEffect(() => {
    if (!isLoaded) return

    const mapContainer = document.getElementById("simulation-map-container")
    if (!mapContainer || mapRef) return

    const map = new window.google.maps.Map(mapContainer, {
      zoom: 12,
      center: mapCenter,
      disableDefaultUI: true,
      zoomControl: true,
      mapTypeId: "terrain",
    })
    setMapRef(map)
  }, [isLoaded])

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
    if (!mapRef || !window.google) return

    if (visibleLayers.Boundary && boundary && !boundaryPolygon) {
      const polygon = new window.google.maps.Polygon({
        paths: boundary,
        strokeColor: "#3b82f6",
        strokeWeight: 2,
        fillOpacity: 0,
        zIndex: 2,
        map: mapRef,
      })
      setBoundaryPolygon(polygon)
    } else if (!visibleLayers.Boundary && boundaryPolygon) {
      boundaryPolygon.setMap(null)
      setBoundaryPolygon(null)
    }
  }, [visibleLayers.Boundary, boundary, mapRef])

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev < END_INDEX ? prev + 1 : START_INDEX))
      }, 500)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [isPlaying])

  useEffect(() => {
    if (!mapRef || !imageCache[currentIndex]) return

    if (overlay) {
      overlay.setMap(null)
    }

    const imageUrl = imageCache[currentIndex]
    const newOverlay = new window.google.maps.GroundOverlay(imageUrl, imageBounds, {
      opacity: 1.0,
    })
    newOverlay.setMap(mapRef)
    setOverlay(newOverlay)
  }, [currentIndex, mapRef, imageCache])

  if (!isLoaded) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-slate-900 rounded-2xl">
        <div className="text-white text-lg">Loading simulation...</div>
      </div>
    )
  }

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isPlaying) setIsPlaying(false)
    setCurrentIndex(Number(e.target.value))
  }

  const toggleLayer = (key: string) => {
    setVisibleLayers((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const removeOverlay = () => {
    if (overlay) {
      overlay.setMap(null)
      setOverlay(null)
    }
  }

  return (
    <div className="w-full h-full flex flex-col gap-[2%] overflow-hidden">
      {/* Map Section - Fixed 80vh Height with Rounded Corners */}
      <div
        className="relative rounded-2xl overflow-hidden bg-slate-800 border border-slate-700 shadow-lg"
        style={{ height: "80vh" }}
      >
        <div id="simulation-map-container" className="w-full h-full" />

        {/* Top Controls */}
        <div className="absolute top-4 left-4 z-30 flex gap-3">
          <button
            onClick={() => mapRef?.setMapTypeId("satellite")}
            className="px-4 py-2 rounded-lg font-medium bg-blue-600 text-white hover:bg-blue-700 transition flex items-center gap-2 shadow-md"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
            Satellite
          </button>
          <button
            onClick={() => mapRef?.setMapTypeId("terrain")}
            className="px-4 py-2 rounded-lg font-medium bg-slate-700 text-white hover:bg-slate-600 transition flex items-center gap-2 shadow-md"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 13.5h12V12H6v1.5zm0 4h12v-1.5H6v1.5zm0-9h12V8H6v.5zM5 3v18h14V3H5zm2 2h10v12H7V5z" />
            </svg>
            Terrain
          </button>
        </div>

        {/* Layer Control Button */}
        <div className="absolute top-4 right-4 z-30">
          <button
            onClick={() => setOpenPopover(!openPopover)}
            className="w-12 h-12 rounded-full bg-white/90 backdrop-blur border border-slate-300 flex items-center justify-center hover:bg-white transition shadow-lg"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#0f172a">
              <path d="M12 4L3 9l9 5 9-5-9-5zm0 7l9-5v2l-9 5-9-5V6l9 5zm0 3l9-5v2l-9 5-9-5v-2l9 5z" />
            </svg>
          </button>

          {openPopover && (
            <div className="absolute top-16 right-0 bg-white/95 backdrop-blur border border-slate-300 rounded-lg shadow-xl p-4 w-56 z-40">
              <h4 className="font-semibold text-slate-900 mb-3">Overlay Layers</h4>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-slate-900">
                <input type="checkbox" checked={visibleLayers.Boundary} onChange={() => toggleLayer("Boundary")} />
                <span>City Boundary</span>
              </label>
            </div>
          )}
        </div>

        {/* Slider and Controls - Positioned at Bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-slate-900 to-transparent p-6 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition flex items-center gap-2 whitespace-nowrap shadow-md"
            >
              {isPlaying ? "⏸ Pause" : "▶ Play"}
            </button>

            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-400 whitespace-nowrap">Time:</span>
              <span className="text-lg font-bold text-blue-400 min-w-16">{getTimeFromFrame(currentIndex)}</span>
            </div>

            <button
              onClick={removeOverlay}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition whitespace-nowrap shadow-md"
            >
              Clear
            </button>
          </div>

          <div className="w-full">
            <input
              type="range"
              min={START_INDEX}
              max={END_INDEX}
              value={currentIndex}
              onChange={handleSliderChange}
              className="w-full h-2 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full appearance-none cursor-pointer accent-blue-500"
              style={{
                background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${
                  ((currentIndex - START_INDEX) / TOTAL_FRAMES) * 100
                }%, #1e40af ${((currentIndex - START_INDEX) / TOTAL_FRAMES) * 100}%, #1e40af 100%)`,
              }}
            />
            <div className="flex justify-between text-xs text-slate-400 mt-2 px-1">
              <span>Frame {START_INDEX}</span>
              <span>Frame {currentIndex}</span>
              <span>Frame {END_INDEX}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 text-center">
            Rainfall: 300mm | Duration: 15-minute intervals | Total Frames: {TOTAL_FRAMES}
          </p>
        </div>
      </div>

      {/* Chart Section - Scrollable Below Map */}
      <div className="flex-1 rounded-2xl bg-slate-800 border border-slate-700 shadow-lg mt-2 overflow-hidden overflow-y-auto p-6">
        
        <RainfallChart />
      </div>

      <style>{`
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          border: 3px solid #2563eb;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
          transition: all 0.2s ease;
        }

        input[type="range"]::-webkit-slider-thumb:hover {
          width: 24px;
          height: 24px;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.6);
        }

        input[type="range"]::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          border: 3px solid #2563eb;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
          transition: all 0.2s ease;
        }

        input[type="range"]::-moz-range-thumb:hover {
          width: 24px;
          height: 24px;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.6);
        }
      `}</style>
    </div>
  )
}
