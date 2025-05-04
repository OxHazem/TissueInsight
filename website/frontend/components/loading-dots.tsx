"use client"

import { motion } from "framer-motion"

const LoadingDots = () => (
  <div className="flex items-center space-x-1.5">
    <motion.div
      className="h-2 w-2 bg-white rounded-full"
      animate={{
        scale: [0.5, 1.2, 0.5],
        opacity: [0.3, 1, 0.3],
      }}
      transition={{
        repeat: Number.POSITIVE_INFINITY,
        duration: 1.5,
        ease: "easeInOut",
        delay: 0,
      }}
    ></motion.div>
    <motion.div
      className="h-2 w-2 bg-white rounded-full"
      animate={{
        scale: [0.5, 1.2, 0.5],
        opacity: [0.3, 1, 0.3],
      }}
      transition={{
        repeat: Number.POSITIVE_INFINITY,
        duration: 1.5,
        ease: "easeInOut",
        delay: 0.2,
      }}
    ></motion.div>
    <motion.div
      className="h-2 w-2 bg-white rounded-full"
      animate={{
        scale: [0.5, 1.2, 0.5],
        opacity: [0.3, 1, 0.3],
      }}
      transition={{
        repeat: Number.POSITIVE_INFINITY,
        duration: 1.5,
        ease: "easeInOut",
        delay: 0.4,
      }}
    ></motion.div>
  </div>
)

export default LoadingDots
