import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <PageShell>
      <div className="mx-auto max-w-xl px-6 py-20">
        <h1 className="text-4xl">That page is not on the desk.</h1>
        <p className="mt-3 text-muted-foreground">
          The profile may be unpublished, or the city is not in the location list.
        </p>
        <p className="mt-6">
          <Link href="/" className="text-sm font-medium underline underline-offset-4">
            Back to talent
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
