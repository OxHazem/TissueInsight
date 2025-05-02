"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Paperclip, Send, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import ChatMessage from "@/components/chat-message"
import ReportModal from "@/components/report-modal"

type Message = {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: Date
}

type FileUpload = {
  id: string
  name: string
  status: "uploading" | "success" | "error"
  error?: string
}

// Report data type
type ReportSummary = {
  positive_count: number;
  total_spots: number;
  positive_percentage: number;
  threshold_applied: number;
  high_confidence_count: number;
}

// API URLs for backend
const API_URL = "http://localhost:8000" // Your FastAPI backend URL

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome to the Gene Analysis Chatbot. You can upload a CSV file with your genetic data and ask questions about it.",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [fileUploads, setFileUploads] = useState<FileUpload[]>([])
  const [reportData, setReportData] = useState<ReportSummary | null>(null)
  const [showReportModal, setShowReportModal] = useState(false)
  const [sessionId, setSessionId] = useState<string>(`session-${Date.now()}`) // Add session ID

  const fileInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, fileUploads])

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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Check if file is CSV
    if (!file.name.endsWith(".csv")) {
      setFileUploads((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          name: file.name,
          status: "error",
          error: "Only CSV files are supported",
        },
      ])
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

    // Add user message about file upload
    const userMessage: Message = {
      id: `file-${fileId}`,
      role: "user",
      content: `Uploaded file: ${file.name}`,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("session_id", sessionId)

      const response = await fetch(`${API_URL}/upload-gene-data/`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Failed to upload file: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("Raw API response:", data);
      
      // Store the report data from the prediction object
      if (data.prediction) {
        console.log("Prediction data:", data.prediction);

        // Extract summary from prediction with flexible property name handling
        const extractSummaryData = () => {
          // For FastAPI structured response with summary object
          if (data.prediction.summary) {
            console.log("Found summary object in prediction");
            const summaryObj = data.prediction.summary;
            return {
              positive_count: Number(summaryObj.positive_count || 0),
              total_spots: Number(summaryObj.total_spots || 0),
              positive_percentage: Number(summaryObj.positive_percentage || 0),
              threshold_applied: Number(summaryObj.threshold_applied || 0.3),
              high_confidence_count: Number(summaryObj.high_confidence_count || 0)
            };
          }
          
          // Handle different property naming conventions
          return {
            positive_count: getNumericValue(data.prediction, [
              'positive_count', 'positiveCount', 'num_positive', 'numPositive'
            ]) || 0,
            total_spots: getNumericValue(data.prediction, [
              'total_spots', 'totalSpots', 'num_spots', 'numSpots', 'total'
            ]) || 0,
            positive_percentage: getNumericValue(data.prediction, [
              'positive_percentage', 'positivePercentage', 'percent_positive', 'percentPositive'
            ]) || 0,
            threshold_applied: getNumericValue(data.prediction, [
              'threshold_applied', 'thresholdApplied', 'threshold', 'confidence_threshold'
            ]) || 0.3,
            high_confidence_count: getNumericValue(data.prediction, [
              'high_confidence_count', 'highConfidenceCount', 'high_conf', 'highConf'
            ]) || 0
          };
        };

        const summary = extractSummaryData();
        console.log("Extracted summary data:", summary);
        
        // Save the report data
        setReportData(summary);
      }

      // Update file status to success
      setFileUploads((prev) => prev.map((upload) => (upload.id === fileId ? { ...upload, status: "success" } : upload)))

      // Add assistant message about successful upload
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: data.message || `I've successfully processed your file ${file.name}. You can now ask questions about the genetic data it contains.`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])
      
      // If we have valid report data, inform the user they can view it
      if (reportData) {
        const reportAvailableMessage: Message = {
          id: `report-${Date.now()}`,
          role: "assistant",
          content: "I've generated a report from your data. Click the 'View Report' button to see the analysis results.",
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, reportAvailableMessage])
      }
      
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

  // Helper function to get numeric value from an object using multiple possible property names
  const getNumericValue = (obj: any, propertyNames: string[]): number | undefined => {
    for (const name of propertyNames) {
      if (obj[name] !== undefined && obj[name] !== null) {
        const value = Number(obj[name]);
        return isNaN(value) ? undefined : value;
      }
    }
    return undefined;
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const fetchReportData = async () => {
    if (reportData) {
      setShowReportModal(true)
      return
    }
    
    try {
      // Add a message if no report is available
      setMessages(prev => [
        ...prev, 
        {
          id: Date.now().toString(),
          role: "assistant",
          content: "Please upload a genetic data file first to generate a report.",
          timestamp: new Date(),
        }
      ])
    } catch (error) {
      console.error("Error fetching report data:", error)
    }
  }

  return (
    <div className="container max-w-4xl mx-auto py-6 px-4">
      <Card className="h-[calc(100vh-10rem)] flex flex-col overflow-hidden border-muted/30">
        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-md border bg-primary text-primary-foreground">
                <div className="h-2 w-2 animate-pulse rounded-full bg-current"></div>
              </div>
              <div className="rounded-lg border bg-muted/50 p-3">
                <div className="h-5 w-24 animate-pulse rounded bg-muted"></div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t p-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="shrink-0" onClick={() => fileInputRef.current?.click()}>
              <Paperclip className="h-5 w-5" />
              <span className="sr-only">Attach file</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 flex items-center gap-2"
              onClick={fetchReportData}
              disabled={!reportData}
            >
              <FileText className="h-4 w-4" />
              <span>View Report</span>
            </Button>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
            <div className="relative flex-1">
              <Input
                placeholder="Ask a question about your genetic data..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="pr-10"
                disabled={isLoading}
              />
              <Button
                size="icon"
                variant="ghost"
                className={cn(
                  "absolute right-0 top-0 h-full px-3 py-2 text-muted-foreground",
                  input.trim() && "text-primary",
                )}
                disabled={!input.trim() || isLoading}
                onClick={handleSendMessage}
              >
                <Send className="h-5 w-5" />
                <span className="sr-only">Send</span>
              </Button>
            </div>
          </div>
        </div>
      </Card>
      <ReportModal isOpen={showReportModal} onClose={() => setShowReportModal(false)} reportData={reportData} />
    </div>
  )
}