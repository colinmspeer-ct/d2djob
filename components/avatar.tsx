import Image from "next/image"
import { hashString } from "@/lib/hash"

const palette = ["#0d0d0d", "#2a2a2a", "#4a4a4a", "#1a1a1a", "#3d3d3d"]

export function Avatar({
  name,
  photo,
  size = 56,
}: {
  name: string
  photo?: string | null
  size?: number
}) {
  if (photo) {
    return (
      <Image
        src={photo}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="photo-bw rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    )
  }

  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
  const background = palette[hashString(name) % palette.length]

  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-medium text-primary-foreground"
      style={{ width: size, height: size, background, fontSize: Math.round(size * 0.32) }}
    >
      {initials}
    </span>
  )
}
