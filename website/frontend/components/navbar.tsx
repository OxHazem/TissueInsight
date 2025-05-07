"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { FileText, Home, LayoutDashboard, MessageSquare, Moon, Sun, Microscope } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

export default function Navbar() {
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()

  const navItems = [
    { name: "Home", href: "/", icon: Home },
    { name: "Documentation", href: "/documentation", icon: FileText },
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Chatbot", href: "/chatbot", icon: MessageSquare },
    { name: "Tissue Analysis", href: "/tissue-analysis", icon: Microscope },
  ]

  return (
    <header className="fixed top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4">
          <Link href="/" className="flex items-center">
            <Image
              src="/GeneGuard.png"
              alt="GeneGuard Logo"
              width={200}
              height={240}
              className="h-16 w-auto object-contain"  // h-16 = 4rem = 64px
              priority
            />
          </Link>
        </div>


        <nav className="flex items-center space-x-4 lg:space-x-6 mx-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center text-sm font-medium transition-colors hover:text-[#373C7B]",
                pathname === item.href
                  ? "text-[#373C7B] font-semibold"
                  : "text-muted-foreground"
              )}
            >
              <item.icon className="h-4 w-4 mr-2" />
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center space-x-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="h-8 w-8"
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
        </div>
      </div>
    </header>
  )
}