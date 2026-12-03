"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { giveaway, smsDisclosure, smsMarketingConsent, smsVerifyConsent } from "@/lib/giveaway"
import { loadPixel, trackEvent } from "./pixel"

type Step = "email" | "phone" | "code" | "done"

const inputClass =
  "h-14 w-full rounded-xl border border-border-strong bg-background px-4 text-lg outline-none transition-colors placeholder:text-subtle-foreground focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-foreground/30 disabled:opacity-60"
const buttonClass =
  "inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-8 text-lg font-medium text-primary-foreground transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:pointer-events-none disabled:opacity-60"

const errorCopy: Record<string, string> = {
  invalid_email: "That email doesn't look right. Check it and try again.",
  invalid_phone: "Enter a 10-digit US mobile number.",
  consent_required: "Check the box to agree to the verification text.",
  rate_limited: "Too many tries. Wait a few minutes and try again.",
  too_many_codes: "Too many codes sent to this number. Try again in an hour.",
  phone_already_entered: "That number is already entered in the drawing.",
  already_entered: "You're already entered.",
  wrong_code: "That code isn't right. Try again.",
  code_expired: "That code expired. Send a new one.",
  too_many_attempts: "Too many wrong tries. Send a new code.",
  sms_not_configured: "Text verification isn't switched on yet. Check back soon.",
  daily_cap: "Text verification is busy right now. Try again tomorrow.",
  send_failed: "We couldn't send the text. Check the number and try again.",
}

function landingParams() {
  const params = new URLSearchParams(window.location.search)
  const utm: Record<string, string> = {}
  params.forEach((v, k) => {
    if (/^(utm_[a-z_]+|fbclid|ad_id|adset_id|campaign_id|placement)$/.test(k)) utm[k] = v
  })
  return { utm, ref: params.get("ref") }
}

