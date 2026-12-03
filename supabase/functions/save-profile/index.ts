import {
  admin, allow, begin, hlConfigured, hlSync, ipHash, json, PROFILE_ROLES, PROFILE_TENURES,
  PROFILE_TRADES, profileTags, profileTokenHash, str,
} from "../_shared/lib.ts"

const TRADE = new Set<string>(PROFILE_TRADES)
const ROLE = new Set<string>(PROFILE_ROLES)
const TENURE = new Set<string>(PROFILE_TENURES)

// Optional step after the phone is verified. Entry is already counted.
// Auth is the one-time profile token issued by verify-code, not a public lead id.
Deno.serve(async (req) => {
  const body = await begin(req)
  if (body instanceof Response) return body

  if (str(body.website)) return json(req, { ok: true })

  const leadId = str(body.lead_id, 64)
  const token = str(body.profile_token, 80)
  if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId) || !token) return json(req, { error: "unauthorized" }, 401)

  const ip = await ipHash(req)
  if (!(await allow("save-profile-ip", ip, 20, 60))) return json(req, { error: "rate_limited" }, 429)

  const trade = str(body.trade, 40)
  const tradeOther = str(body.trade_other, 80)
  const role = str(body.role, 20)
  const tenure = str(body.tenure, 20)
  if (!trade || !TRADE.has(trade)) return json(req, { error: "trade_required" }, 400)
  if (trade === "other" && !tradeOther) return json(req, { error: "trade_other_required" }, 400)
  if (trade !== "not_d2d" && (!role || !ROLE.has(role))) return json(req, { error: "role_required" }, 400)
  if (role && !ROLE.has(role)) return json(req, { error: "invalid_profile" }, 400)
  if (tenure && !TENURE.has(tenure)) return json(req, { error: "invalid_profile" }, 400)

  const { data: lead } = await admin
    .from("giveaway_leads")
    .select("id,email,phone_e164,status,is_test,profile_token_hash,profile_token_expires_at,profile_saved_at,hl_contact_id")
    .eq("id", leadId)
    .maybeSingle()
  if (!lead || lead.status !== "entered" || !lead.profile_token_hash) return json(req, { error: "unauthorized" }, 401)

  if (!lead.profile_token_expires_at || Date.parse(lead.profile_token_expires_at) < Date.now()) {
    return json(req, { error: "unauthorized" }, 401)
  }
  if ((await profileTokenHash(lead.id, token)) !== lead.profile_token_hash) return json(req, { error: "unauthorized" }, 401)

  const profile = {
    trade,
    trade_other: trade === "other" ? tradeOther : null,
    role: trade === "not_d2d" ? null : role,
    tenure: trade === "not_d2d" ? null : (tenure ?? null),
  }

  const { error } = await admin.from("giveaway_leads").update({
    profile,
    profile_saved_at: new Date().toISOString(),
    profile_token_hash: null,
    profile_token_expires_at: null,
  }).eq("id", lead.id).eq("profile_token_hash", lead.profile_token_hash)
  if (error) return json(req, { error: "save_failed" }, 500)

  if (hlConfigured() && !lead.is_test) {
    const work = hlSync({
      email: lead.email,
      phone: lead.phone_e164,
      tags: profileTags({ trade: profile.trade, role: profile.role, tenure: profile.tenure }),
      source: "d2djob.com/airpods",
    })
      .then((id) => admin.from("giveaway_leads").update({ hl_contact_id: id ?? lead.hl_contact_id, hl_synced_at: new Date().toISOString(), hl_error: null }).eq("id", lead.id))
      .catch((e) => admin.from("giveaway_leads").update({ hl_error: String(e.message).slice(0, 200) }).eq("id", lead.id))
    // @ts-ignore EdgeRuntime is provided by Supabase
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work)
    else await work
  }

  return json(req, { ok: true })
})
