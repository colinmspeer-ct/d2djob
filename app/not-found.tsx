import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { PillLink } from "@/components/pill-link";

export default function NotFound() {
  return (
    <PageShell>
      <div className="mx-auto max-w-xl px-6 py-20">
        <p className="eyebrow">404</p>
        <h1 className="h-hero mt-5 text-[clamp(2.5rem,6vw,4rem)]">That page is not on the desk.</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          The profile may be unpublished, or the city is not in the location list.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <PillLink href="/">Back to the home page</PillLink>
          <PillLink href="/jobs" variant="outline">
            Browse jobs
          </PillLink>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Or{" "}
          <Link href="/#get-matched" className="prose-link">
            join the network
          </Link>
          .
        </p>
      </div>
    </PageShell>
  );
}
