"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { cn, getNumericValue } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import type { Message, FileUpload, Report } from "@/types"
import ChatSection from "@/components/chat-section"
import ReportDisplay from "@/components/report-display"
import MinimizedReport from "@/components/minimized-report"

// Code icon component
const CodeIcon = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <polyline points="16 18 22 12 16 6"></polyline>
    <polyline points="8 6 2 12 8 18"></polyline>
  </svg>
)

// Component for Coder Mode toggle button
const CoderModeToggle = ({ isCoderMode, setIsCoderMode, colorTheme }) => {
  return (
    <button
      onClick={() => setIsCoderMode(!isCoderMode)}
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200",
        "border border-gray-700 hover:border-gray-600",
        isCoderMode
          ? `bg-${colorTheme}-900/50 text-${colorTheme}-400 border-${colorTheme}-700`
          : "bg-gray-900 text-gray-400 hover:text-gray-300"
      )}
      aria-pressed={isCoderMode}
    >
      {isCoderMode ? (
        <>
          <CodeIcon className="h-4 w-4" />
          <span>Coder Mode: ON</span>
        </>
      ) : (
        <>
          <CodeIcon className="h-4 w-4 opacity-70" />
          <span>Coder Mode</span>
        </>
      )}
    </button>
  )
}

// Sample quick questions
const quickQuestions = [
  "What does the positive percentage mean?",
  "How is the confidence threshold determined?",
  "Explain the high confidence spots",
  "What genes are most prevalent?",
]

