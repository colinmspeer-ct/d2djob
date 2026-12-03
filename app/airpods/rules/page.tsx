import type { Metadata } from "next"
import Link from "next/link"
import { PageShell } from "@/components/page-shell"
import { giveaway, placeholdersOpen } from "@/lib/giveaway"
import { seoMetadata } from "@/lib/seo"

const title = "AirPods drawing rules"
const description =
  "Official rules for the D2D Job free AirPods drawing: no purchase necessary, how to enter, the prize, the odds and the sponsor."

export const metadata: Metadata = {
  ...seoMetadata(title, description, "/airpods/rules"),
  robots: { index: false, follow: false },
}

function Slot({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>
  return (
    <mark className="rounded bg-foreground/15 px-1.5 py-0.5 font-medium text-foreground" data-placeholder>
      [{label}]
    </mark>
  )
}

export default function AirpodsRulesPage() {
  const g = giveaway
  return (
    <PageShell>
      <article className="mx-auto grid max-w-3xl gap-6 px-6 py-14">
        <header className="grid gap-3">
          <p className="eyebrow">Official rules</p>
          <h1 className="h-hero text-[clamp(2.5rem,5.5vw,4.25rem)]">D2D Job AirPods Drawing</h1>
          <p className="text-sm text-muted-foreground">Rules version {g.rulesVersion}</p>
        </header>

        {placeholdersOpen() ? (
          <p className="rounded-2xl border border-border-strong bg-muted p-4 text-sm leading-relaxed">
            <strong>Draft rules.</strong> The highlighted fields are filled in before the drawing opens. The drawing does
            not open until they are.
          </p>
        ) : null}

        <p className="text-lg font-medium">NO PURCHASE NECESSARY TO ENTER OR WIN. A PURCHASE WILL NOT INCREASE YOUR CHANCES OF WINNING.</p>

        <section className="grid gap-3">
          <h2 className="text-2xl">1. Sponsor</h2>
          <p className="leading-relaxed">
            The drawing is sponsored by {g.sponsor}, {g.sponsorLocation} (&ldquo;Sponsor&rdquo;).
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">2. Eligibility</h2>
          <p className="leading-relaxed">
            Open to legal residents of the 50 United States and the District of Columbia who are 18 years of age or older
            at the time of entry. Employees of the Sponsor, and members of their households, are not eligible. Void where
            prohibited by law.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">3. Entry period</h2>
          <p className="leading-relaxed">
            The drawing begins on <Slot value={g.entryStart} label="ENTRY START DATE" /> and ends on{" "}
            <Slot value={g.entryEnd} label="ENTRY END DATE" /> (the &ldquo;Entry Period&rdquo;). The Sponsor&apos;s
            computer is the official timekeeper.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">4. How to enter</h2>
          <p className="leading-relaxed">
            During the Entry Period, go to d2djob.com/airpods, enter your email address, then enter a U.S. mobile phone
            number and the 6-digit code the Sponsor texts to it. Your entry counts only after the phone number is
            verified. Limit one (1) entry per person and one entry per phone number and email address. Entries made by
            bots, scripts or automated means, or with more than one identity, are void.
          </p>
          <p className="leading-relaxed">
            <strong>Alternate method of entry.</strong> To enter without a mobile phone, email{" "}
            <a className="prose-link" href={`mailto:${g.contactEmail}`}>
              {g.contactEmail}
            </a>{" "}
            during the Entry Period with the subject &ldquo;AirPods drawing&rdquo; and your full name and email address.
            Limit one entry per person across both methods.
          </p>
          <p className="leading-relaxed">
            Joining the newsletter is part of the sign-up flow, and you can unsubscribe at any time. Agreeing to
            marketing text messages is optional and is not a condition of entering or winning.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">5. Prize</h2>
          <p className="leading-relaxed">
            {g.prizeCount} prize: one (1) pair of <Slot value={g.prizeModel} label="AIRPODS MODEL" />. Approximate retail
            value: <Slot value={g.prizeValue} label="PRIZE VALUE, USD" />. No substitutions, cash equivalents or
            transfers, except that the Sponsor may substitute a prize of equal or greater value if the stated prize is
            unavailable. The winner is responsible for any taxes.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">6. Odds</h2>
          <p className="leading-relaxed">
            The odds of winning depend on the number of eligible entries received during the Entry Period.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">7. Drawing and winner notice</h2>
          <p className="leading-relaxed">
            The winner will be chosen in a random drawing from all eligible entries on or about{" "}
            <Slot value={g.drawingDate} label="DRAWING DATE" />. The winner will be contacted by email and text message
            at the details given at entry. If the winner does not respond within seven (7) days, or is not eligible, the
            prize may be awarded to an alternate winner drawn at random. The winner may be asked to confirm eligibility
            and sign an affidavit of eligibility and liability release before the prize is delivered.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">8. Winner list</h2>
          <p className="leading-relaxed">
            For the winner&apos;s first name and state, email{" "}
            <a className="prose-link" href={`mailto:${g.contactEmail}`}>
              {g.contactEmail}
            </a>{" "}
            within 60 days after the drawing date.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">9. Privacy and text messages</h2>
          <p className="leading-relaxed">
            Your information is used to run the drawing, to send the newsletter you signed up for, and, if you agree, to
            send text messages. The verification text is used to confirm your number and to tell you if you win. Message
            and data rates may apply. Reply STOP to opt out and HELP for help. See the{" "}
            <Link className="prose-link" href="/privacy/">
              privacy policy
            </Link>{" "}
            and{" "}
            <Link className="prose-link" href="/terms/">
              terms
            </Link>
            . We do not sell personal information.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">10. General conditions</h2>
          <p className="leading-relaxed">
            By entering, you agree to these rules and to the Sponsor&apos;s decisions, which are final. The Sponsor may
            cancel, change or suspend the drawing if it cannot run as planned, including because of fraud or technical
            failure. The Sponsor is not responsible for failed, late or misdirected entries or text messages. To the
            extent allowed by law, entrants release the Sponsor from claims arising from the drawing or the prize. This
            drawing is governed by the laws of the Commonwealth of Pennsylvania.
          </p>
          <p className="leading-relaxed">
            This promotion is in no way sponsored, endorsed or administered by, or associated with, Meta, Facebook,
            Instagram or Apple Inc. You are providing your information to the Sponsor and not to those companies.
          </p>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl">11. Contact</h2>
          <p className="leading-relaxed">
            {g.sponsorShort}
            <br />
            {g.sponsorLocation}
            <br />
            <a className="prose-link" href={`mailto:${g.contactEmail}`}>
              {g.contactEmail}
            </a>
          </p>
          <p className="leading-relaxed">
            <Link className="prose-link" href="/airpods/">
              Back to the drawing
            </Link>
          </p>
        </section>
      </article>
    </PageShell>
  )
}
