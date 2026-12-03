import Link from "next/link"
import { cn } from "cn"

export function PillLink({
  href,
  children,
  variant = "solid",
  className,
}: {
  href: string
  children: React.ReactNode
  variant?: "solid" | "outline"
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-base font-medium transition-transform duration-200",
        variant === "solid"
          ? "bg-primary text-primary-foreground hover:-translate-y-0.5"
          : "border border-border-strong hover:bg-surface-muted",
        className,
      )}
    >
      {children}
    </Link>
  )
}
