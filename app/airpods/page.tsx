import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { PageShell } from "@/components/page-shell"
import { GiveawayFlow } from "@/components/giveaway/giveaway-flow"
import { seoMetadata } from "@/lib/seo"

const title = "Win free AirPods 4"
const description =
  "Join the D2D Job newsletter for the best door-to-door jobs and rep tips, and enter to win Apple AirPods 4. No purchase necessary."

export const metadata: Metadata = {
  ...seoMetadata(title, description, "/airpods"),
  robots: { index: false, follow: false },
}

const perks = [
  { label: "The newsletter", text: "Real door-to-door openings and tips from reps who sell for a living." },
  { label: "The drawing", text: "Verify your mobile number and you're entered for a free pair of Apple AirPods 4." },
  { label: "The catch", text: "None. No purchase necessary, and one entry per person." },
]

export default function AirpodsPage() {
  return (
    <PageShell>
      <section className="mx-auto grid max-w-6xl items-start gap-x-16 gap-y-8 px-6 py-10 md:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="grid gap-5 lg:col-start-1 lg:row-start-1">
          <p className="eyebrow">Free AirPods 4 drawing</p>
          <h1 className="h-hero">Win free AirPods 4.</h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            Join the D2D Job newsletter, the best door-to-door jobs and rep tips, and get entered in the drawing. It takes
            two steps and about a minute.
          </p>
          <Image
            src="/images/airpods-4.jpg"
            alt="Apple AirPods 4 in an open charging case, the prize in this drawing"
            width={900}
            height={870}
            className="mt-2 w-full max-w-md justify-self-start rounded-3xl bg-[#0a0a0a] ring-1 ring-foreground/10"
          />
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <GiveawayFlow />
        </div>
        <ul className="grid gap-4 border-t border-border pt-6 lg:col-start-1 lg:row-start-2">
          {perks.map((perk) => (
            <li key={perk.label} className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-4">
              <span className="eyebrow pt-0.5">{perk.label}</span>
              <span className="leading-relaxed">{perk.text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          No purchase necessary to enter or win. Open to legal residents of the 50 United States and D.C., 18 or older.
          Void where prohibited. Sponsored by D2D Job, Media, PA 19063. This promotion is not sponsored, endorsed or
          administered by, or associated with, Meta, Facebook, Instagram or Apple. See the{" "}
          <Link className="prose-link" href="/airpods/rules/">
            official rules
          </Link>{" "}
          and the{" "}
          <Link className="prose-link" href="/privacy/">
            privacy policy
          </Link>
          .
        </p>
      </section>
    </PageShell>
  )
}
