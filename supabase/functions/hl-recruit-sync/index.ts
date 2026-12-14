// HighLevel -> Supabase sync for D2D Job recruit leads.
// Deploy with verify_jwt = false. Auth is the x-sync-secret header (HL_SYNC_SECRET).
//
// Webhook mode: POST a HighLevel workflow "Custom Webhook" payload (no "action" key).
// Poll mode:    POST {"action":"poll","since_minutes"?:number,"backfill"?:boolean}.
//
// Read-only toward HighLevel: this function never writes to HighLevel and never messages a lead.
// Logs carry counts only, never PII.
import { createClient } from "npm:@supabase/supabase-js@2"

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
)

const HL_BASE = "https://services.leadconnectorhq.com"
const HL_VERSION = "2021-07-28"
const HL_DEFAULT_LOCATION_ID = "GNY9W5yNZANtBWiDN4fW"
const HL_DEFAULT_PIPELINE_ID = "NWHoUPyjyiF90WE83dC2"
const HL_DEFAULT_STAGE_ID = "2ba18f97-b566-4c3f-807f-117e0dd415cc"
const HL_TIMEOUT_MS = 6000
const PAGE_LIMIT = 100
const MAX_PAGES = 10

// ------------------------------------------------------------------ secrets (same pattern as _shared/lib.ts)

const secretCache = new Map<string, string | null>()

async function getSecret(name: string): Promise<string | null> {
  const key = name.toUpperCase()
  if (secretCache.has(key)) return secretCache.get(key)!
  const fromEnv = Deno.env.get(key)
  if (fromEnv) {
    secretCache.set(key, fromEnv)
    return fromEnv
  }
  try {
    const { data, error } = await admin.rpc("get_app_secret", { n: name.toLowerCase() })
    if (error) return null
    const value = typeof data === "string" && data.trim() ? data.trim() : null
    secretCache.set(key, value)
    return value
  } catch {
    return null
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a)
  const eb = new TextEncoder().encode(b)
  if (ea.length !== eb.length) return false
  let diff = 0
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i]
  return diff === 0
}

// ------------------------------------------------------------------ helpers

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  })
}

function s(value: unknown, max = 300): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value).slice(0, max)
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null
}

function pick(obj: Record<string, unknown>, ...keys: string[]): string | null {
  for (const k of keys) {
    const v = s(obj[k])
    if (v) return v
  }
  return null
}

function splitName(full: string | null): { first: string | null; last: string | null } {
  if (!full) return { first: null, last: null }
  const parts = full.trim().split(/\s+/)
  return { first: parts[0] ?? null, last: parts.length > 1 ? parts.slice(1).join(" ") : null }
}

function toTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((t) => s(t, 100)).filter((t): t is string => Boolean(t))
  if (typeof value === "string") return value.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 100)
  return []
}

function compact(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) if (v !== null && v !== undefined && v !== "") out[k] = v
  return out
}

type Lead = {
  contactId: string
  firstName: string | null
  lastName: string | null
  fullName: string | null
  email: string | null
  phone: string | null
  city: string | null
  state: string | null
  zip: string | null
  tags: string[]
  source: string | null
  stage: string
  utm: Record<string, unknown>
  attribution: Record<string, unknown>
  raw: unknown
}

async function ingest(lead: Lead): Promise<string | null> {
  const p = compact({
    source: "highlevel",
    external_id: lead.contactId,
    stage: lead.stage,
    first_name: lead.firstName,
    last_name: lead.lastName,
    full_name: lead.fullName,
    email: lead.email,
    phone: lead.phone,
    city: lead.city,
    state: lead.state,
    zip: lead.zip,
    utm: lead.utm,
    attribution: lead.attribution,
    raw: lead.raw,
  })
  const { data, error } = await admin.rpc("ingest_lead", { p })
  if (error) throw new Error(`ingest_lead ${error.code ?? "error"}`)
  if (typeof data === "string") return data
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>
    return s(d.candidate_id) ?? s(d.id)
  }
  return null
}

// ------------------------------------------------------------------ webhook mode

