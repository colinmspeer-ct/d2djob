import { admin, allow, begin, codeHash, hlConfigured, hlSync, ipHash, json, newProfileToken, PROFILE_TOKEN_TTL_MS, profileTags, profileTokenHash, str, twilioCheck } from "../_shared/lib.ts"

const MAX_ATTEMPTS = 5

// Step 3: check the code. Only a verified phone is entered in the drawing.
// A one-time profile_token is issued so the required experience step can call save-profile.
Deno.serve(async (req) => {
  const body = await begin(req)
  if (body instanceof Response) return body

  const leadId = str(body.lead_id, 64)
  const code = str(body.code, 12)?.replace(/\D/g, "")
  if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) return json(req, { error: "invalid_lead" }, 400)
  if (!code || code.length !== 6) return json(req, { error: "invalid_code" }, 400)

  const ip = await ipHash(req)
  if (!(await allow("verify-code", ip, 40, 60))) return json(req, { error: "rate_limited" }, 429)

  const { data: lead } = await admin.from("giveaway_leads").select("id,email,phone_e164,status,ref_code,is_test,sms_marketing_opt_in,profile,profile_saved_at").eq("id", leadId).maybeSingle()
  if (!lead || !lead.phone_e164) return json(req, { error: "invalid_lead" }, 404)
  if (lead.status === "entered") {
    if (lead.profile_saved_at) return json(req, { status: "entered", ref_code: lead.ref_code })
    const profileToken = newProfileToken()
    await admin.from("giveaway_leads").update({
      profile_token_hash: await profileTokenHash(lead.id, profileToken),
      profile_token_expires_at: new Date(Date.now() + PROFILE_TOKEN_TTL_MS).toISOString(),
    }).eq("id", lead.id)
    return json(req, { status: "entered", ref_code: lead.ref_code, profile_token: profileToken })
  }

  const { data: otp } = await admin
    .from("giveaway_otps").select("*").eq("lead_id", lead.id).is("consumed_at", null)
    .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!otp) return json(req, { error: "code_expired" }, 410)
  if (otp.attempts >= MAX_ATTEMPTS) return json(req, { error: "too_many_attempts" }, 429)

  await admin.from("giveaway_otps").update({ attempts: otp.attempts + 1 }).eq("id", otp.id)

  const ok = otp.provider === "twilio_verify"
    ? await twilioCheck(lead.phone_e164, code)
    : (await codeHash(lead.id, code)) === otp.code_hash
  if (!ok) return json(req, { error: "wrong_code", attempts_left: MAX_ATTEMPTS - otp.attempts - 1 }, 400)

  const now = new Date().toISOString()
  const profileToken = newProfileToken()
  const { error } = await admin.from("giveaway_leads").update({
    status: "entered",
    phone_verified_at: now,
    profile_token_hash: await profileTokenHash(lead.id, profileToken),
    profile_token_expires_at: new Date(Date.now() + PROFILE_TOKEN_TTL_MS).toISOString(),
  }).eq("id", lead.id)
  if (error) {
    // Unique index: this phone was verified by another lead in the meantime.
    return json(req, { error: "phone_already_entered" }, 409)
  }
  await admin.from("giveaway_otps").update({ consumed_at: now }).eq("id", otp.id)

  if (hlConfigured() && !lead.is_test) {
    const profile = lead.profile as { trade?: string; role?: string | null; tenure?: string | null } | null
    const work = hlSync({ email: lead.email, phone: lead.phone_e164, tags: ["d2djob-newsletter", "airpods-entered", ...(lead.sms_marketing_opt_in ? ["d2djob-sms-optin"] : []), ...(profile?.trade ? profileTags({ trade: profile.trade, role: profile.role, tenure: profile.tenure }) : [])], source: "d2djob.com/airpods" })
      .then((id) => admin.from("giveaway_leads").update({ hl_contact_id: id, hl_synced_at: new Date().toISOString(), hl_error: null }).eq("id", lead.id))
      .catch((e) => admin.from("giveaway_leads").update({ hl_error: String(e.message).slice(0, 200) }).eq("id", lead.id))
    // @ts-ignore EdgeRuntime is provided by Supabase
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work)
    else await work
  }

  return json(req, { status: "entered", ref_code: lead.ref_code, profile_token: profileToken })
})
