// D2D Job AirPods giveaway configuration.
// Anything set to null is a placeholder that Colin fills in before launch.
// The rules page highlights every placeholder and shows a draft notice until all are set.

export const giveaway = {
  /** Supabase Edge Functions base URL. Public, not a secret. */
  apiBase:
    process.env.NEXT_PUBLIC_GIVEAWAY_API ?? "https://vrykkoqgkkliqihfvgrv.supabase.co/functions/v1",
  /** Meta pixel id. Leave unset until the ad account pixel is chosen. */
  pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? null,

  sponsor: "D2D Job, a recruiting desk of Swyft Solutions LLC (dba Swyft Marketing)",
  sponsorShort: "D2D Job",
  sponsorLocation: "Media, PA 19063",
  contactEmail: "colin@colinmspeer.com",

  // Placeholders for Colin.
  entryStart: null as string | null, // e.g. "January 5, 2027 at 12:00 a.m. ET"
  entryEnd: null as string | null, // e.g. "January 31, 2027 at 11:59 p.m. ET"
  drawingDate: null as string | null, // e.g. "February 3, 2027"
  prizeModel: "Apple AirPods 4" as string | null,
  prizeValue: "$129" as string | null, // Standard AirPods 4 U.S. ARV. See ads/copy.md for the Apple source. Confirm if the prize is the ANC model.
  prizeCount: 1,

  rulesVersion: "2026-12-draft-1",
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
