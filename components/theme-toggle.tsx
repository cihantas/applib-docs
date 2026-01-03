"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  // Avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Use resolvedTheme to handle "system" theme, fallback to theme or "light"
  const currentTheme = mounted 
    ? (resolvedTheme || theme || "light")
    : "light"

  return (
    <Tabs value={currentTheme} onValueChange={setTheme} className="w-auto">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="light" className="w-9 h-9 p-0">
          <Sun className="h-4 w-4" />
        </TabsTrigger>
        <TabsTrigger value="dark" className="w-9 h-9 p-0">
          <Moon className="h-4 w-4" />
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

