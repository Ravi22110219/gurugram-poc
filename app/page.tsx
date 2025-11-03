"use client"
import { useState } from "react"
import Image from "next/image"
import FloodModelingTab from "@/components/tabs/flood-modeling-tab"
import FloodSimulationTab from "@/components/tabs/flood-simulation-tab"

export default function Home() {
  const [activeTab, setActiveTab] = useState("modeling")

  const handleTab2Click = () => {
    window.open("https://gurugram-patch.vercel.app", "_blank", "noopener,noreferrer")
  }

  return (
    // CHANGED: h-screen is now min-h-screen to allow the page to grow and scroll
    <div className="w-full min-h-screen bg-slate-900 text-white flex flex-col">
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-800 px-6 py-4">
        <div className="flex items-center gap-3 mb-2">
          <Image
            src="https://airesqclimsols.com/assets/White-logo-small-DosekXhA.png"
            alt="AIResQ Logo"
            width={50}
            height={50}
            className="h-8 w-auto"
          />
          <h1 className="text-3xl font-bold text-balance">AIResQ - Gurugram Flood Modeling Dashboard</h1>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-slate-700 bg-slate-800/50 px-6">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab("modeling")}
            className={`px-6 py-3 font-medium transition-all border-b-2 ${
              activeTab === "modeling"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            1: Flood Modeling Perspective
          </button>
          <button
            onClick={handleTab2Click}
            className="px-6 py-3 font-medium transition-all border-b-2 border-transparent text-slate-400 hover:text-slate-200 inline-flex items-center gap-2"
          >
            2: Built-area onto Terrain
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M7 17L17 7M17 7H7M17 7V17" />
            </svg>
          </button>
          <button
            onClick={() => setActiveTab("simulation")}
            className={`px-6 py-3 font-medium transition-all border-b-2 ${
              activeTab === "simulation"
                ? "border-blue-500 text-blue-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            3: Flood Simulation
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {/* CHANGE: Changed layout to use full height container with padding and rounded corners */}
      <div className="flex-1 bg-gradient-to-br from-slate-900 to-slate-800 overflow-hidden">
        <div className="h-full w-full p-[2%] rounded-lg">
          {activeTab === "modeling" && <FloodModelingTab />}
          {activeTab === "simulation" && <FloodSimulationTab />}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-700 bg-slate-800 px-6 py-3 text-center text-xs text-slate-500">
        <p>
          © 2025 AIResQ Climate Solutions. Gurugram Flood Modeling Platform | Powered by Advanced Hydrological Analysis
        </p>
      </div>
    </div>
  )
}
