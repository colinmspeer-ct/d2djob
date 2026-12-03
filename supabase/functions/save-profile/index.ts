import {
  admin, allow, begin, hlConfigured, hlSync, ipHash, json, parseProfile, profileTags, profileTokenHash, str,
} from "../_shared/lib.ts"

// Optional write path for already-entered leads. The live form saves the profile
// with send-code instead. Auth is the one-time profile token, not a public lead id.
Deno.serve(async (req) => {
  const body = await begin(req)
  if (body instanceof Response) return body

  if (str(body.website)) return json(req, { ok: true })

  const leadId = str(body.lead_id, 64)
  const token = str(body.profile_token, 80)
  if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId) || !token) return json(req, { error: "unauthorized" }, 401)

  const ip = await ipHash(req)
  if (!(await allow("save-profile-ip", ip, 20, 60))) return json(req, { error: "rate_limited" }, 429)

  const parsed = parseProfile(body)
  if (!parsed.ok) return json(req, { error: parsed.error }, 400)
  const profile = parsed.profile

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
