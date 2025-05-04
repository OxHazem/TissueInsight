"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ChevronRight, BarChart } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import type { Report } from "@/types"

interface MinimizedReportProps {
  reports: Report[]
  currentReport: Report | null
  toggleReportVisibility: () => void
  colorTheme?: string
}

const MinimizedReport: React.FC<MinimizedReportProps> = ({
  reports,
  currentReport,
  toggleReportVisibility,
  colorTheme = "blue",
}) => {
  // Get gradient based on theme
  const getThemeGradient = () => {
    if (colorTheme === "purple") {
      return "from-indigo-800 via-purple-700 to-violet-800"
    } else if (colorTheme === "teal") {
      return "from-teal-700 via-emerald-700 to-cyan-700"
    } else {
      // Default blue theme
      return "from-blue-700 via-cyan-600 to-indigo-700"
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
    >
      <Card className="border border-gray-800 shadow-md h-auto bg-gray-900 overflow-hidden">
        <motion.div
          className={`absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r ${getThemeGradient()}`}
          initial={{ scaleX: 0, transformOrigin: "left" }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
        <motion.div whileHover={{ x: 5 }} whileTap={{ scale: 0.95 }}>
          <Button
            variant="ghost"
            className="flex items-center gap-2 w-full h-auto py-3 justify-start px-4 rounded-md hover:bg-gray-800/50 text-gray-300"
            onClick={toggleReportVisibility}
          >
            <motion.div
              className={`p-1.5 rounded-md ${
                colorTheme === "purple" ? "bg-purple-900" : colorTheme === "teal" ? "bg-teal-900" : "bg-blue-900"
              }`}
              whileHover={{ rotate: 5 }}
              animate={{
                y: [0, -2, 0],
              }}
              transition={{
                repeat: Number.POSITIVE_INFINITY,
                repeatType: "reverse",
                duration: 2,
              }}
            >
              <BarChart
                className={`h-4 w-4 ${
                  colorTheme === "purple"
                    ? "text-purple-400"
                    : colorTheme === "teal"
                      ? "text-teal-400"
                      : "text-blue-400"
                }`}
              />
            </motion.div>
            <div className="flex flex-col items-start truncate">
              <span className="text-sm font-semibold truncate w-full text-gray-200">Reports ({reports.length})</span>
              {currentReport && (
                <div className="flex items-center gap-1">
                  <span
                    className={cn(
                      "text-xs truncate w-full px-1.5 py-0.5 rounded-full",
                      colorTheme === "purple"
                        ? currentReport.data.positive_percentage > 50
                          ? "bg-purple-900/50 text-purple-300"
                          : "bg-indigo-900/50 text-indigo-300"
                        : colorTheme === "teal"
                          ? currentReport.data.positive_percentage > 50
                            ? "bg-teal-900/50 text-teal-300"
                            : "bg-cyan-900/50 text-cyan-300"
                          : currentReport.data.positive_percentage > 50
                            ? "bg-blue-900/50 text-blue-300"
                            : "bg-cyan-900/50 text-cyan-300",
                    )}
                  >
                    {currentReport.data.positive_percentage.toFixed(1)}% positive
                  </span>
                  <motion.div
                    className={`w-1.5 h-1.5 rounded-full ${
                      colorTheme === "purple" ? "bg-purple-500" : colorTheme === "teal" ? "bg-teal-500" : "bg-blue-500"
                    }`}
                    animate={{
                      scale: [1, 1.5, 1],
                      opacity: [0.7, 1, 0.7],
                    }}
                    transition={{
                      repeat: Number.POSITIVE_INFINITY,
                      duration: 2,
                      ease: "easeInOut",
                    }}
                  ></motion.div>
                </div>
              )}
            </div>
            <motion.div
              animate={{
                x: [0, 3, 0],
              }}
              transition={{
                repeat: Number.POSITIVE_INFINITY,
                repeatType: "reverse",
                duration: 1.5,
                repeatDelay: 1,
              }}
            >
              <ChevronRight className="h-4 w-4 ml-auto shrink-0 text-gray-500" />
            </motion.div>
          </Button>
        </motion.div>
      </Card>
    </motion.div>
  )
}

export default MinimizedReport
