"use client"

import type React from "react"
import { motion } from "framer-motion"

interface BarChartProps {
  data: {
    name: string
    value: number
    color: string
  }[]
}

export const BarChart: React.FC<BarChartProps> = ({ data }) => {
  // Calculate max value for scaling
  const maxValue = Math.max(...data.map((item) => item.value), 1)

  // Don't render if no data
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <p className="text-xs text-gray-400">No data available</p>
      </div>
    )
  }

  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex-1 flex items-end justify-around gap-2">
        {data.map((item, index) => (
          <div key={index} className="flex flex-col items-center gap-1 h-full">
            <motion.div
              className="w-10 rounded-t-md"
              style={{ backgroundColor: item.color, height: `${(item.value / maxValue) * 100}%` }}
              initial={{ height: 0 }}
              animate={{ height: `${(item.value / maxValue) * 100}%` }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
            />
            <p className="text-[10px] text-gray-400">{item.name}</p>
          </div>
        ))}
      </div>

      <div className="h-6 flex items-center justify-around mt-1">
        {data.map((item, index) => (
          <p key={index} className="text-xs font-medium text-gray-300">
            {item.value}
          </p>
        ))}
      </div>
    </div>
  )
}
