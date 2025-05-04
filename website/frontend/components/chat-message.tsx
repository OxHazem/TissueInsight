"use client"

import type React from "react"
import { cn } from "@/lib/utils"
import { User, Bot, Sparkles, MessageSquare, FileText, Code, LinkIcon } from "lucide-react"
import { motion } from "framer-motion"
import ReactMarkdown from "react-markdown"
import type { Message } from "@/types"

interface ChatMessageProps {
  message: Message
  index?: number
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, index = 0 }) => {
  // Format timestamp
  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  // Determine if the message is from the user or the assistant
  const isUser = message.role === "user"
  const isSystem = message.role === "system"

  // Animation variants
  const containerVariants = {
    hidden: {
      opacity: 0,
      y: 20,
      scale: 0.95,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 260,
        damping: 20,
        delay: index * 0.1,
        duration: 0.4,
      },
    },
  }

  const iconVariants = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 500,
        damping: 15,
        delay: index * 0.1 + 0.1,
      },
    },
  }

  const contentVariants = {
    hidden: { opacity: 0, x: isUser ? 20 : -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 10,
        delay: index * 0.1 + 0.2,
      },
    },
  }

  // Check if message contains code
  const containsCode = message.content.includes("```")

  // Check if message is a file upload
  const isFileUpload = message.content.includes("Uploaded file:") || message.content.includes("Processing")

  return (
    <motion.div
      className={cn("flex items-start gap-3", isUser && "justify-end")}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {!isUser && (
        <motion.div
          className={cn(
            "flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-md shadow-md",
            isSystem
              ? "bg-gradient-to-br from-gray-700 to-gray-800 text-gray-100"
              : isFileUpload
                ? "bg-gradient-to-br from-emerald-600 to-emerald-800 text-white"
                : "bg-gradient-to-br from-blue-600 to-indigo-800 text-white",
          )}
          variants={iconVariants}
          whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
        >
          {isSystem ? (
            <MessageSquare className="h-5 w-5" />
          ) : isFileUpload ? (
            <FileText className="h-5 w-5" />
          ) : containsCode ? (
            <Code className="h-5 w-5" />
          ) : (
            <div className="relative">
              <Bot className="h-5 w-5" />
              <motion.div
                className="absolute -top-1 -right-1"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.7, 1, 0.7],
                }}
                transition={{
                  repeat: Number.POSITIVE_INFINITY,
                  duration: 2,
                  ease: "easeInOut",
                }}
              >
                <Sparkles className="h-3 w-3 text-cyan-300" />
              </motion.div>
            </div>
          )}
        </motion.div>
      )}

      <motion.div
        className={cn(
          "rounded-lg p-4 max-w-[85%] shadow-md",
          isUser
            ? "bg-gradient-to-br from-blue-600 to-indigo-700 text-white"
            : isSystem
              ? "bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 text-gray-200"
              : isFileUpload
                ? "bg-gradient-to-br from-gray-800 to-gray-900 border border-emerald-900 text-gray-200"
                : "bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 text-gray-200",
        )}
        variants={contentVariants}
        whileHover={{ scale: 1.01, transition: { duration: 0.2 } }}
      >
        <div className={cn("prose prose-sm max-w-none prose-invert")}>
          <ReactMarkdown
            components={{
              code({ node, inline, className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || "")
                return !inline ? (
                  <div
                    className={cn(
                      "rounded-md text-sm my-2 p-3 overflow-x-auto",
                      isUser ? "bg-black/30" : "bg-black/50 text-gray-100",
                    )}
                  >
                    <pre {...props}>
                      <code className={className} {...props}>
                        {children}
                      </code>
                    </pre>
                  </div>
                ) : (
                  <code className={cn("bg-gray-700 px-1 py-0.5 rounded text-sm", isUser && "bg-black/20")} {...props}>
                    {children}
                  </code>
                )
              },
              a({ node, className, children, ...props }) {
                return (
                  <a
                    className={cn(
                      "text-cyan-400 hover:text-cyan-300 flex items-center gap-1",
                      isUser && "text-cyan-300 hover:text-cyan-200",
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    {...props}
                  >
                    <LinkIcon className="h-3 w-3" />
                    {children}
                  </a>
                )
              },
              // Add custom styling for other markdown elements
              p({ node, children }) {
                return <p className="mb-2 last:mb-0">{children}</p>
              },
              ul({ node, children }) {
                return <ul className="list-disc pl-5 mb-2">{children}</ul>
              },
              ol({ node, children }) {
                return <ol className="list-decimal pl-5 mb-2">{children}</ol>
              },
              li({ node, children }) {
                return <li className="mb-1">{children}</li>
              },
              h1({ node, children }) {
                return <h1 className="text-lg font-bold mb-2">{children}</h1>
              },
              h2({ node, children }) {
                return <h2 className="text-md font-bold mb-2">{children}</h2>
              },
              h3({ node, children }) {
                return <h3 className="text-sm font-bold mb-1">{children}</h3>
              },
              blockquote({ node, children }) {
                return (
                  <blockquote
                    className={cn("border-l-4 pl-3 italic my-2", isUser ? "border-blue-300" : "border-gray-600")}
                  >
                    {children}
                  </blockquote>
                )
              },
              table({ node, children }) {
                return (
                  <div className="overflow-x-auto my-2">
                    <table className="min-w-full divide-y divide-gray-700">{children}</table>
                  </div>
                )
              },
              thead({ node, children }) {
                return <thead className={isUser ? "bg-black/20" : "bg-gray-800"}>{children}</thead>
              },
              tbody({ node, children }) {
                return <tbody>{children}</tbody>
              },
              tr({ node, children }) {
                return <tr>{children}</tr>
              },
              th({ node, children }) {
                return <th className="px-2 py-1 text-left text-xs font-medium uppercase tracking-wider">{children}</th>
              },
              td({ node, children }) {
                return <td className="px-2 py-1 text-sm">{children}</td>
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
        <div className={cn("text-xs mt-2 flex items-center gap-1", isUser ? "text-blue-200" : "text-gray-400")}>
          <div className={cn("w-1.5 h-1.5 rounded-full", isUser ? "bg-blue-300" : "bg-gray-500")}></div>
          {formatTime(message.timestamp)}
        </div>
      </motion.div>

      {isUser && (
        <motion.div
          className="flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md"
          variants={iconVariants}
          whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
        >
          <User className="h-5 w-5" />
        </motion.div>
      )}
    </motion.div>
  )
}

export default ChatMessage
