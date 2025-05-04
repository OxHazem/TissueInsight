"use client"

import type React from "react"
import { useEffect, useRef } from "react"
import { motion } from "framer-motion"

interface PieChartProps {
  data: {
    name: string
    value: number
    color: string
  }[]
}

export const PieChart: React.FC<PieChartProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!svgRef.current || !data.length) return

    // Calculate total value
    const total = data.reduce((acc, item) => acc + item.value, 0)

    // Don't render if total is 0
    if (total === 0) return
  }, [data])

  // Calculate total value
  const total = data.reduce((acc, item) => acc + item.value, 0)

  // Don't render if no data or total is 0
  if (!data.length || total === 0) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <p className="text-xs text-gray-400">No data available</p>
      </div>
    )
  }

  // Calculate the segments
  let currentAngle = 0
  const segments = data.map((item, index) => {
    const angle = (item.value / total) * 360
    const startAngle = currentAngle
    currentAngle += angle

    // Calculate SVG arc path
    const startX = 50 + 40 * Math.cos((startAngle * Math.PI) / 180)
    const startY = 50 + 40 * Math.sin((startAngle * Math.PI) / 180)
    const endX = 50 + 40 * Math.cos(((startAngle + angle) * Math.PI) / 180)
    const endY = 50 + 40 * Math.sin(((startAngle + angle) * Math.PI) / 180)

    // Determine if the arc should be drawn as a large arc
    const largeArcFlag = angle > 180 ? 1 : 0

    // Create the SVG path
    const path = `M 50 50 L ${startX} ${startY} A 40 40 0 ${largeArcFlag} 1 ${endX} ${endY} Z`

    return {
      path,
      color: item.color,
      name: item.name,
      value: item.value,
      percentage: ((item.value / total) * 100).toFixed(1),
    }
  })

  return (
    <div className="relative h-full w-full">
      <svg ref={svgRef} viewBox="0 0 100 100" className="h-full w-full">
        {segments.map((segment, index) => (
          <motion.path
            key={index}
            d={segment.path}
            fill={segment.color}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            whileHover={{ scale: 1.05 }}
          />
        ))}
        <circle cx="50" cy="50" r="25" fill="#1f2937" /> {/* Dark background for the center */}
      </svg>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xs font-medium text-gray-200">{total}</p>
          <p className="text-[10px] text-gray-400">Total</p>
        </div>
      </div>
    </div>
  )
}