function leadFromWebhook(body: Record<string, unknown>): Lead | null {
  const contact = (body.contact && typeof body.contact === "object" ? body.contact : {}) as Record<string, unknown>
  const contactId = pick(body, "contact_id", "contactId", "id") ?? pick(contact, "id")
  if (!contactId) return null
  const fullName = pick(body, "full_name", "fullName", "name") ?? pick(contact, "name")
  const split = splitName(fullName)
  const firstName = pick(body, "first_name", "firstName") ?? split.first
  const lastName = pick(body, "last_name", "lastName") ?? split.last
  const email = pick(body, "email") ?? pick(contact, "email")
  const phone = pick(body, "phone") ?? pick(contact, "phone")

  const attr = (body.attributionSource ?? body.contact_source ?? body.attribution) as Record<string, unknown> | undefined
  const a = attr && typeof attr === "object" ? attr : {}
  const from = (...keys: string[]) => pick(body, ...keys) ?? pick(a, ...keys)

  return {
    contactId,
    firstName,
    lastName,
    fullName: fullName ?? ([firstName, lastName].filter(Boolean).join(" ") || null),
    email,
    phone,
    city: pick(body, "city"),
    state: pick(body, "state"),
    zip: pick(body, "postal_code", "postalCode", "zip"),
    tags: toTags(body.tags ?? contact.tags),
    source: pick(body, "source", "contact_source"),
    stage: "new",
    utm: compact({
      utm_source: from("utm_source", "utmSource"),
      utm_medium: from("utm_medium", "utmMedium"),
      utm_campaign: from("utm_campaign", "utmCampaign"),
      utm_content: from("utm_content", "utmContent"),
    }),
    attribution: compact({
      campaign_name: from("utmCampaign", "campaign", "campaign_name", "utm_campaign"),
      campaign_id: from("utmCampaignId", "campaign_id", "campaignId"),
      ad_id: from("utmAdId", "ad_id", "adId"),
      ad_source: from("adSource", "ad_source"),
      form_id: from("mediumId", "form_id", "formId"),
      medium: from("medium"),
    }),
    raw: body,
  }
}

async function webhookMode(body: Record<string, unknown>): Promise<Response> {
  const lead = leadFromWebhook(body)
  if (!lead) return reply({ ok: false, error: "contact_id_required" }, 400)
  if (!lead.email && !lead.phone) return reply({ ok: false, error: "email_or_phone_required" }, 400)
  try {
    const candidate_id = await ingest(lead)
    console.log("hl-recruit-sync webhook ingested 1")
    return reply({ ok: true, candidate_id })
  } catch (e) {
    console.error("hl-recruit-sync webhook failed", String((e as Error).message).slice(0, 80))
    return reply({ ok: false, error: "ingest_failed" }, 500)
  }
}

// ------------------------------------------------------------------ poll mode

async function hlGet(token: string, path: string): Promise<Record<string, unknown>> {
  const route = path.split("?")[0]
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), HL_TIMEOUT_MS)
  let res: Response
  try {
    res = await fetch(`${HL_BASE}${path}`, {
      method: "GET",
      headers: { authorization: `Bearer ${token}`, version: HL_VERSION, accept: "application/json" },
      signal: ctrl.signal,
    })
  } catch (e) {
    throw new Error(`highlevel GET ${route} ${(e as Error)?.name === "AbortError" ? "timeout" : "network_error"}`)
  } finally {
    clearTimeout(timer)
  }
  const text = await res.text().catch(() => "")
  if (!res.ok) throw new Error(`highlevel GET ${route} ${res.status}`)
  try {
    const data = JSON.parse(text)
    return data && typeof data === "object" ? data : {}
  } catch {
    return {}
  }
}

function stageSlug(stageId: string | null, newStageId: string, stageName: string | null): string {
  if (!stageId || stageId === newStageId) return "new"
  if (stageName) {
    const slug = stageName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")
    if (slug) return slug
  }
  return "new"
}

function leadFromOpportunity(opp: Record<string, unknown>, newStageId: string): Lead | null {
  const contact = (opp.contact && typeof opp.contact === "object" ? opp.contact : {}) as Record<string, unknown>
  const contactId = pick(contact, "id") ?? pick(opp, "contactId")
  if (!contactId) return null
  const fullName = pick(contact, "name")
  const { first, last } = splitName(fullName)
  const attrs = Array.isArray(opp.attributions) ? opp.attributions : []
  const a = (attrs[0] && typeof attrs[0] === "object" ? attrs[0] : {}) as Record<string, unknown>
  return {
    contactId,
    firstName: first,
    lastName: last,
    fullName,
    email: pick(contact, "email"),
    phone: pick(contact, "phone"),
    city: null,
    state: null,
    zip: null,
    tags: toTags(contact.tags),
    source: pick(opp, "source"),
    stage: stageSlug(pick(opp, "pipelineStageId"), newStageId, pick(opp, "pipelineStageName", "stageName")),
    utm: compact({
      utm_source: pick(a, "utmSource"),
      utm_medium: pick(a, "utmMedium"),
      utm_campaign: pick(a, "utmCampaign"),
      utm_content: pick(a, "utmContent"),
    }),
    attribution: compact({
      campaign_name: pick(a, "utmCampaign"),
      campaign_id: pick(a, "utmCampaignId"),
      ad_id: pick(a, "utmAdId"),
      form_id: pick(a, "mediumId"),
      medium: pick(a, "medium"),
      opportunity_id: pick(opp, "id"),
    }),
    raw: opp,
  }
}

