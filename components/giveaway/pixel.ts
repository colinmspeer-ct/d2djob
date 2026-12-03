// Meta pixel hooks. Without a pixel id this only logs to the console in development.
// Lead fires when the email is saved. CompleteRegistration fires when the phone is verified.
// ProfileComplete (custom) fires when the required experience answers are saved with the phone.

type Fbq = (...args: unknown[]) => void

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
  }
}

export function loadPixel(pixelId: string | null) {
  if (!pixelId || typeof window === "undefined" || window.fbq) return
  const queue: unknown[][] = []
  const fbq = ((...args: unknown[]) => {
    queue.push(args)
  }) as Fbq & { queue?: unknown[][]; loaded?: boolean; version?: string }
  fbq.queue = queue
  fbq.loaded = true
  fbq.version = "2.0"
  window.fbq = fbq
  window._fbq = fbq
  const script = document.createElement("script")
  script.async = true
  script.src = "https://connect.facebook.net/en_US/fbevents.js"
  document.head.appendChild(script)
  fbq("init", pixelId)
  fbq("track", "PageView")
}

export function trackEvent(name: "Lead" | "CompleteRegistration" | "ProfileComplete", params?: Record<string, unknown>) {
  if (typeof window === "undefined") return
  if (window.fbq) window.fbq(name === "ProfileComplete" ? "trackCustom" : "track", name, params)
  else if (process.env.NODE_ENV !== "production") console.info("[pixel placeholder]", name, params)
}
