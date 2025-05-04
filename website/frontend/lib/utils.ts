import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Helper function to get numeric value from an object using multiple possible property names
export const getNumericValue = (obj: any, propertyNames: string[]): number | undefined => {
  for (const name of propertyNames) {
    if (obj[name] !== undefined && obj[name] !== null) {
      const value = Number(obj[name])
      return isNaN(value) ? undefined : value
    }
  }
  return undefined
}

// Format date for display
export const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}