async function pollMode(body: Record<string, unknown>): Promise<Response> {
  const token = await getSecret("HL_SWYFT_TOKEN")
  if (!token) return reply({ ok: false, error: "hl_token_missing" })
  const locationId = (await getSecret("HL_RECRUIT_LOCATION_ID")) ?? HL_DEFAULT_LOCATION_ID
  const pipelineId = (await getSecret("HL_RECRUIT_PIPELINE_ID")) ?? HL_DEFAULT_PIPELINE_ID
  const stageId = (await getSecret("HL_RECRUIT_STAGE_ID")) ?? HL_DEFAULT_STAGE_ID

  const sinceRaw = Number(body.since_minutes)
  const sinceMinutes = Number.isFinite(sinceRaw) && sinceRaw > 0 ? sinceRaw : 1440
  const backfill = body.backfill === true
  const cutoff = Date.now() - sinceMinutes * 60_000

  let seen = 0, ingested = 0, skipped = 0, errors = 0
  let startAfter: string | null = null
  let startAfterId: string | null = null

  for (let page = 0; page < MAX_PAGES; page++) {
    const q = new URLSearchParams({ location_id: locationId, pipeline_id: pipelineId, limit: String(PAGE_LIMIT) })
    if (startAfter && startAfterId) {
      q.set("startAfter", startAfter)
      q.set("startAfterId", startAfterId)
    }
    let data: Record<string, unknown>
    try {
      data = await hlGet(token, `/opportunities/search?${q}`)
    } catch (e) {
      console.error("hl-recruit-sync poll fetch failed", String((e as Error).message).slice(0, 80))
      errors++
      break
    }
    const opps = (Array.isArray(data.opportunities) ? data.opportunities : []) as Record<string, unknown>[]
    for (const opp of opps) {
      seen++
      const updated = Date.parse(String(opp.updatedAt ?? opp.dateUpdated ?? opp.createdAt ?? ""))
      if (!backfill && Number.isFinite(updated) && updated < cutoff) { skipped++; continue }
      const lead = leadFromOpportunity(opp, stageId)
      if (!lead || (!lead.email && !lead.phone)) { skipped++; continue }
      try {
        await ingest(lead)
        ingested++
      } catch {
        errors++
      }
    }
    const meta = (data.meta && typeof data.meta === "object" ? data.meta : {}) as Record<string, unknown>
    const nextAfter = s(meta.startAfter)
    const nextAfterId = s(meta.startAfterId)
    if (opps.length < PAGE_LIMIT || !nextAfter || !nextAfterId) break
    if (nextAfter === startAfter && nextAfterId === startAfterId) break
    startAfter = nextAfter
    startAfterId = nextAfterId
  }

  console.log(`hl-recruit-sync poll seen=${seen} ingested=${ingested} skipped=${skipped} errors=${errors}`)
  return reply({ ok: true, seen, ingested, skipped, errors })
}

// ------------------------------------------------------------------ entry

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply({ ok: false, error: "method_not_allowed" }, 405)

  const expected = await getSecret("HL_SYNC_SECRET")
  const given = req.headers.get("x-sync-secret") ?? ""
  if (!expected || !given || !timingSafeEqual(given, expected)) return reply({ ok: false, error: "unauthorized" }, 401)

  let body: Record<string, unknown>
  try {
    const parsed = await req.json()
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply({ ok: false, error: "bad_request" }, 400)
    body = parsed as Record<string, unknown>
  } catch {
    return reply({ ok: false, error: "bad_request" }, 400)
  }

  if (body.action === undefined) return webhookMode(body)
  if (body.action === "poll") return pollMode(body)
  return reply({ ok: false, error: "unknown_action" }, 400)
})
