import { cn } from "cn"

export function BrandLogo({
  className,
  markOnly = false,
}: {
  className?: string
  markOnly?: boolean
}) {
  return (
    <svg
      viewBox={markOnly ? "0 0 32 32" : "0 0 158 32"}
      className={cn(markOnly ? "h-8 w-8" : "h-8 w-auto", className)}
      role="img"
      aria-label="D2D Job"
    >
      <rect width="32" height="32" rx="7" fill="currentColor" />
      {/* D */}
      <path
        fill="var(--background)"
        d="M5.15 7.55h4.25c3.55 0 5.9 2.95 5.9 8.45s-2.35 8.45-5.9 8.45H5.15V7.55zm2.25 2.25v12.4h2.05c2.35 0 3.65-2.15 3.65-6.2s-1.3-6.2-3.65-6.2H7.4z"
      />
      {/* 2 */}
      <path
        fill="var(--background)"
        d="M16.2 10.2c.22-1.55 1.55-2.9 3.9-2.9 2.25 0 3.8 1.3 3.8 3.25 0 1.9-1.05 2.8-3.25 4.05l-2.7 1.55v.3h6.5v2.2H16.05v-2.95l4.05-2.35c1.5-.85 2.15-1.45 2.15-2.55 0-1-.7-1.6-1.85-1.6-1.2 0-1.95.7-2.1 1.85H16.2z"
      />
      {markOnly ? null : (
        <text
          x="42"
          y="22"
          fill="currentColor"
          fontFamily="var(--font-inter), Inter, ui-sans-serif, system-ui, sans-serif"
          fontSize="17.5"
          fontWeight="650"
          letterSpacing="-0.04em"
        >
          D2D Job
        </text>
      )}
    </svg>
  )
}
