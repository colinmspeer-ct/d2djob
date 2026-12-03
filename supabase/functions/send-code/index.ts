import {
  admin, allow, begin, cleanPhone, codeHash, hasProfileFields, hlConfigured, hlSync, ipHash, json, parseProfile, profileTags, quoSend, RULES_VERSION, smsProvider, str, twilioStart,
} from "../_shared/lib.ts"

const CONSENT_TEXT_VERSION = "sms-consent-2026-12-draft-1"
const TEST_CODE = "000000"
const MAX_SENDS_PER_DAY = Number(Deno.env.get("MAX_SENDS_PER_DAY") ?? "300")

// Step 2: save the phone and text a 6-digit code. Experience answers are accepted if sent
// so the previous combined phone+profile page keeps working until the frontend deploy finishes.
Deno.serve(async (req) => {
  const body = await begin(req)
  if (body instanceof Response) return body

  if (str(body.website)) return json(req, { ok: true, resend_in: 30 })

  const leadId = str(body.lead_id, 64)
  const phone = cleanPhone(body.phone)
  if (!leadId || !/^[0-9a-f-]{36}$/i.test(leadId)) return json(req, { error: "invalid_lead" }, 400)
  if (!phone) return json(req, { error: "invalid_phone" }, 400)
  if (body.sms_consent !== true) return json(req, { error: "consent_required" }, 400)

  const ip = await ipHash(req)
  if (!(await allow("send-code-ip", ip, 20, 60))) return json(req, { error: "rate_limited" }, 429)

  const { data: lead } = await admin.from("giveaway_leads").select("id,email,status,hl_contact_id").eq("id", leadId).maybeSingle()
  if (!lead) return json(req, { error: "invalid_lead" }, 404)
  if (lead.status === "entered") return json(req, { error: "already_entered" }, 409)

  // One verified entry per phone, including fictional 555-01xx test numbers.
  const { data: taken } = await admin
    .from("giveaway_leads").select("id").eq("phone_e164", phone.e164).not("phone_verified_at", "is", null).neq("id", lead.id).maybeSingle()
  if (taken) return json(req, { error: "phone_already_entered" }, 409)

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString()
  const [perLead, perPhone, perDay] = await Promise.all([
    admin.from("giveaway_otps").select("id", { count: "exact", head: true }).eq("lead_id", lead.id).gte("created_at", hourAgo),
    admin.from("giveaway_otps").select("id", { count: "exact", head: true }).eq("phone_e164", phone.e164).gte("created_at", hourAgo),
    admin.from("giveaway_otps").select("id", { count: "exact", head: true }).neq("provider", "test").gte("created_at", dayAgo),
  ])
  if ((perLead.count ?? 0) >= 4 || (perPhone.count ?? 0) >= 3) return json(req, { error: "too_many_codes" }, 429)

  const provider = phone.isTest ? "test" : smsProvider()
  if (provider === "none") return json(req, { error: "sms_not_configured" }, 503)
  if (provider !== "test" && (perDay.count ?? 0) >= MAX_SENDS_PER_DAY) return json(req, { error: "daily_cap" }, 503)

  // The new form always sends a profile. Missing fields are still accepted so the
  // previous phone-only page keeps working until the frontend deploy finishes.
  const parsed = hasProfileFields(body) ? parseProfile(body) : null
  if (parsed && !parsed.ok) return json(req, { error: parsed.error }, 400)
  const profile = parsed && parsed.ok ? parsed.profile : null

  const consentText = str(body.consent_text, 1200)
  const leadUpdate: Record<string, unknown> = {
    phone_e164: phone.e164,
    status: "phone_pending",
    is_test: phone.isTest,
    sms_marketing_opt_in: body.sms_marketing === true,
    sms_consent_at: new Date().toISOString(),
    sms_consent_text: `${CONSENT_TEXT_VERSION}: ${consentText ?? ""}`.slice(0, 1300),
    rules_version: RULES_VERSION,
  }
  if (profile) {
    leadUpdate.profile = profile
    leadUpdate.profile_saved_at = new Date().toISOString()
  }
  await admin.from("giveaway_leads").update(leadUpdate).eq("id", lead.id)

  let hash: string | null = null
  try {
    if (provider === "test") {
      hash = await codeHash(lead.id, TEST_CODE)
    } else if (provider === "twilio_verify") {
      await twilioStart(phone.e164)
    } else {
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0")
      hash = await codeHash(lead.id, code)
      await quoSend(
        phone.e164,
        `D2D Job: your AirPods drawing code is ${code}. It expires in 10 minutes. Msg&data rates may apply. Reply STOP to opt out, HELP for help.`,
      )
    }
    // Contacts go to HighLevel for follow-up. A HighLevel problem never blocks the code.
    if (hlConfigured() && !phone.isTest) {
      const work = hlSync({ email: lead.email, phone: phone.e164, tags: ["d2djob-newsletter", ...(profile ? profileTags(profile) : [])], source: "d2djob.com/airpods" })
        .then((id) => admin.from("giveaway_leads").update({ hl_contact_id: id, hl_synced_at: new Date().toISOString(), hl_error: null }).eq("id", lead.id))
        .catch((e) => admin.from("giveaway_leads").update({ hl_error: String(e.message).slice(0, 200) }).eq("id", lead.id))
      // @ts-ignore EdgeRuntime is provided by Supabase
      if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work)
    }
  } catch (e) {
    console.error("send failed", String((e as Error).message).slice(0, 120))
    await admin.from("giveaway_leads").update({ hl_error: String((e as Error).message).slice(0, 200) }).eq("id", lead.id)
    return json(req, { error: "send_failed" }, 502)
  }

  await admin.from("giveaway_otps").insert({
    lead_id: lead.id,
    phone_e164: phone.e164,
    code_hash: hash,
    provider,
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  })

  return json(req, { ok: true, resend_in: 30, test_number: phone.isTest })
})
