"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

const links = [
  {
    href: "/#talent",
    label: "Talent",
    match: (path: string) => path === "/" || path.startsWith("/candidates"),
  },
  {
    href: "/jobs",
    label: "Jobs",
    match: (path: string) =>
      path.startsWith("/jobs") || path.startsWith("/job/") || path.includes("-sales-jobs"),
  },
  { href: "/employers", label: "Employers", match: (path: string) => path.startsWith("/employers") },
  {
    href: "/door-to-door-sales",
    label: "Guide",
    match: (path: string) => path.startsWith("/door-to-door-sales"),
  },
  {
    href: "/app",
    label: "App",
    match: (path: string) => path === "/app" || path.startsWith("/app/"),
  },
]

export function SiteNav({
  className,
  onNavigate,
  variant = "bar",
}: {
  className?: string
  onNavigate?: () => void
  variant?: "bar" | "menu"
}) {
  const pathname = usePathname()
  return (
    <nav className={className}>
      {links.map((link) => {
        const active = link.match(pathname)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              variant === "menu"
                ? "font-heading text-4xl leading-none tracking-tight"
                : "text-sm text-muted-foreground transition-colors hover:text-foreground",
              variant === "bar" && active && "text-foreground",
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