// API URLs for backend
const API_URL = "http://localhost:8000" // Your FastAPI backend URL

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "# Welcome to the Gene Analysis Chatbot 👋\n\nI can help you analyze and understand your genetic data. To get started:\n\n1. **Upload a CSV file** with your genetic data\n2. **Ask questions** about the analysis results\n3. **View reports** with detailed visualizations\n\nTry uploading a file to begin!",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [fileUploads, setFileUploads] = useState<FileUpload[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [currentReportId, setCurrentReportId] = useState<string | null>(null)
  const [isReportMinimized, setIsReportMinimized] = useState(false)
  const [isReportVisible, setIsReportVisible] = useState(false)
  const [sessionId, setSessionId] = useState<string>(`session-${Date.now()}`) // Add session ID
  const [animationState, setAnimationState] = useState("initial") // For animations
  const [colorTheme, setColorTheme] = useState("blue") // blue, purple, teal
  const [isCoderMode, setIsCoderMode] = useState(false) // Add coder mode state

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Get current report data
  const currentReport = reports.find((report) => report.id === currentReportId) || null

  // Effect to handle animation timing for report visibility
  useEffect(() => {
    if (reports.length > 0 && !isReportVisible) {
      setIsReportVisible(true)
      setAnimationState("enter")
    } else if (reports.length === 0 && isReportVisible) {
      // Add delay before hiding to allow exit animation
      setAnimationState("exit")
      const timer = setTimeout(() => {
        setIsReportVisible(false)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [reports, isReportVisible])

  const handleSendMessage = async () => {
    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      // Create form data for the FastAPI endpoint
      const formData = new FormData()
      formData.append("message", input)
      formData.append("session_id", sessionId)
      // Add coder mode flag to the request
      formData.append("coder_mode", isCoderMode.toString())

      // Send message to API using FormData
      const response = await fetch(`${API_URL}/chat/`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.statusText}`)
      }

      const data = await response.json()

      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: data.message || "I processed your request, but I'm not sure how to respond.",
        timestamp: new Date(),
        isCoderMode: isCoderMode, // Add flag to indicate if this message was made in coder mode
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Error sending message:", error)

      const errorMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: "Sorry, there was an error processing your request. Please try again.",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickQuestion = (question: string) => {
    setInput(question)
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Check if file is CSV
    if (!file.name.endsWith(".csv")) {
      // Add visual feedback for error
      setFileUploads((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          name: file.name,
          status: "error",
          error: "Only CSV files are supported",
        },
      ])

      // Add error message with animation
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Sorry, I can only process CSV files. The file "${file.name}" is not supported.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }

      return
    }

    const fileId = Date.now().toString()

    // Add file to uploads with uploading status
    setFileUploads((prev) => [
      ...prev,
      {
        id: fileId,
        name: file.name,
        status: "uploading",
      },
    ])

    // Add user message about file upload with animation
    const userMessage: Message = {
      id: `file-${fileId}`,
      role: "user",
      content: `Uploaded file: ${file.name}`,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    try {
      // Show uploading animation
      const uploadingMessage: Message = {
        id: `uploading-${fileId}`,
        role: "assistant",
        content: `Processing ${file.name}...`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, uploadingMessage])

      const formData = new FormData()
      formData.append("file", file)
      formData.append("session_id", sessionId)
      // Add coder mode flag to the upload request as well
      formData.append("coder_mode", isCoderMode.toString())

      const response = await fetch(`${API_URL}/upload-gene-data/`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Failed to upload file: ${response.statusText}`)
      }

      // Remove the uploading message
      setMessages((prev) => prev.filter((msg) => msg.id !== `uploading-${fileId}`))

      const data = await response.json()
      console.log("Raw API response:", data)

      // Store the report data from the prediction object
      if (data.prediction) {
        console.log("Prediction data:", data.prediction)

        // Extract summary from prediction with flexible property name handling
        const extractSummaryData = () => {
          // For FastAPI structured response with summary object
          if (data.prediction.summary) {
            console.log("Found summary object in prediction")
            const summaryObj = data.prediction.summary
            return {
              positive_count: Number(summaryObj.positive_count || 0),
              total_spots: Number(summaryObj.total_spots || 0),
              positive_percentage: Number(summaryObj.positive_percentage || 0),
              threshold_applied: Number(summaryObj.threshold_applied || 0.3),
              high_confidence_count: Number(summaryObj.high_confidence_count || 0),
            }
          }

          // Handle different property naming conventions
          return {
            positive_count:
              getNumericValue(data.prediction, ["positive_count", "positiveCount", "num_positive", "numPositive"]) || 0,
            total_spots:
              getNumericValue(data.prediction, ["total_spots", "totalSpots", "num_spots", "numSpots", "total"]) || 0,
            positive_percentage:
              getNumericValue(data.prediction, [
                "positive_percentage",
                "positivePercentage",
                "percent_positive",
                "percentPositive",
              ]) || 0,
            threshold_applied:
              getNumericValue(data.prediction, [
                "threshold_applied",
                "thresholdApplied",
                "threshold",
                "confidence_threshold",
              ]) || 0.3,
            high_confidence_count:
              getNumericValue(data.prediction, [
                "high_confidence_count",
                "highConfidenceCount",
                "high_conf",
                "highConf",
              ]) || 0,
          }
        }

        const summary = extractSummaryData()
        console.log("Extracted summary data:", summary)

        // Create new report object
        const newReport = {
          id: fileId,
          fileName: file.name,
          timestamp: new Date(),
          data: summary,
        }

        // Add to reports array with animation
        setReports((prev) => [...prev, newReport])

        // Set as current report
        setCurrentReportId(fileId)

        // Make sure report is visible when first loaded
        setIsReportMinimized(false)
      }

      // Update file status to success
      setFileUploads((prev) => prev.map((upload) => (upload.id === fileId ? { ...upload, status: "success" } : upload)))

      // Add assistant message about successful upload
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content:
          data.message ||
          `## Analysis Complete! 🧬\n\nI've successfully processed your file **${file.name}**.\n\nThe analysis shows:\n- **${data.prediction.summary.positive_count}** positive spots\n- **${data.prediction.summary.positive_percentage.toFixed(1)}%** positive rate\n- **${data.prediction.summary.high_confidence_count}** high confidence matches\n\nYou can now ask questions about the genetic data or check the detailed report panel.`,
        timestamp: new Date(),
        isCoderMode: isCoderMode, // Add coder mode flag
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Error uploading file:", error)

      // Update file status to error
      setFileUploads((prev) =>
        prev.map((upload) =>
          upload.id === fileId
            ? {
              ...upload,
              status: "error",
              error: "Failed to upload file",
            }
            : upload,
        ),
      )

      // Add assistant message about failed upload
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Sorry, there was an error uploading ${file.name}. Please try again.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const toggleReportVisibility = () => {
    setIsReportMinimized(!isReportMinimized)
  }

  const handleReportChange = (reportId: string) => {
    setCurrentReportId(reportId)
  }

  // Create a custom ChatSection component with CoderModeToggle
  const EnhancedChatSection = ({
    messages,
    setMessages,
    isLoading,
    handleSendMessage,
    handleFileUpload,
    input,
    setInput,
    quickQuestions,
    handleQuickQuestion,
    showQuickQuestions
  }) => {
    return (
      <div className="flex flex-col h-full rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
        {/* Header section with coder mode toggle */}
        <div className="border-b border-gray-800 p-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Gene Analysis Chatbot</h2>

          {/* Add the coder mode toggle here */}
          <CoderModeToggle
            isCoderMode={isCoderMode}
            setIsCoderMode={setIsCoderMode}
            colorTheme={colorTheme}
          />
        </div>

        {/* Use the actual ChatSection component with standard props */}
        <ChatSection
          messages={messages}
          setMessages={setMessages}
          isLoading={isLoading}
          handleSendMessage={handleSendMessage}
          handleFileUpload={handleFileUpload}
          input={input}
          setInput={setInput}
          quickQuestions={quickQuestions}
          handleQuickQuestion={handleQuickQuestion}
          showQuickQuestions={showQuickQuestions}
          fileInputRef={fileInputRef}
          // Add these custom props
          renderMessageExtra={(message) => (
            message.isCoderMode && message.role === "assistant" && (
              <span className="text-xs font-medium text-blue-400 mb-1 inline-flex items-center gap-1">
                <CodeIcon className="h-3 w-3" />
                Coder Mode
              </span>
            )
          )}
          messageClassName={(message) => (
            message.isCoderMode && message.role === "assistant"
              ? "border-l-2 border-blue-500 bg-blue-900/10"
              : ""
          )}
        />
      </div>
    );
  };

  return (
    <div className="container max-w-full mx-auto pt-20 pb-6 px-4 relative bg-background overflow-hidden">
      <div className="flex flex-col md:flex-row gap-6 max-w-7xl mx-auto">
        {/* Main content area with responsive layout adjustments */}
        <div className="w-full flex flex-col md:flex-row gap-6">
          {/* Chat Section - Width adjusted based on report state */}
          <div
            className={cn(
              "transition-all duration-500 ease-in-out",
              isReportVisible && !isReportMinimized
                ? "w-full md:w-2/3"
                : isReportVisible && isReportMinimized
                  ? "w-full md:flex-1"
                  : "w-full"
            )}
          >
            <EnhancedChatSection
              messages={messages}
              setMessages={setMessages}
              isLoading={isLoading}
              handleSendMessage={handleSendMessage}
              handleFileUpload={handleFileUpload}
              input={input}
              setInput={setInput}
              quickQuestions={quickQuestions}
              handleQuickQuestion={handleQuickQuestion}
              showQuickQuestions={reports.length > 0}
            />
          </div>

          {/* Report Section - Using AnimatePresence for smoother transitions */}
          <AnimatePresence>
            {isReportVisible && (
              <>
                {isReportMinimized ? (
                  <motion.div
                    className="shrink-0 md:w-[220px] flex self-start mt-4"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 50 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    <MinimizedReport
                      reports={reports}
                      currentReport={currentReport}
                      toggleReportVisibility={toggleReportVisibility}
                      colorTheme={colorTheme}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    className="shrink-0 w-full md:w-1/3"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 50 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    {currentReport && (
                      <ReportDisplay
                        report={currentReport}
                        isReportMinimized={isReportMinimized}
                        toggleReportVisibility={toggleReportVisibility}
                        reports={reports}
                        handleReportChange={handleReportChange}
                        colorTheme={colorTheme}
                      />
                    )}
                  </motion.div>
                )}
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Custom keyframe animations */}
      <style jsx>{`
        @keyframes slideIn {
          from { transform: translateX(50px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(50px); opacity: 0; }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
          100% { transform: translateY(0px); }
        }
        
        @keyframes glow {
          0% { box-shadow: 0 0 5px rgba(16, 185, 129, 0.2); }
          50% { box-shadow: 0 0 20px rgba(16, 185, 129, 0.4); }
          100% { box-shadow: 0 0 5px rgba(16, 185, 129, 0.2); }
        }
        
        .ease-out-expo {
          transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
        }
        
        .float-animation {
          animation: float 3s ease-in-out infinite;
        }
        
        .glow-animation {
          animation: glow 2s ease-in-out infinite;
        }
        
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  )
}