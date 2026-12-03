"use client"

import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"

const STORAGE_KEY = "d2d-theme"

function currentTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark"
  return document.documentElement.classList.contains("light") ? "light" : "dark"
}

function syncThemeColor(theme: "dark" | "light") {
  const color = theme === "light" ? "#fbfaf9" : "#0a0a0a"
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement("meta")
    meta.setAttribute("name", "theme-color")
    document.head.appendChild(meta)
  }
  meta.setAttribute("content", color)
}

function applyTheme(theme: "dark" | "light") {
  document.documentElement.classList.toggle("light", theme === "light")
  syncThemeColor(theme)
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* storage may be blocked */
  }
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark")

  useEffect(() => {
    const theme = currentTheme()
    setTheme(theme)
    syncThemeColor(theme)
  }, [])

  function toggle() {
    const next = theme === "dark" ? "light" : "dark"
    applyTheme(next)
    setTheme(next)
  }

  const isLight = theme === "light"

  return (
    <button
      type="button"
      onClick={toggle}
      className={className}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      title={isLight ? "Dark theme" : "Light theme"}
    >
      {isLight ? <Moon className="h-5 w-5" strokeWidth={1.5} /> : <Sun className="h-5 w-5" strokeWidth={1.5} />}
    </button>
  )
}
