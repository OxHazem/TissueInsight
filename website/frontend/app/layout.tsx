// app/layout.tsx
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import Navbar from "@/components/navbar"
import { headers } from "next/headers"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Gene Analysis Model",
  description: "Advanced gene analysis and cancer prediction platform with AI-powered insights",
  generator: 'v0.dev'
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Await headers
  const headersList = await headers()
  const pathname = headersList.get('x-pathname') || ''

  // Define paths where navbar should be hidden, including home page
  const hideNavbarPaths = ['/']

  const showNavbar = !hideNavbarPaths.some(path => pathname === path || pathname.startsWith(path))

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} bg-background min-h-screen`}>
        <ThemeProvider 
          attribute="class" 
          defaultTheme="dark" 
          enableSystem={false} 
          forcedTheme="dark"
        >
          <div className="flex flex-col min-h-screen">
            {showNavbar && <Navbar />}
            <main className="flex-1">
              {children}
            </main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
