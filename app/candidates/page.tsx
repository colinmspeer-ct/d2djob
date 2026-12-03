import type { Metadata } from "next"
import Link from "next/link"
import { ListingFilters } from "@/components/filters"
import { LiveFilter } from "@/components/live-filter"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { JsonLd } from "@/components/json-ld"
import { PageShell } from "@/components/page-shell"
import { ProfileCard } from "@/components/profile-card"
import { listPublicCandidates } from "@/lib/queries"
import { breadcrumbJsonLd, seoMetadata, type Crumb } from "@/lib/seo"

const title = "Rep profiles"
const description =
  "Browse anonymized door-to-door sales reps after they interview with the desk. Example profiles are labeled and are not people you can hire."

export const metadata: Metadata = seoMetadata(title, description, "/candidates")

const crumbs: Crumb[] = [
  { name: "Home", path: "/" },
  { name: "Rep profiles", path: "/candidates" },
]

export const instant = false;

export default async function CandidatesPage() {
  const candidates = await listPublicCandidates("", "", false)

  return (
    <PageShell>
      <article className="mx-auto max-w-[1200px] px-6 py-14">
        <JsonLd data={breadcrumbJsonLd(crumbs)} />
        <LiveFilter />
        <Breadcrumbs items={crumbs} />
        <p className="mt-4 eyebrow">Talent desk</p>
        <h1 className="h-hero mt-5 max-w-3xl text-[clamp(2.75rem,6vw,4.75rem)]">Rep profiles</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Approved reps show up here with the work they do and the offer they will take. Phone numbers stay at the
          desk. Hiring managers start on the{" "}
          <Link href="/employers" className="prose-link">
            employers page
          </Link>
          .
        </p>
        <div className="mt-8">
          <ListingFilters basePath="/candidates" industry="" location="" showTravel />
        </div>
        <p className="mt-6 text-sm text-muted-foreground" data-filter-count>
          {candidates.length} {candidates.length === 1 ? "profile" : "profiles"}. Profiles marked Example are
          fictional records, not people you can hire.
        </p>
        {candidates.length === 0 ? (
          <p className="mt-8 rounded-3xl border border-border bg-card px-5 py-10 text-center">
            Nobody is published on the desk yet.
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.map((candidate) => (
              <li
                key={candidate.id}
                data-filter-item
                data-industries={candidate.industries.map((industry) => industry.slug).join(" ")}
                data-location={candidate.locationSlug}
                data-travel={candidate.willingToTravel ? "1" : "0"}
              >
                <ProfileCard candidate={candidate} />
              </li>
            ))}
          </ul>
        )}
      </article>
    </PageShell>
  )
}
