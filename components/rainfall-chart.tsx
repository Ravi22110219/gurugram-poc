"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"

const ApexChart = dynamic(() => import("react-apexcharts"), { ssr: false })

interface RainfallData {
  valid_time: string
  tp: number
  ppt_mm: number
}

export default function RainfallChart() {
  const [data, setData] = useState<RainfallData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentDataIndex, setCurrentDataIndex] = useState(0)

  // Fetch CSV data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          "https://gurugram-poc.s3.ap-south-1.amazonaws.com/rainfall-data/gurugram_city_rainfall_july_13.csv",
        )
        const csv = await response.text()
        const lines = csv.split("\n").slice(1) // Skip header

        const parsed = lines
          .filter((line) => line.trim())
          .map((line) => {
            const [valid_time, tp, ppt_mm] = line.split(",")
            return {
              valid_time: valid_time?.trim() || "",
              tp: Number.parseFloat(tp) || 0,
              ppt_mm: Number.parseFloat(ppt_mm) || 0,
            }
          })

        setData(parsed)
        setIsLoading(false)
      } catch (error) {
        console.log("[v0] Error loading rainfall data:", error)
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  // Auto-play animation in infinite loop
  useEffect(() => {
    if (data.length === 0) return

    const interval = setInterval(() => {
      setCurrentDataIndex((prev) => (prev + 1) % data.length)
    }, 1000) // Update every second

    return () => clearInterval(interval)
  }, [data.length])

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900">
        <div className="text-white">📊 Loading rainfall data...</div>
      </div>
    )
  }

  // Prepare chart data
  const chartSeries = [
    {
      name: "Rainfall (mm)",
      data: data.slice(0, currentDataIndex + 1).map((d) => d.ppt_mm),
    },
  ]

  const chartOptions = {
    chart: {
      type: "area",
      stacked: false,
      toolbar: { show: false },
      animations: {
        enabled: true,
        speed: 800,
        animateGradually: {
          enabled: true,
          delay: 150,
        },
        dynamicAnimation: {
          enabled: true,
          speed: 150,
        },
      },
    },
    colors: ["#3b82f6"],
    stroke: {
      curve: "smooth",
      width: 2,
    },
    fill: {
      type: "gradient",
      gradient: {
        opacityFrom: 0.45,
        opacityTo: 0.05,
      },
    },
    dataLabels: { enabled: false },
    markers: {
      size: 4,
      colors: ["#2563eb"],
      strokeColors: "#fff",
      strokeWidth: 2,
      hover: { size: 6 },
    },
    xaxis: {
      categories: data.slice(0, currentDataIndex + 1).map((d) => {
        const time = d.valid_time.split(" ")[1] || "00:00"
        return time
      }),
      labels: {
        style: { colors: "#94a3b8", fontSize: "12px" },
      },
      axisBorder: { color: "#475569" },
      axisTicks: { color: "#475569" },
    },
    yaxis: {
      labels: {
        style: { colors: "#94a3b8" },
      },
      title: {
        text: "Rainfall (mm)",
        style: { color: "#94a3b8" },
      },
    },
    grid: {
      borderColor: "#334155",
    },
    tooltip: {
      theme: "dark",
      x: {
        format: "HH:mm",
      },
      y: {
        formatter: (val: number) => `${val.toFixed(2)} mm`,
      },
    },
  }

  return (
    <div className="w-full bg-slate-800 rounded-lg border border-slate-700 p-4">
      {/* Chart */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-white mb-4">📊 Real-Time Rainfall Chart (July 13, 2025)</h3>
        <div className="bg-slate-900 rounded-lg p-4">
          {typeof window !== "undefined" && (
            <ApexChart options={chartOptions} series={chartSeries} type="area" height={300} />
          )}
        </div>

      </div>

      {/* Data Table */}
    </div>
  )
}
