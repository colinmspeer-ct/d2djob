// Shared helpers for the D2D Job AirPods giveaway Edge Functions.
// Secrets are read from Edge Function secrets only. Nothing sensitive lives in this file.
import { createClient } from "npm:@supabase/supabase-js@2"

export const RULES_VERSION = "2026-12-draft-1"

export const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
)

const DEFAULT_ORIGINS = [
  "https://d2djob.com",
  "https://www.d2djob.com",
]
const ORIGIN_PATTERNS = [
  /^https:\/\/d2djob-giveaway-preview[a-z0-9-]*\.[a-z0-9-]+\.workers\.dev$/,
  /^https:\/\/[a-z0-9-]+-d2djob-giveaway-preview\.[a-z0-9-]+\.workers\.dev$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
]

export function allowedOrigin(req: Request): string | null {
  const origin = req.headers.get("origin")
  if (!origin) return null
  const extra = (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean)
  if ([...DEFAULT_ORIGINS, ...extra].includes(origin)) return origin
  if (ORIGIN_PATTERNS.some((re) => re.test(origin))) return origin
  return null
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = allowedOrigin(req)
  return {
    "access-control-allow-origin": origin ?? "https://d2djob.com",
    "access-control-allow-headers": "content-type, apikey, authorization",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-max-age": "86400",
    vary: "origin",
  }
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "content-type": "application/json", "cache-control": "no-store" },
  })
}

/** Common preflight, method, origin and body parsing. Returns a Response to send, or the parsed body. */
export async function begin(req: Request): Promise<Response | Record<string, unknown>> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) })
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405)
  if (req.headers.get("origin") && !allowedOrigin(req)) return json(req, { error: "origin_not_allowed" }, 403)
  try {
    const body = await req.json()
    if (!body || typeof body !== "object") return json(req, { error: "bad_request" }, 400)
    return body as Record<string, unknown>
  } catch {
    return json(req, { error: "bad_request" }, 400)
  }
}

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

function pepper(): string {
  return Deno.env.get("GIVEAWAY_PEPPER") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!.slice(-24)
}

export async function ipHash(req: Request): Promise<string> {
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown"
  return (await sha256(`${pepper()}|ip|${ip}`)).slice(0, 32)
}

export async function codeHash(leadId: string, code: string): Promise<string> {
  return await sha256(`${pepper()}|otp|${leadId}|${code}`)
}

/** Returns true when the caller is under the limit and records the hit. */
export async function allow(action: string, ip: string, max: number, windowMinutes: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString()
  const { count } = await admin
    .from("giveaway_hits")
    .select("id", { count: "exact", head: true })
    .eq("action", action)
    .eq("ip_hash", ip)
    .gte("created_at", since)
  if ((count ?? 0) >= max) return false
  await admin.from("giveaway_hits").insert({ action, ip_hash: ip })
  return true
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim()
  if (email.length > 254 || !EMAIL_RE.test(email)) return null
  return email
}

export type Phone = { e164: string; isTest: boolean }
/** US numbers only. 555-01xx numbers are the reserved fictional range and are used for tests. */
export function cleanPhone(value: unknown): Phone | null {
  if (typeof value !== "string") return null
  let digits = value.replace(/\D/g, "")
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1)
  if (digits.length !== 10) return null
  if (!/^[2-9]\d\d[2-9]\d{6}$/.test(digits)) return null
  const isTest = digits.slice(3, 6) === "555" && /^01\d\d$/.test(digits.slice(6))
  return { e164: `+1${digits}`, isTest }
}

export function str(value: unknown, max = 300): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null
}

export function cleanUtm(value: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (/^(utm_[a-z_]+|fbclid|ad_id|adset_id|campaign_id|placement)$/.test(k) && typeof v === "string") {
        out[k] = v.slice(0, 200)
      }
    }
  }
  return out
}

// ---------------------------------------------------------------- HighLevel

const HL_BASE = "https://services.leadconnectorhq.com"
export const hlConfigured = () => Boolean(Deno.env.get("HL_TOKEN") && Deno.env.get("HL_LOCATION_ID"))

