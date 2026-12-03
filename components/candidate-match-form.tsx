import Script from "next/script"

export function CandidateMatchForm() {
  return (
    <section id="get-matched" className="scroll-mt-24 grid gap-4">
      <p className="eyebrow">For reps</p>
      <h2 className="h-section text-[clamp(2rem,4vw,3rem)]">Get matched with a door-to-door sales job</h2>
      <p className="leading-relaxed text-muted-foreground">
        Tell the desk the trade you sell, the cities you can work, and how you want to be paid. The form below goes to
        the recruiting desk.
      </p>
      <div className="hl-embed overflow-hidden rounded-3xl border border-border">
        <iframe
          src="https://api.leadconnectorhq.com/widget/form/g8xXrImbYSa3VNFJnbff"
          className="hl-embed-frame"
          style={{ width: "100%", height: "100%", border: "none", borderRadius: "8px" }}
          id="inline-g8xXrImbYSa3VNFJnbff"
          data-layout="{'id':'INLINE'}"
          data-trigger-type="alwaysShow"
          data-trigger-value=""
          data-activation-type="alwaysActivated"
          data-activation-value=""
          data-deactivation-type="neverDeactivate"
          data-deactivation-value=""
          data-form-name="D2D Job Candidate Form"
          data-height="842"
          data-layout-iframe-id="inline-g8xXrImbYSa3VNFJnbff"
          data-form-id="g8xXrImbYSa3VNFJnbff"
          data-cookie-consent="true"
          data-cookie-consent-provider="auto"
          title="D2D Job Candidate Form"
        />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        The optional checkbox on the form is how you opt in to recruiting texts. Message
        frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for
        help. Consent is not a condition of applying. No mobile information will be shared
        with third parties or affiliates for marketing or promotional purposes. See our{" "}
        <a className="prose-link" href="/privacy/">
          Privacy Policy
        </a>{" "}
        and{" "}
        <a className="prose-link" href="/terms/">
          Terms of Service
        </a>
        .
      </p>
      <Script src="https://link.msgsndr.com/js/form_embed.js" strategy="afterInteractive" />
    </section>
  )
}
