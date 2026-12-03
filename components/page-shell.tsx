import Link from "next/link"
import { industries } from "@/data/industries"
import { fiberMarkets } from "@/data/locations"
import { PublicHeader } from "@/components/public-header"
import { PillLink } from "@/components/pill-link"
import { BrandLogo } from "@/components/brand-logo"

export function PageShell({ children }: { children: React.ReactNode }) {
  const fiber = fiberMarkets().slice(0, 8)
  return (
    <>
      <PublicHeader />
      <main id="content" className="flex-1 pt-[4.5rem]">
        {children}
      </main>
      <footer className="mt-8 border-t border-border">
        <div className="mx-auto max-w-[1200px] px-6 py-20">
          <div className="grid gap-12 md:grid-cols-4">
            <div>
              <BrandLogo />
              <p className="mt-3 max-w-xs text-sm text-muted-foreground">
                A recruiting desk from Swyft Marketing. Companies and door-to-door reps meet in one private network.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <PillLink href="/#get-matched" className="px-6 py-3 text-sm">
                  Join the Network
                </PillLink>
                <PillLink href="/employers" variant="outline" className="px-6 py-3 text-sm">
                  I&apos;m hiring reps
                </PillLink>
              </div>
            </div>
            <div>
              <p className="eyebrow">Industries</p>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {industries.map((industry) => (
                  <li key={industry.slug}>
                    <Link className="hover:text-foreground" href={`/jobs/${industry.slug}`}>
                      {industry.name} jobs
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="eyebrow">AT&T Fiber markets</p>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {fiber.map((location) => (
                  <li key={location.slug}>
                    <Link className="hover:text-foreground" href={`/fiber-sales-jobs/${location.slug}`}>
                      {location.city}, {location.state}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link className="hover:text-foreground" href="/jobs/fiber">
                    All fiber markets
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="eyebrow">Network</p>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link className="hover:text-foreground" href="/#talent">
                    Talent desk
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/jobs">
                    Door to door sales jobs
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/employers">
                    For employers
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/door-to-door-sales">
                    Door to door sales guide
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/app">
                    Field app
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/sitemap">
                    Sitemap
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/privacy">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-foreground" href="/terms">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <p className="num mt-16 text-xs text-subtle-foreground">
            © {new Date().getFullYear()} D2D Job, a Swyft Marketing network.
          </p>
        </div>
      </footer>
    </>
  )
}