async function hl(path: string, body: unknown, version = "2021-07-28") {
  const res = await fetch(`${HL_BASE}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${Deno.env.get("HL_TOKEN")}`,
      version,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let data: Record<string, unknown> = {}
  try { data = JSON.parse(text) } catch { /* not json */ }
  if (!res.ok) throw new Error(`highlevel ${path} ${res.status}`)
  return data
}

/** Create or update the contact, then add tags (upsert would overwrite existing tags). */
export async function hlSync(opts: { email: string; phone?: string | null; tags: string[]; source: string }): Promise<string | null> {
  if (!hlConfigured()) return null
  const body: Record<string, unknown> = {
    locationId: Deno.env.get("HL_LOCATION_ID"),
    email: opts.email,
    source: opts.source,
    country: "US",
  }
  if (opts.phone) body.phone = opts.phone
  const res = await hl("/contacts/upsert", body)
  const contact = res.contact as { id?: string } | undefined
  const id = contact?.id ?? null
  if (id && opts.tags.length) await hl(`/contacts/${id}/tags`, { tags: opts.tags })
  return id
}

// ---------------------------------------------------------------------- Quo
// Texts go out through the Quo (OpenPhone) public API from the Swyft Solutions number.

export const quoConfigured = () => Boolean(Deno.env.get("QUO_API_KEY"))
const QUO_DEFAULT_FROM = "+12676519760" // Colin chose this Quo line. Override with the QUO_FROM secret.

export async function quoSend(to: string, content: string) {
  const res = await fetch("https://api.quo.com/v1/messages", {
    method: "POST",
    headers: { authorization: Deno.env.get("QUO_API_KEY")!, "content-type": "application/json" },
    body: JSON.stringify({ content, from: Deno.env.get("QUO_FROM") ?? QUO_DEFAULT_FROM, to: [to] }),
  })
  if (!res.ok) throw new Error(`quo send ${res.status}`)
}

// ------------------------------------------------------------ Twilio Verify

export const twilioConfigured = () =>
  Boolean(Deno.env.get("TWILIO_ACCOUNT_SID") && Deno.env.get("TWILIO_AUTH_TOKEN") && Deno.env.get("TWILIO_VERIFY_SID"))

async function twilio(path: string, form: Record<string, string>) {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID")!
  const res = await fetch(`https://verify.twilio.com/v2/Services/${Deno.env.get("TWILIO_VERIFY_SID")}/${path}`, {
    method: "POST",
    headers: {
      authorization: `Basic ${btoa(`${sid}:${Deno.env.get("TWILIO_AUTH_TOKEN")}`)}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(form),
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, data: data as Record<string, unknown> }
}
export async function twilioStart(phone: string) {
  const r = await twilio("Verifications", { To: phone, Channel: "sms" })
  if (!r.ok) throw new Error("twilio verify start failed")
}
export async function twilioCheck(phone: string, code: string): Promise<boolean> {
  const r = await twilio("VerificationCheck", { To: phone, Code: code })
  return r.ok && r.data.status === "approved"
}

/** Which real SMS provider is configured. Quo is the default. HighLevel is only used for contacts and tags. */
export function smsProvider(): "quo" | "twilio_verify" | "none" {
  const pref = Deno.env.get("SMS_PROVIDER")
  if (pref === "twilio_verify" && twilioConfigured()) return "twilio_verify"
  if ((!pref || pref === "quo") && quoConfigured()) return "quo"
  if (!pref && twilioConfigured()) return "twilio_verify"
  return "none"
}

// --------------------------------------------------------- Profile token
// Issued after a successful phone verify. The plaintext token is returned
// once to the page; only the hash is stored. save-profile requires this token.

export function newProfileToken(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("")
}

export async function profileTokenHash(leadId: string, token: string): Promise<string> {
  return await sha256(`${pepper()}|profile|${leadId}|${token}`)
}

export const PROFILE_TOKEN_TTL_MS = 24 * 60 * 60 * 1000

export const PROFILE_TRADES = [
  "fiber",
  "pest_control",
  "roofing",
  "solar",
  "water_filtration",
  "exterior",
  "other",
  "not_d2d",
] as const
export const PROFILE_ROLES = ["setter", "closer", "both", "other"] as const
export const PROFILE_TENURES = ["lt1", "1-2", "3-5", "5plus"] as const

export type ProfileTrade = (typeof PROFILE_TRADES)[number]
export type ProfileRole = (typeof PROFILE_ROLES)[number]
export type ProfileTenure = (typeof PROFILE_TENURES)[number]

export function profileTags(profile: { trade: string; role?: string | null; tenure?: string | null }): string[] {
  const tags = ["d2djob-profile", `d2djob-trade-${profile.trade.replace(/_/g, "-")}`]
  if (profile.role) tags.push(`d2djob-role-${profile.role}`)
  if (profile.tenure) tags.push(`d2djob-tenure-${profile.tenure}`)
  return tags
}

export type ProfileAnswers = {
  trade: ProfileTrade
  trade_other: string | null
  role: ProfileRole | null
  tenure: ProfileTenure | null
  zip: string | null
  state: string | null
}

export function hasProfileFields(body: Record<string, unknown>): boolean {
  return Boolean(str(body.trade, 40) || str(body.trade_other, 80) || str(body.role, 20) || str(body.tenure, 20))
}

const ZIP_PREFIX_RANGES: [number, number, string][] = [
  [5, 5, "NY"], [6, 7, "PR"], [8, 8, "VI"], [9, 9, "PR"], [10, 27, "MA"], [28, 29, "RI"],
  [30, 38, "NH"], [39, 49, "ME"], [50, 59, "VT"], [60, 69, "CT"], [70, 89, "NJ"], [90, 99, "AE"],
  [100, 149, "NY"], [150, 196, "PA"], [197, 199, "DE"], [200, 200, "DC"], [201, 201, "VA"],
  [202, 205, "DC"], [206, 212, "MD"], [214, 219, "MD"], [220, 246, "VA"], [247, 268, "WV"],
  [270, 289, "NC"], [290, 299, "SC"], [300, 319, "GA"], [320, 349, "FL"], [350, 369, "AL"],
  [370, 385, "TN"], [386, 397, "MS"], [398, 399, "GA"], [400, 427, "KY"], [430, 459, "OH"],
  [460, 479, "IN"], [480, 499, "MI"], [500, 528, "IA"], [530, 549, "WI"], [550, 567, "MN"],
  [570, 577, "SD"], [580, 588, "ND"], [590, 599, "MT"], [600, 629, "IL"], [630, 658, "MO"],
  [660, 679, "KS"], [680, 693, "NE"], [700, 714, "LA"], [716, 729, "AR"], [730, 749, "OK"],
  [750, 799, "TX"], [800, 816, "CO"], [820, 831, "WY"], [832, 838, "ID"], [840, 847, "UT"],
  [850, 865, "AZ"], [870, 884, "NM"], [889, 898, "NV"], [900, 961, "CA"], [962, 966, "AP"],
  [967, 968, "HI"], [969, 969, "GU"], [970, 979, "OR"], [980, 994, "WA"], [995, 999, "AK"],
]

export function cleanZip(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null
  const digits = String(value).replace(/\D/g, "").slice(0, 5)
  return digits.length === 5 ? digits : null
}

export function stateFromZip(zip: string): string | null {
  if (!/^\d{5}$/.test(zip)) return null
  const n = Number(zip.slice(0, 3))
  for (const [start, end, state] of ZIP_PREFIX_RANGES) {
    if (n >= start && n <= end) return state
  }
  return null
}

function zipFields(body: Record<string, unknown>): { zip: string | null; state: string | null } | { error: string } {
  const raw = body.zip
  if (raw == null || raw === "") return { zip: null, state: null }
  const zip = cleanZip(raw)
  if (!zip) return { error: "zip_required" }
  return { zip, state: stateFromZip(zip) }
}

/** Validate trade/role/tenure and optional ZIP. Role and tenure are required unless the trade is not_d2d. */
export function parseProfile(body: Record<string, unknown>): { ok: true; profile: ProfileAnswers } | { ok: false; error: string } {
  const trade = str(body.trade, 40)
  const tradeOther = str(body.trade_other, 80)
  const role = str(body.role, 20)
  const tenure = str(body.tenure, 20)
  if (!trade || !(PROFILE_TRADES as readonly string[]).includes(trade)) return { ok: false, error: "trade_required" }
  if (trade === "other" && !tradeOther) return { ok: false, error: "trade_other_required" }
  const loc = zipFields(body)
  if ("error" in loc) return { ok: false, error: loc.error }
  if (trade === "not_d2d") {
    return { ok: true, profile: { trade: "not_d2d", trade_other: null, role: null, tenure: null, zip: loc.zip, state: loc.state } }
  }
  if (!role || !(PROFILE_ROLES as readonly string[]).includes(role)) return { ok: false, error: "role_required" }
  if (!tenure || !(PROFILE_TENURES as readonly string[]).includes(tenure)) return { ok: false, error: "tenure_required" }
  return {
    ok: true,
    profile: {
      trade: trade as ProfileTrade,
      trade_other: trade === "other" ? tradeOther : null,
      role: role as ProfileRole,
      tenure: tenure as ProfileTenure,
      zip: loc.zip,
      state: loc.state,
    },
  }
}
