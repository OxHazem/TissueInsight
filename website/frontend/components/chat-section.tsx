"use client"

import type React from "react"

import { useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Send, Upload, Code } from "lucide-react"
import { cn } from "@/lib/utils"
import ChatMessage from "@/components/chat-message"
import { motion, AnimatePresence } from "framer-motion"
import type { Message } from "@/types"
import LoadingDots from "@/components/loading-dots"

interface ChatSectionProps {
  messages: Message[]
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>
  isLoading: boolean
  handleSendMessage: () => Promise<void>
  handleFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>
  input: string
  setInput: React.Dispatch<React.SetStateAction<string>>
  quickQuestions?: string[]
  handleQuickQuestion?: (question: string) => void
  showQuickQuestions?: boolean
  isCoderMode?: boolean
  setIsCoderMode?: React.Dispatch<React.SetStateAction<boolean>>
  colorTheme?: string
  fileInputRef?: React.RefObject<HTMLInputElement>
  renderMessageExtra?: (message: Message) => React.ReactNode
  messageClassName?: (message: Message) => string
}

const ChatSection: React.FC<ChatSectionProps> = ({
  messages,
  setMessages,
  isLoading,
  handleSendMessage,
  handleFileUpload,
  input,
  setInput,
  quickQuestions = [],
  handleQuickQuestion,
  showQuickQuestions = false,
  isCoderMode = false,
  setIsCoderMode,
  colorTheme = "blue",
  fileInputRef: externalFileInputRef,
  renderMessageExtra,
  messageClassName,
}) => {
  const localFileInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = externalFileInputRef || localFileInputRef
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Handle input change without causing refreshes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
  }

  // Handle form submission and prevent default refresh
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !isLoading) {
      handleSendMessage()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (input.trim() && !isLoading) {
        handleSendMessage()
      }
    }
  }

  // Coder Mode Toggle Button Component
  const CoderModeToggle = () => {
    if (!setIsCoderMode) return null;

    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="ml-2"
      >
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-8 gap-1 border-gray-700 transition-all duration-200",
            isCoderMode
              ? `bg-${colorTheme}-900/40 text-${colorTheme}-400 border-${colorTheme}-800 hover:bg-${colorTheme}-900/60`
              : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-300"
          )}
          onClick={() => setIsCoderMode(!isCoderMode)}
          type="button" // Explicitly set button type to prevent form submission
        >
          <Code className={cn("h-3.5 w-3.5", isCoderMode ? `text-${colorTheme}-400` : "text-gray-400")} />
          <span className="text-xs font-medium">
            {isCoderMode ? "Coder: ON" : "Coder Mode"}
          </span>
        </Button>
      </motion.div>
    );
  };

  return (
    <Card className="h-[calc(100vh-25vh)] flex flex-col overflow-hidden border-border shadow-lg relative bg-card">

      {/* Gradient Bar - Changes color based on coder mode */}
      <div className={cn(
        "absolute top-0 left-0 w-full h-1",
        isCoderMode
          ? `bg-gradient-to-r from-${colorTheme}-700 via-${colorTheme}-500 to-${colorTheme}-800`
          : "bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600"
      )}></div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-card">
        <AnimatePresence>
          {messages.map((message, index) => (
            <ChatMessage
              key={message.id}
              message={message}
              index={index}
              className={messageClassName?.(message)}
              extraContent={renderMessageExtra?.(message)}
            />
          ))}
          {isLoading && (
            <motion.div
              className="flex items-start gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className={cn(
                  "flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-md text-white shadow-md",
                  isCoderMode
                    ? `bg-gradient-to-br from-${colorTheme}-700 to-${colorTheme}-900`
                    : "bg-gradient-to-br from-blue-600 to-indigo-800"
                )}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 15 }}
              >
                <LoadingDots />
              </motion.div>
              <motion.div
                className="rounded-lg border border-border bg-card p-3 shadow-md"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: "spring", stiffness: 100, damping: 10, delay: 0.1 }}
              >
                <div className="h-5 w-28 animate-pulse rounded bg-muted"></div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Quick questions */}
      {showQuickQuestions && quickQuestions.length > 0 && (
        <div className="px-4 py-2 border-t border-border bg-muted/50 overflow-x-auto">
          <div className="flex gap-2 items-center">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Quick questions:</span>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {quickQuestions.map((question, index) => (
                <motion.div key={index} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      "text-xs whitespace-nowrap h-7 bg-card border-border text-foreground hover:bg-accent",
                      isCoderMode && `hover:border-${colorTheme}-700 hover:text-${colorTheme}-400`
                    )}
                    onClick={() => handleQuickQuestion && handleQuickQuestion(question)}
                    type="button" // Explicitly set as button type
                  >
                    {question}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input area - Wrap in form element with onSubmit handler */}
      <div className="p-4 border-t border-border bg-card">
        <motion.form
          onSubmit={handleSubmit}
          className="flex gap-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 100, damping: 10 }}
        >
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              size="icon"
              className={cn(
                "shrink-0 border-gray-700 hover:bg-gray-800 transition-all duration-300 hover:border-gray-600 relative overflow-hidden bg-gray-800 text-gray-200",
                isCoderMode && `hover:border-${colorTheme}-700`
              )}
              onClick={() => fileInputRef.current?.click()}
              type="button" // Explicitly set as button type to prevent form submission
            >
              <Upload className={cn(
                "h-5 w-5",
                isCoderMode ? `text-${colorTheme}-400` : "text-cyan-400"
              )} />
              <span className="sr-only">Attach file</span>
              <motion.div
                className={cn(
                  "absolute inset-0 rounded-md",
                  isCoderMode ? `bg-${colorTheme}-900` : "bg-cyan-900"
                )}
                initial={{ scale: 0, opacity: 0 }}
                whileHover={{
                  scale: 2,
                  opacity: 0.1,
                  transition: { duration: 0.5 },
                }}
              />
            </Button>
          </motion.div>
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
          <div className="relative flex-1">
            <Input
              placeholder={isCoderMode ? "Ask technical questions about the model..." : "Ask a question about your genetic data..."}
              value={input}
              onChange={handleInputChange} // Use controlled input change handler
              onKeyDown={handleKeyDown}
              className={cn(
                "pr-10 border-border bg-background text-foreground transition-all duration-300 placeholder:text-muted-foreground",
                isCoderMode
                  ? `focus:border-${colorTheme}-700 focus:ring-${colorTheme}-700`
                  : "focus:border-cyan-700 focus:ring-cyan-700"
              )}
              disabled={isLoading}
            />
            <Button
              size="icon"
              variant="ghost"
              className={cn(
                "absolute right-0 top-0 h-full px-3 py-2 text-muted-foreground transition-all duration-300",
                input.trim() && isCoderMode ? `text-${colorTheme}-500 hover:text-${colorTheme}-400` : (input.trim() && "text-cyan-500 hover:text-cyan-400"),
              )}
              disabled={!input.trim() || isLoading}
              type="submit" // Set to submit type to work with form
            >
              <Send className={cn("h-5 w-5 transition-all")} />
              <span className="sr-only">Send</span>
            </Button>
          </div>
        </motion.form>
      </div>
    </Card>
  )
}

export default ChatSection