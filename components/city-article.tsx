import Link from "next/link"
import type { IndustrySlug } from "@/data/industries"
import type { PublicJob } from "@/lib/queries"
import { payLine } from "@/lib/format"
import type { Crumb, Faq } from "@/lib/seo"
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { FaqList } from "@/components/faq-list"
import { JsonLd } from "@/components/json-ld"

export function CityArticle({
  h1,
  paragraphs,
  faqs,
  crumbs,
  industrySlug,
  industryHref,
  industryLabel,
  citySlug,
  nearby,
  jobs,
}: {
  h1: string
  paragraphs: string[]
  faqs: Faq[]
  crumbs: Crumb[]
  industrySlug: IndustrySlug
  industryHref: string
  industryLabel: string
  citySlug: string
  nearby: { href: string; label: string }[]
  jobs: PublicJob[]
}) {
  return (
    <article className="mx-auto grid max-w-3xl gap-8 px-6 py-14">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <Breadcrumbs items={crumbs} />
      <header className="grid gap-4">
        <h1 className="h-hero text-[clamp(2.5rem,5.5vw,4.25rem)]">{h1}</h1>
        {paragraphs.slice(0, 1).map((paragraph) => (
          <p key={paragraph.slice(0, 40)} className="text-lg leading-relaxed text-muted-foreground">
            {paragraph}
          </p>
        ))}
      </header>
      {paragraphs.slice(1).map((paragraph) => (
        <p key={paragraph.slice(0, 48)} className="leading-relaxed">
          {paragraph}
        </p>
      ))}
      <p className="leading-relaxed">
        The trade, without the city detail, is on the{" "}
        <Link href={industryHref} className="prose-link">
          {industryLabel}
        </Link>{" "}
        page. The full map of door knocking work is the{" "}
        <Link href="/door-to-door-sales" className="prose-link">
          door-to-door sales jobs
        </Link>{" "}
        guide. Current postings are on the{" "}
        <Link href="/jobs" className="prose-link">
          jobs hub
        </Link>
        .
      </p>
      <section className="grid gap-3">
        <h2 className="text-2xl">Listings here</h2>
        {jobs.length === 0 ? (
          <p className="leading-relaxed">
            No published listing matches this city and trade yet. A sample record on the jobs hub is a demo, not an offer
            in this town.
          </p>
        ) : (
          <ul className="grid gap-3">
            {jobs.map((job) => (
              <li key={job.slug}>
                <Link href={`/job/${job.slug}`} className="block rounded-2xl border border-border bg-card p-4">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{job.title}</span>
                    {job.isSample ? (
                      <span className="badge-sample">
                        Example
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{payLine(job)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/?industry=${industrySlug}&location=${citySlug}`} className="text-sm font-medium underline underline-offset-4">
          Reps on the desk tagged for this trade and city
        </Link>
      </section>
      {nearby.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="text-2xl">Other city pages</h2>
          <ul className="flex flex-wrap gap-2">
            {nearby.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex rounded-full bg-card px-3 py-1.5 text-sm border border-border"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <FaqList faqs={faqs} />
    </article>
  )
}
