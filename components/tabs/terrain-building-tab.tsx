"use client"

export default function TerrainBuildingTab() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-900">
      <div className="text-center">
        <div className="text-6xl mb-4">🏗️</div>
        <h2 className="text-2xl font-bold text-white mb-4">Burn-in Built-area onto Gurugram Terrain</h2>
        <p className="text-slate-400 mb-6 max-w-md">
          View the 3D terrain with buildings integrated using advanced DEM processing
        </p>
        <a
          href="https://gurugram-patch.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
        >
          Open Terrain Visualization
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M7 17L17 7M17 7H7M17 7V17" />
          </svg>
        </a>
      </div>
    </div>
  )
}
