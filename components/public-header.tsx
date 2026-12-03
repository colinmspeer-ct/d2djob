"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Menu, X } from "lucide-react"
import { cn } from "cn"
import { BrandLogo } from "@/components/brand-logo"
import { SiteNav } from "@/components/site-nav"
import { ThemeToggle } from "@/components/theme-toggle"

export function PublicHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-colors duration-200",
          scrolled || open ? "border-b border-border bg-background/80 backdrop-blur" : "bg-transparent",
        )}
      >
        <div className="mx-auto flex h-[4.5rem] max-w-[1200px] items-center justify-between gap-4 px-6">
          <Link href="/" className="text-foreground" aria-label="D2D Job home">
            <BrandLogo />
          </Link>
          <div className="hidden items-center gap-6 md:flex">
            <SiteNav className="flex items-center gap-6" />
            <span className="h-4 w-px bg-border" aria-hidden />
            <ThemeToggle className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground" />
            <Link
              href="/#get-matched"
              className="rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground"
            >
              Join the Network
            </Link>
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground" />
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full"
            >
              <Menu className="h-6 w-6" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 bg-background px-6 py-6 md:hidden">
          <div className="flex items-center justify-between">
            <BrandLogo />
            <div className="flex items-center gap-2">
              <ThemeToggle className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground" />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full"
              >
                <X className="h-6 w-6" strokeWidth={1.5} />
              </button>
            </div>
          </div>
          <div className="mt-16 flex flex-col gap-8">
            <SiteNav className="flex flex-col gap-8" variant="menu" onNavigate={() => setOpen(false)} />
            <Link
              href="/#get-matched"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-primary px-7 py-4 text-base font-medium text-primary-foreground"
            >
              Join the Network
            </Link>
            <Link
              href="/employers"
              onClick={() => setOpen(false)}
              className="inline-flex w-full items-center justify-center rounded-full border border-border-strong px-7 py-4 text-base font-medium"
            >
              I&apos;m hiring reps
            </Link>
          </div>
        </div>
      ) : null}
    </>
  )
}
