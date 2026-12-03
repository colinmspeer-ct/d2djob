// D2D Job AirPods giveaway configuration.
// Anything set to null is a placeholder that Colin fills in before launch.
// The rules page highlights every placeholder and shows a draft notice until all are set.

export const giveaway = {
  /** Supabase Edge Functions base URL. Public, not a secret. */
  apiBase:
    process.env.NEXT_PUBLIC_GIVEAWAY_API ?? "https://vrykkoqgkkliqihfvgrv.supabase.co/functions/v1",
  /** Meta pixel id. Leave unset until the ad account pixel is chosen. */
  pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "2702242610196050",

  sponsor: "D2D Job, a recruiting desk of Swyft Solutions LLC (dba Swyft Marketing)",
  sponsorShort: "D2D Job",
  sponsorLocation: "Media, PA 19063",
  contactEmail: "colin@colinmspeer.com",

  // Colin locked these on December 2, 2026 (America/New_York): December window, regular AirPods 4 at $129.
  entryStart: "December 3, 2026 at 12:00 a.m. ET, or the date the drawing page goes live at d2djob.com/airpods, whichever is later" as string | null,
  entryEnd: "December 31, 2026 at 11:59 p.m. ET" as string | null,
  drawingDate: "January 5, 2027" as string | null, // Planned drawing date. Change only if go-live slips far enough to need more time.
  prizeModel: "Apple AirPods 4" as string | null,
  prizeValue: "$129" as string | null, // Colin confirmed standard (non-ANC) AirPods 4. Apple's U.S. retail at launch and the compare price still shown in December 2026.
  prizeCount: 1,

  rulesVersion: "2026-12-v1",
} as const

export const smsVerifyConsent =
  "Text me a one-time verification code to enter the drawing, and text me if I win. Message and data rates may apply."

export const smsMarketingConsent =
  "Optional: also send me door-to-door job alerts and D2D Job updates by text. Frequency varies. Not required to enter."

export const smsDisclosure =
  "By checking the first box you agree that D2D Job (Swyft Solutions LLC) may text a verification code and drawing notices to the number above. Reply STOP to opt out and HELP for help. Message and data rates may apply. Consent to marketing texts is optional and not required to enter."

export function placeholdersOpen() {
  return [giveaway.entryStart, giveaway.entryEnd, giveaway.drawingDate, giveaway.prizeModel, giveaway.prizeValue].some(
    (v) => v === null,
  )
}


export const profileTrades = [
  { id: "fiber", label: "Fiber" },
  { id: "pest_control", label: "Pest control" },
  { id: "roofing", label: "Roofing" },
  { id: "solar", label: "Solar" },
  { id: "water_filtration", label: "Water filtration" },
  { id: "exterior", label: "Exterior (windows/siding/gutters)" },
  { id: "other", label: "Other" },
  { id: "not_d2d", label: "Not in door-to-door / just exploring" },
] as const

export const profileRoles = [
  { id: "setter", label: "Setter" },
  { id: "closer", label: "Closer" },
  { id: "both", label: "Both" },
  { id: "other", label: "Other" },
] as const

export const profileTenures = [
  { id: "lt1", label: "Less than 1 year" },
  { id: "1-2", label: "1–2 years" },
  { id: "3-5", label: "3–5 years" },
  { id: "5plus", label: "5+ years" },
] as const
