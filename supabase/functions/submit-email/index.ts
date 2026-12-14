import { admin, allow, begin, cleanEmail, cleanUtm, hlReady, hlSync, ipHash, json, RULES_VERSION, str } from "../_shared/lib.ts"

// Step 1: save the email immediately as a partial lead. Returns the lead id used for steps 2 and 3.
Deno.serve(async (req) => {
  const body = await begin(req)
  if (body instanceof Response) return body

  // Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if (str(body.website)) return json(req, { lead_id: crypto.randomUUID(), status: "email_only", ref_code: "00000000" })

  const email = cleanEmail(body.email)
  if (!email) return json(req, { error: "invalid_email" }, 400)
  if (body.email_consent !== true) return json(req, { error: "consent_required" }, 400)

  const ip = await ipHash(req)
  if (!(await allow("submit-email", ip, 30, 60))) return json(req, { error: "rate_limited" }, 429)

  const row = {
    email,
    campaign: str(body.campaign, 80),
    utm: cleanUtm(body.utm),
    landing_url: str(body.landing_url, 500),
    referred_by: str(body.ref, 16),
    email_consent_at: new Date().toISOString(),
    rules_version: RULES_VERSION,
    ip_hash: ip,
    user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300),
  }

  const existing = await admin.from("giveaway_leads").select("id,status,ref_code,is_test,hl_contact_id").eq("email_lower", email.toLowerCase()).maybeSingle()
  if (existing.data) {
    // Already on the list. Do not hand back the id of an entered lead.
    if (existing.data.status === "entered") {
      return json(req, { lead_id: null, status: "entered", ref_code: existing.data.ref_code })
    }
    // Never made it into HighLevel (HL was down or not configured): retry now. Never blocks the form.
    if (!existing.data.hl_contact_id && !existing.data.is_test) {
      const hl = await syncToHighLevel(email)
      if (hl) await admin.from("giveaway_leads").update(hl).eq("id", existing.data.id)
    }
    return json(req, { lead_id: existing.data.id, status: existing.data.status, ref_code: existing.data.ref_code })
  }

  // HighLevel first: contact + tags + "New Lead" opportunity, then the local row.
  const hl = await syncToHighLevel(email)

  const { data, error } = await admin.from("giveaway_leads").insert({ ...row, ...(hl ?? {}) }).select("id,status,ref_code").single()
  if (error || !data) {
    console.error("insert failed", error?.code)
    return json(req, { error: "server_error" }, 500)
  }

  return json(req, { lead_id: data.id, status: data.status, ref_code: data.ref_code })
})

/** Returns the HighLevel columns to store on the lead, or null when HighLevel is not configured. Never throws. */
async function syncToHighLevel(email: string): Promise<Record<string, unknown> | null> {
  try {
    if (!(await hlReady())) return null
    const id = await hlSync({ email, tags: ["d2djob-newsletter", "d2djob-airpods-form"], source: "d2djob.com/airpods" })
    return { hl_contact_id: id, hl_synced_at: new Date().toISOString(), hl_error: null }
  } catch (e) {
    console.error("highlevel sync failed", String((e as Error)?.message ?? e).slice(0, 120))
    return { hl_error: String((e as Error)?.message ?? e).slice(0, 200) }
  }
}
