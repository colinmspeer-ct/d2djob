import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { PageShell } from "@/components/page-shell"
import { GiveawayFlow } from "@/components/giveaway/giveaway-flow"
import { seoMetadata } from "@/lib/seo"

const title = "Win free AirPods 4"
const description =
  "Get the best real door-to-door opportunities, insider tips, and free training in your inbox, and enter to win Apple AirPods 4. No purchase necessary."

export const metadata: Metadata = {
  ...seoMetadata(title, description, "/airpods"),
  robots: { index: false, follow: false },
}

const perks = [
  { label: "The newsletter", text: "The best real door-to-door opportunities, insider tips, and free training. No fluff." },
  { label: "The drawing", text: "Get entered for a free pair of Apple AirPods 4. One entry per person." },
  { label: "The catch", text: "None. No purchase necessary, and one entry per person." },
]

export default function AirpodsPage() {
  return (
    <PageShell>
      <section className="mx-auto grid max-w-6xl items-start gap-x-16 gap-y-5 px-4 py-4 sm:px-6 sm:py-10 md:gap-y-8 md:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="grid gap-3 lg:col-start-1 lg:row-start-1 lg:gap-5">
          <div className="flex items-center gap-3 lg:block">
            <Image
              src="/images/airpods-4-thumb.jpg"
              alt="Apple AirPods 4, the prize in this drawing"
              width={128}
              height={128}
              priority
              className="size-16 shrink-0 rounded-2xl bg-[#0a0a0a] ring-1 ring-foreground/10 sm:size-20 lg:hidden"
            />
            <div className="min-w-0">
              <p className="eyebrow">Free AirPods 4 drawing</p>
              <h1 className="h-hero text-[2rem] leading-[1.05] sm:text-[2.75rem] lg:text-[clamp(3rem,7vw,6rem)]">
                Win free AirPods 4.
              </h1>
            </div>
          </div>
          <p className="max-w-xl text-base leading-snug text-muted-foreground sm:text-lg sm:leading-relaxed">
            Get the best real door-to-door opportunities, insider tips, and free training in your inbox, and get
            entered to win AirPods 4.
          </p>
          <Image
            src="/images/airpods-4.jpg"
            alt="Apple AirPods 4 in an open charging case, the prize in this drawing"
            width={900}
            height={900}
            priority
            className="mt-2 hidden w-full max-w-md justify-self-start rounded-3xl bg-[#0a0a0a] ring-1 ring-foreground/10 lg:block"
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
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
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
