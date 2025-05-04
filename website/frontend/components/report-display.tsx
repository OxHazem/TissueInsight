"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Settings, Dna, BarChartIcon, Minimize, Maximize, Download, Share2, Trash2, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import type { Report } from "@/types"
import { PieChart } from "@/components/pie-chart"
import { BarChart } from "@/components/bar-chart"

interface ReportDisplayProps {
  report: Report
  isReportMinimized: boolean
  toggleReportVisibility: () => void
  reports: Report[]
  handleReportChange: (reportId: string) => void
  colorTheme?: string
}

const ReportDisplay: React.FC<ReportDisplayProps> = ({
  report,
  isReportMinimized,
  toggleReportVisibility,
  reports,
  handleReportChange,
  colorTheme = "blue",
}) => {
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false)
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.3)

  const { data, fileName, timestamp } = report

  // Format date for display
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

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

  // Calculate completion percentage for progress bar
  const getProgressBar = (value: number, max: number) => {
    const percentage = Math.min(100, Math.max(0, (value / max) * 100))
    return (
      <div className="w-full bg-gray-800 rounded-full h-2 mt-1 overflow-hidden">
        <motion.div
          className={cn(
            "h-full rounded-full",
            colorTheme === "purple"
              ? percentage >= 70
                ? "bg-purple-600"
                : percentage >= 40
                  ? "bg-indigo-600"
                  : "bg-violet-600"
              : colorTheme === "teal"
                ? percentage >= 70
                  ? "bg-teal-600"
                  : percentage >= 40
                    ? "bg-emerald-600"
                    : "bg-cyan-600"
                : percentage >= 70
                  ? "bg-blue-600"
                  : percentage >= 40
                    ? "bg-cyan-600"
                    : "bg-indigo-600",
          )}
          style={{ width: "0%" }}
          animate={{ width: `${percentage}%` }}
          transition={{
            duration: 1,
            ease: "easeOut",
            delay: 0.2,
          }}
        />
      </div>
    )
  }

  return (
    <Card className="h-[calc(100vh-6rem)] flex flex-col overflow-hidden border-gray-800 shadow-lg relative bg-gray-900">
      <motion.div
        className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${getThemeGradient()}`}
        initial={{ scaleX: 0, transformOrigin: "left" }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      <div className="absolute top-2 right-2 flex gap-1 z-10">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-gray-800 text-gray-400 h-8 w-8"
                  onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </motion.div>
            </TooltipTrigger>
            <TooltipContent className="bg-gray-800 text-gray-200 border-gray-700">
              <p>Report Settings</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-gray-800 text-gray-400 h-8 w-8"
                  onClick={toggleReportVisibility}
                >
                  {isReportMinimized ? <Maximize className="h-4 w-4" /> : <Minimize className="h-4 w-4" />}
                </Button>
              </motion.div>
            </TooltipTrigger>
            <TooltipContent className="bg-gray-800 text-gray-200 border-gray-700">
              <p>{isReportMinimized ? "Expand" : "Minimize"} Report</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <motion.h2
          className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-200"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            className={`p-1.5 rounded-md ${
              colorTheme === "purple" ? "bg-purple-900" : colorTheme === "teal" ? "bg-teal-900" : "bg-blue-900"
            }`}
            whileHover={{ rotate: 5 }}
          >
            <Dna
              className={`h-5 w-5 ${
                colorTheme === "purple" ? "text-purple-400" : colorTheme === "teal" ? "text-teal-400" : "text-blue-400"
              }`}
            />
          </motion.div>
          Gene Analysis Report
          <Badge
            variant="outline"
            className={`ml-2 ${
              colorTheme === "purple"
                ? "bg-purple-900/50 text-purple-300 border-purple-800"
                : colorTheme === "teal"
                  ? "bg-teal-900/50 text-teal-300 border-teal-800"
                  : "bg-blue-900/50 text-blue-300 border-blue-800"
            }`}
          >
            v1.2
          </Badge>
        </motion.h2>

        {/* Theme selector */}
        {showAdvancedOptions && (
          <motion.div
            className="mb-4 p-3 rounded-lg border border-gray-700 bg-gray-800"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h3 className="text-sm font-medium mb-2 text-gray-300">Report Settings</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="color-theme" className="text-xs text-gray-400">
                  Color Theme
                </Label>
                <Select value={colorTheme} onValueChange={setConfidenceThreshold}>
                  <SelectTrigger className="w-full mt-1 h-8 text-xs bg-gray-900 border-gray-700 text-gray-300">
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-700 text-gray-300">
                    <SelectItem value="blue">Blue</SelectItem>
                    <SelectItem value="purple">Purple</SelectItem>
                    <SelectItem value="teal">Teal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="confidence" className="text-xs text-gray-400">
                  Confidence Threshold
                </Label>
                <div className="flex items-center gap-2 mt-1">
                  <Slider
                    value={[confidenceThreshold]}
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    onValueChange={(value) => setConfidenceThreshold(value[0])}
                    className="flex-1"
                  />
                  <span className="text-xs bg-gray-900 px-2 py-1 rounded-md border border-gray-700 text-gray-300">
                    {confidenceThreshold.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="col-span-2 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Switch id="auto-update" />
                  <Label htmlFor="auto-update" className="text-xs text-gray-400">
                    Auto-update
                  </Label>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1 bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700"
                  onClick={() => setShowAdvancedOptions(false)}
                >
                  <RefreshCw className="h-3 w-3" />
                  Apply
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Report selector */}
        <motion.div
          className="mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <label className="text-sm text-gray-400 mb-1 block">Select Report</label>
          <Select value={report.id} onValueChange={handleReportChange}>
            <SelectTrigger className="w-full border-gray-700 bg-gray-800 text-gray-300 focus:ring-cyan-700">
              <SelectValue placeholder="Choose a report" />
            </SelectTrigger>
            <SelectContent className="bg-gray-900 border-gray-700 text-gray-300">
              {reports.map((report) => (
                <SelectItem key={report.id} value={report.id}>
                  {report.fileName} ({formatDate(report.timestamp)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex justify-between items-center mt-1">
            <p className="text-xs text-gray-500">
              {reports.length} report{reports.length !== 1 ? "s" : ""} available
            </p>
            <div className="flex gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-500 hover:text-gray-400">
                      <Download className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="bg-gray-800 text-gray-200 border-gray-700">
                    <p>Download Report</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-500 hover:text-gray-400">
                      <Share2 className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="bg-gray-800 text-gray-200 border-gray-700">
                    <p>Share Report</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-500 hover:text-gray-400">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="bg-gray-800 text-gray-200 border-gray-700">
                    <p>Delete Report</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </motion.div>

        <Tabs defaultValue="summary" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4 bg-gray-800">
            <TabsTrigger value="summary" className="data-[state=active]:bg-gray-700 text-gray-300">
              Summary
            </TabsTrigger>
            <TabsTrigger value="details" className="data-[state=active]:bg-gray-700 text-gray-300">
              Details
            </TabsTrigger>
            <TabsTrigger value="visualize" className="data-[state=active]:bg-gray-700 text-gray-300">
              Visualize
            </TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h3 className="text-lg font-semibold mb-2 text-gray-300 flex items-center">
                Summary Statistics
                <motion.div
                  className={`ml-2 rounded-full p-1 ${
                    colorTheme === "purple" ? "bg-purple-900" : colorTheme === "teal" ? "bg-teal-900" : "bg-blue-900"
                  }`}
                  animate={{
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, 0],
                  }}
                  transition={{
                    repeat: Number.POSITIVE_INFINITY,
                    duration: 2,
                    ease: "easeInOut",
                  }}
                >
                  <BarChartIcon
                    className={`h-4 w-4 ${
                      colorTheme === "purple"
                        ? "text-purple-400"
                        : colorTheme === "teal"
                          ? "text-teal-400"
                          : "text-blue-400"
                    }`}
                  />
                </motion.div>
              </h3>
              <div className="grid grid-cols-1 gap-4">
                <motion.div
                  className="bg-gray-800 rounded-lg p-4 border border-gray-700 transition-all duration-300 hover:shadow-md"
                  whileHover={{ y: -5, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.3)" }}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <p className="text-sm text-gray-400">Positive Spots</p>
                  <div className="flex justify-between items-end">
                    <motion.p
                      className="text-2xl font-bold text-gray-200"
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.4 }}
                    >
                      {data.positive_count}
                    </motion.p>
                    <div className="text-xs text-gray-500">out of {data.total_spots}</div>
                  </div>
                  {getProgressBar(data.positive_count, data.total_spots)}
                </motion.div>

                {/* Additional report elements would go here */}
              </div>
            </motion.div>
          </TabsContent>

          <TabsContent value="details">
            <div className="space-y-4">
              <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                <h3 className="text-md font-semibold mb-3 text-gray-300 flex items-center gap-2">
                  <BarChartIcon className="h-4 w-4 text-blue-400" />
                  Detailed Analysis
                </h3>

                {/* Details content would go here */}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="visualize">
            <div className="space-y-4">
              <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                <h3 className="text-md font-semibold mb-3 text-gray-300 flex items-center gap-2">
                  <BarChartIcon className="h-4 w-4 text-blue-400" />
                  Data Visualization
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-900 rounded-md p-3 border border-gray-700 flex flex-col items-center">
                    <div className="text-xs text-gray-400 mb-2">Positive vs Negative</div>
                    <div className="h-32 w-32">
                      <PieChart
                        data={[
                          {
                            name: "Positive",
                            value: data.positive_count,
                            color: colorTheme === "purple" ? "#9333ea" : colorTheme === "teal" ? "#14b8a6" : "#3b82f6",
                          },
                          { name: "Negative", value: data.total_spots - data.positive_count, color: "#374151" },
                        ]}
                      />
                    </div>
                    <div className="text-xs text-gray-400 mt-2 text-center">
                      {data.positive_percentage.toFixed(1)}% positive rate
                    </div>
                  </div>

                  <div className="bg-gray-900 rounded-md p-3 border border-gray-700 flex flex-col items-center">
                    <div className="text-xs text-gray-400 mb-2">Confidence Levels</div>
                    <div className="h-32 w-full">
                      <BarChart
                        data={[
                          {
                            name: "High",
                            value: data.high_confidence_count,
                            color: colorTheme === "purple" ? "#9333ea" : colorTheme === "teal" ? "#14b8a6" : "#3b82f6",
                          },
                          {
                            name: "Medium",
                            value: Math.floor(data.positive_count * 0.3),
                            color: colorTheme === "purple" ? "#a855f7" : colorTheme === "teal" ? "#2dd4bf" : "#60a5fa",
                          },
                          {
                            name: "Low",
                            value:
                              data.positive_count - data.high_confidence_count - Math.floor(data.positive_count * 0.3),
                            color: colorTheme === "purple" ? "#c084fc" : colorTheme === "teal" ? "#5eead4" : "#93c5fd",
                          },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  )
}

export default ReportDisplay
