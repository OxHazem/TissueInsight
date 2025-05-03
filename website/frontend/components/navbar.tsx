"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { FileText, Home, LayoutDashboard, MessageSquare } from "lucide-react"

export default function Navbar() {
  const pathname = usePathname()

  const navItems = [
    { name: "Home", href: "/", icon: Home },
    { name: "Documentation", href: "/documentation", icon: FileText },
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Chatbot", href: "/chatbot", icon: MessageSquare },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <div className="mr-4">
          <Link href="/" className="flex items-center">
            {/* A simpler approach is to use an Image component with your logo */}
            <Image
              src="/GeneGuard.png"
              alt="GeneGuard Logo"
              width={120}  // Original dimensions (adjust if needed)
              height={40}
              className="h-20 w-auto"  // Increase h-8 (32px) → h-12 (48px) or larger
              priority
            />
            {/* If you don't want to use the Image component, you can also use this text-based approach */}
            {/* <div className="flex items-center">
              <span className="font-bold text-[#373C7B] text-xl">GENE</span>
              <span className="font-bold text-[#5BB080] text-xl">GUARD</span>
            </div> */}
          </Link>
        </div>
        
        <nav className="flex items-center space-x-4 lg:space-x-6 mx-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center text-sm font-medium transition-colors hover:text-[#373C7B]", // Update hover color to navy blue
                pathname === item.href 
                  ? "text-[#373C7B] font-semibold" // Active items are navy blue
                  : "text-muted-foreground"
              )}
            >
              <item.icon className="h-4 w-4 mr-2" />
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}