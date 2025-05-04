"use client"

import type React from "react"

import { useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Send, Upload } from "lucide-react"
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
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <Card className="h-[calc(100vh-6rem)] flex flex-col overflow-hidden border-gray-800 shadow-lg relative bg-gray-900">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600"></div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-900">
        <AnimatePresence>
          {messages.map((message, index) => (
            <ChatMessage key={message.id} message={message} index={index} />
          ))}
          {isLoading && (
            <motion.div
              className="flex items-start gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-indigo-800 text-white shadow-md"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 15 }}
              >
                <LoadingDots />
              </motion.div>
              <motion.div
                className="rounded-lg border border-gray-700 bg-gradient-to-br from-gray-800 to-gray-900 p-3 shadow-md"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: "spring", stiffness: 100, damping: 10, delay: 0.1 }}
              >
                <div className="h-5 w-28 animate-pulse rounded bg-gray-700"></div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Quick questions */}
      {showQuickQuestions && quickQuestions.length > 0 && (
        <div className="px-4 py-2 border-t border-gray-800 bg-gray-800/50 overflow-x-auto">
          <div className="flex gap-2 items-center">
            <span className="text-xs text-gray-400 whitespace-nowrap">Quick questions:</span>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {quickQuestions.map((question, index) => (
                <motion.div key={index} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs whitespace-nowrap h-7 bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700"
                    onClick={() => handleQuickQuestion && handleQuickQuestion(question)}
                  >
                    {question}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="border-t border-gray-800 p-4 bg-gradient-to-r from-gray-900 to-gray-800">
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              size="icon"
              className="shrink-0 border-gray-700 hover:bg-gray-800 transition-all duration-300 hover:border-gray-600 relative overflow-hidden bg-gray-800 text-gray-200"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-5 w-5 text-cyan-400" />
              <span className="sr-only">Attach file</span>
              <motion.div
                className="absolute inset-0 bg-cyan-900 rounded-md"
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
              placeholder="Ask a question about your genetic data..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="pr-10 border-gray-700 bg-gray-800 text-gray-200 focus:border-cyan-700 focus:ring-cyan-700 transition-all duration-300 placeholder:text-gray-500"
              disabled={isLoading}
            />
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                size="icon"
                variant="ghost"
                className={cn(
                  "absolute right-0 top-0 h-full px-3 py-2 text-gray-500 transition-all duration-300",
                  input.trim() && "text-cyan-500 hover:text-cyan-400",
                )}
                disabled={!input.trim() || isLoading}
                onClick={handleSendMessage}
              >
                <motion.div
                  animate={input.trim() ? { x: [0, 5, 0] } : {}}
                  transition={{
                    repeat: Number.POSITIVE_INFINITY,
                    repeatType: "reverse",
                    duration: 1.5,
                    repeatDelay: 2,
                  }}
                >
                  <Send className={cn("h-5 w-5 transition-all")} />
                </motion.div>
                <span className="sr-only">Send</span>
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </Card>
  )
}

export default ChatSection