async function call(path: string, body: Record<string, unknown>) {
  try {
    const res = await fetch(`${giveaway.apiBase}/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { ok: res.ok, data }
  } catch {
    return { ok: false, data: { error: "network" } as Record<string, unknown> }
  }
}

function message(data: Record<string, unknown>) {
  const code = String(data.error ?? "")
  return errorCopy[code] ?? "Something went wrong. Try again in a minute."
}

function formatPhone(value: string) {
  const d = value.replace(/\D/g, "").replace(/^1(?=\d{10})/, "").slice(0, 10)
  if (d.length < 4) return d
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}

const progress: Record<Step, number> = { email: 0, phone: 50, code: 75, done: 100 }

export function GiveawayFlow() {
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [consentVerify, setConsentVerify] = useState(false)
  const [consentMarketing, setConsentMarketing] = useState(false)
  const [website, setWebsite] = useState("") // honeypot
  const [leadId, setLeadId] = useState<string | null>(null)
  const [refCode, setRefCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [copied, setCopied] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    loadPixel(giveaway.pixelId)
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  useEffect(() => {
    if (step !== "email") heading.current?.focus()
  }, [step])

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { utm, ref } = landingParams()
    const { ok, data } = await call("submit-email", {
      email,
      email_consent: true,
      website,
      ref,
      utm,
      campaign: utm.utm_campaign ?? null,
      landing_url: window.location.href.split("#")[0],
    })
    setBusy(false)
    if (!ok) return setError(message(data))
    trackEvent("Lead")
    setRefCode(typeof data.ref_code === "string" ? data.ref_code : null)
    if (data.status === "entered") return setStep("done")
    setLeadId(typeof data.lead_id === "string" ? data.lead_id : null)
    setStep("phone")
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault()
    setError(null)
    if (!consentVerify) return setError(errorCopy.consent_required)
    setBusy(true)
    const { ok, data } = await call("send-code", {
      lead_id: leadId,
      phone,
      sms_consent: true,
      sms_marketing: consentMarketing,
      consent_text: `${smsVerifyConsent}${consentMarketing ? ` ${smsMarketingConsent}` : ""} ${smsDisclosure}`,
      website,
    })
    setBusy(false)
    if (!ok) return setError(message(data))
    setCode("")
    setCooldown(Number(data.resend_in) || 30)
    setStep("code")
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { ok, data } = await call("verify-code", { lead_id: leadId, code })
    setBusy(false)
    if (!ok) return setError(message(data))
    trackEvent("CompleteRegistration", { content_name: "airpods-giveaway" })
    setRefCode(typeof data.ref_code === "string" ? data.ref_code : refCode)
    setStep("done")
  }

  const shareUrl = `https://d2djob.com/airpods${refCode ? `?ref=${refCode}` : ""}`
  const shareText = `Free AirPods drawing + the best door-to-door jobs from D2D Job. Enter here: ${shareUrl}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError("Couldn't copy. Select and copy the link instead.")
    }
  }

  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10 sm:rounded-3xl sm:p-8" id="enter">
      {step !== "email" ? (
        <div className="mb-4 sm:mb-6" role="group" aria-label="Entry progress">
          <div className="mb-2 flex items-center justify-between text-sm text-muted-foreground">
            <span>{step === "done" ? "You're in" : "You're almost done"}</span>
            <span className="num">{progress[step]}%</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress[step]}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500"
              style={{ width: `${progress[step]}%` }}
            />
          </div>
        </div>
      ) : null}

      {step === "email" ? (
        <form onSubmit={submitEmail} className="grid gap-3 sm:gap-4" noValidate>
          <div>
            <h2 className="text-xl font-medium tracking-tight sm:text-2xl">Enter your email</h2>
            <p className="mt-1 text-sm leading-snug text-muted-foreground sm:mt-2 sm:text-base">
              Real opportunities, tips, and free training — then you&apos;re in the drawing.
            </p>
          </div>
          <div className="grid gap-2">
            <label htmlFor="gw-email" className="text-sm font-medium">
              Email address
            </label>
            <input
              id="gw-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              aria-describedby={error ? "gw-error" : undefined}
            />
          </div>
          <HoneyPot value={website} onChange={setWebsite} />
          <button type="submit" className={buttonClass} disabled={busy || !email.includes("@")}>
            {busy ? "Saving…" : "Enter to win AirPods"}
          </button>
          <p className="text-xs leading-snug text-muted-foreground sm:text-sm sm:leading-relaxed">
            By joining you agree to get the D2D Job newsletter by email. Unsubscribe any time. No purchase necessary.
            See the{" "}
            <Link className="prose-link" href="/airpods/rules/">
              official rules
            </Link>{" "}
            and{" "}
            <Link className="prose-link" href="/privacy/">
              privacy policy
            </Link>
            .
          </p>
        </form>
      ) : null}

      {step === "phone" ? (
        <form onSubmit={sendCode} className="grid gap-3 sm:gap-4" noValidate>
          <div>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-medium tracking-tight outline-none sm:text-2xl">
              You&apos;re almost done!
            </h2>
            <p className="mt-1 text-sm leading-snug text-muted-foreground sm:mt-2 sm:text-base sm:leading-relaxed">
              Enter your mobile number and verify it with a text code to be entered in the AirPods drawing. No verified
              phone, no entry.
            </p>
          </div>
          <div className="grid gap-2">
            <label htmlFor="gw-phone" className="text-sm font-medium">
              Mobile number
            </label>
            <input
              id="gw-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              autoCorrect="off"
              enterKeyHint="send"
              placeholder="(555) 123-4567"
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              className={inputClass}
              aria-describedby={error ? "gw-error" : undefined}
            />
          </div>
          <HoneyPot value={website} onChange={setWebsite} />
          <label className="flex min-h-11 items-start gap-3 text-sm leading-snug sm:leading-relaxed">
            <input
              type="checkbox"
              checked={consentVerify}
              onChange={(e) => setConsentVerify(e.target.checked)}
              className="mt-0.5 size-6 shrink-0 accent-[hsl(0_0%_97%)]"
            />
            <span>{smsVerifyConsent}</span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-sm leading-snug text-muted-foreground sm:leading-relaxed">
            <input
              type="checkbox"
              checked={consentMarketing}
              onChange={(e) => setConsentMarketing(e.target.checked)}
              className="mt-0.5 size-6 shrink-0 accent-[hsl(0_0%_97%)]"
            />
            <span>{smsMarketingConsent}</span>
          </label>
          <button type="submit" className={buttonClass} disabled={busy || phone.replace(/\D/g, "").length < 10}>
            {busy ? "Sending…" : "Text me my code"}
          </button>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {smsDisclosure} See the{" "}
            <Link className="prose-link" href="/privacy/">
              privacy policy
            </Link>
            , <Link className="prose-link" href="/terms/">terms</Link> and{" "}
            <Link className="prose-link" href="/airpods/rules/">
              official rules
            </Link>
            . No purchase necessary.
          </p>
        </form>
      ) : null}

      {step === "code" ? (
        <form onSubmit={verify} className="grid gap-3 sm:gap-4" noValidate>
          <div>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-medium tracking-tight outline-none sm:text-2xl">
              Enter your code
            </h2>
            <p className="mt-2 text-muted-foreground">
              We texted a 6-digit code to <span className="num text-foreground">{phone}</span>. It expires in 10 minutes.
            </p>
          </div>
          <div className="grid gap-2">
            <label htmlFor="gw-code" className="text-sm font-medium">
              6-digit code
            </label>
            <input
              id="gw-code"
              name="one-time-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoCorrect="off"
              autoCapitalize="none"
              pattern="[0-9]*"
              enterKeyHint="done"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className={`${inputClass} num text-center text-2xl tracking-[0.4em]`}
              aria-describedby={error ? "gw-error" : undefined}
            />
          </div>
          <button type="submit" className={buttonClass} disabled={busy || code.length !== 6}>
            {busy ? "Checking…" : "Verify and enter"}
          </button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <button
              type="button"
              className="prose-link disabled:no-underline disabled:opacity-60"
              disabled={cooldown > 0 || busy}
              onClick={() => sendCode()}
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </button>
            <button
              type="button"
              className="prose-link"
              onClick={() => {
                setError(null)
                setStep("phone")
              }}
            >
              Wrong number?
            </button>
          </div>
        </form>
      ) : null}

      {step === "done" ? (
        <div className="grid gap-5">
          <div>
            <h2 ref={heading} tabIndex={-1} className="text-2xl font-medium tracking-tight outline-none">
              You&apos;re in the drawing.
            </h2>
            <p className="mt-2 text-muted-foreground">
              Your number is verified and your entry is counted. We&apos;ll email and text you if you win. Watch your inbox
              for the D2D Job newsletter.
            </p>
          </div>
          <div className="rounded-2xl bg-muted p-4">
            <p className="text-sm font-medium">Know a rep who&apos;d want free AirPods?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Send them your link. Everyone enters on their own. There is one entry per person.
            </p>
            <p className="num mt-3 break-all rounded-lg border border-border bg-background px-3 py-2 text-sm">{shareUrl}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={copyLink} className="h-11 rounded-full border border-border-strong text-sm font-medium hover:bg-surface-muted">
                {copied ? "Copied" : "Copy link"}
              </button>
              <a
                href={`sms:?&body=${encodeURIComponent(shareText)}`}
                className="inline-flex h-11 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
              >
                Text a friend
              </a>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Looking for a job in the field?{" "}
            <Link className="prose-link" href="/#get-matched">
              Get matched with a door-to-door team
            </Link>
            .
          </p>
        </div>
      ) : null}

      <p id="gw-error" role="alert" aria-live="assertive" className="mt-4 min-h-5 text-sm text-destructive">
        {error}
      </p>
    </div>
  )
}

function HoneyPot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  )
}
