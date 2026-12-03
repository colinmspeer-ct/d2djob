import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { ListingFilters } from "@/components/filters";
import { LiveFilter } from "@/components/live-filter";
import { CandidateMatchForm } from "@/components/candidate-match-form";
import { PageShell } from "@/components/page-shell";
import { PillLink } from "@/components/pill-link";
import { ProfileCard } from "@/components/profile-card";
import { industries } from "@/data/industries";
import { fiberMarkets, locations } from "@/data/locations";
import { listPublicCandidates } from "@/lib/queries";
import { ogImage } from "@/lib/seo";
import { siteName, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "D2D Job — door-to-door sales reps" },
  description:
    "Browse anonymized door-to-door sales reps after they interview with the desk. Filter by industry and city, then send an invite or request a meeting.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "D2D Job — door-to-door sales reps",
    description: "Approved reps, without the phone number. Invite the ones you want to meet.",
    url: "/",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "D2D Job — door-to-door sales reps",
    description: "Approved reps, without the phone number. Invite the ones you want to meet.",
    images: [ogImage.url],
  },
};

const STEPS = [
  {
    n: "01",
    title: "Tell us what you want",
    body: "Reps share the work they do, the cities they can cover, and how they want to be paid. Companies tell the desk the market and the seat they need to fill.",
  },
  {
    n: "02",
    title: "We go to work",
    body: "The desk interviews every rep before a profile goes up, qualifies the fit, and handles the messages between both sides. We use our network and some smart tools to do that work — then a person makes the introduction.",
  },
  {
    n: "03",
    title: "Meet your match",
    body: "Companies send an invite or request a meeting from an anonymized profile. The introduction happens through the desk, not a cold list or a public job board.",
  },
];

export default async function Home() {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: siteName,
        url: siteUrl(),
        parentOrganization: { "@type": "Organization", name: "Swyft Marketing" },
      },
      { "@type": "WebSite", name: siteName, url: siteUrl() },
    ],
  };

  const candidates = await listPublicCandidates("", "", false);
  const marketCount = locations.length;
  const fiberCount = fiberMarkets().length;
  const tradeCount = industries.length;

  return (
    <PageShell>
      <JsonLd data={graph} />
      <LiveFilter />

      <section className="mx-auto max-w-[1200px] px-6 pb-16 pt-16 md:pt-24">
        <p className="eyebrow">A Swyft Marketing network · Door-to-door only</p>
        <h1 className="h-hero mt-6 max-w-[16ch]">
          The rooms you want to be in <em className="italic">aren&apos;t</em> job boards.
        </h1>
        <p className="measure mt-8 text-lg text-muted-foreground">
          D2D Job is a matchmaker for door-to-door sales. Reps get the best jobs for them. Owners
          get the best reps. Phone numbers stay at the desk until both sides agree to meet.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <PillLink href="/#get-matched">
            Join the Network <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </PillLink>
          <PillLink href="/employers" variant="outline">
            I&apos;m hiring reps
          </PillLink>
        </div>
        <div className="mt-16 overflow-hidden rounded-3xl border border-border">
          <Image
            src="/images/d2d-street-rep.jpg"
            alt="A door-to-door sales representative walking a residential sidewalk at golden hour"
            width={1536}
            height={1024}
            priority
            className="photo-bw h-[clamp(18rem,46vw,34rem)] w-full object-cover"
          />
        </div>
      </section>

      <section className="border-y border-border">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div>
            <p className="eyebrow">For companies</p>
            <h2 className="h-section mt-5 max-w-[16ch]">Find the door-to-door reps your company needs.</h2>
            <p className="mt-6 text-muted-foreground">
              Tell the desk the market and the seat. Browse anonymized profiles of reps who have
              already been interviewed, then send an invite or request a meeting. You get people who
              actually fit the work — not a stack of unscreened resumes.
            </p>
            <PillLink href="/employers" variant="outline" className="mt-8">
              I&apos;m hiring reps <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </PillLink>
          </div>
          <div className="overflow-hidden rounded-3xl border border-border">
            <Image
              src="/images/d2d-crew-team.jpg"
              alt="A door-to-door sales crew standing together outdoors"
              width={1536}
              height={1024}
              className="photo-bw h-[clamp(16rem,32vw,26rem)] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div className="order-2 overflow-hidden rounded-3xl border border-border lg:order-1">
            <Image
              src="/images/d2d-rep-homeowner.jpg"
              alt="A door-to-door sales representative speaking with a homeowner at the door"
              width={1536}
              height={1024}
              className="photo-bw h-[clamp(16rem,32vw,26rem)] w-full object-cover"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="eyebrow">For reps</p>
            <h2 className="h-section mt-5 max-w-[16ch]">Your next opportunity should be easier to find.</h2>
            <p className="mt-6 text-muted-foreground">
              One private form. The desk reads it, interviews you, and only then puts a profile in
              front of companies. You get matched to jobs that fit your market, your pay, and the
              kind of season you want — and your contact details stay off the public page.
            </p>
            <PillLink href="/#get-matched" className="mt-8">
              Join the Network <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </PillLink>
          </div>
        </div>
      </section>

      <section className="border-y border-border">
        <div className="mx-auto max-w-[1200px] px-6 py-24">
          <p className="eyebrow">How it works</p>
          <h2 className="h-section mt-5 max-w-[18ch]">Tell us what you want. We make the match.</h2>
          <ol className="mt-14 grid gap-px overflow-hidden border border-border bg-border md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.n} className="bg-background p-8 md:p-10">
                <span className="num text-sm text-subtle-foreground">{step.n}</span>
                <h3 className="mt-4 text-2xl">{step.title}</h3>
                <p className="mt-3 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1200px] px-6 py-24">
          <p className="eyebrow">The network</p>
          <h2 className="h-section mt-5 max-w-[16ch]">Built around real markets, not a list of ads.</h2>
          <dl className="mt-14 grid grid-cols-2 divide-x divide-y divide-border border border-border md:grid-cols-4 md:divide-y-0">
            <div className="px-5 py-8">
              <p className="eyebrow">Markets listed</p>
              <p className="num mt-3 text-3xl">{marketCount}</p>
            </div>
            <div className="px-5 py-8">
              <p className="eyebrow">Trades we recruit for</p>
              <p className="num mt-3 text-3xl">{tradeCount}</p>
            </div>
            <div className="px-5 py-8">
              <p className="eyebrow">Fiber markets on the map</p>
              <p className="num mt-3 text-3xl">{fiberCount}</p>
            </div>
            <div className="px-5 py-8">
              <p className="eyebrow">How introductions work</p>
              {/* PLACEHOLDER: live (non-sample) published profile count — all current profiles in the database are sample records. */}
              {/* PLACEHOLDER: live job count — all current jobs in the database are sample records. */}
              {/* PLACEHOLDER: customer results, hire counts, or testimonials — none exist in the repo. Do not invent them. */}
              <p className="mt-3 text-3xl leading-none font-heading">Mediated</p>
              <p className="mt-2 text-xs text-subtle-foreground">Phone numbers stay at the desk</p>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-24 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Everyone in the same place</p>
            <h2 className="h-section mt-5 max-w-[16ch]">Reps, teams, and open seats on one desk.</h2>
            <p className="mt-6 text-muted-foreground">
              Companies browse anonymized talent and published listings in one network. The
              recruiting desk is where interviews happen and introductions are made. You do not have
              to chase a stack of job boards and group chats to find the other side.
            </p>
          </div>
          <div className="overflow-hidden rounded-3xl border border-border">
            <Image
              src="/images/d2d-roofing-crew.jpg"
              alt="A door-to-door roofing crew standing at a job site"
              width={1536}
              height={1024}
              className="photo-bw h-[clamp(16rem,32vw,26rem)] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-6 py-24">
        <p className="eyebrow">The mission</p>
        <h2 className="h-section mt-5 max-w-[22ch]">
          Door-to-door teams and proven reps should be able to find each other without a public resume.
        </h2>
        <p className="measure mt-6 text-lg text-muted-foreground">
          We exist to match the right people to the right seats. A company should be able to read
          the work and the offer a rep will actually take. A rep should be seen by the right teams
          only. That is the whole desk.
        </p>
      </section>

      <section className="border-y border-border">
        <div className="mx-auto max-w-[1200px] px-6 py-24">
          <p className="eyebrow">Results</p>
          <h2 className="h-section mt-5 max-w-[18ch]">A good match is the result that matters.</h2>
          <p className="measure mt-6 text-muted-foreground">
            Every public profile has already sat for an interview. Every introduction is mediated, so
            a company can meet a rep without a phone number ever appearing on the page. When we have
            live placement figures you can stand behind, they will go here.
          </p>
          {/* PLACEHOLDER: Colin — add real placement counts, named customer results, or quotes once they exist. Do not invent them. */}
        </div>
      </section>

      <section id="talent" className="scroll-mt-24">
        <div className="mx-auto max-w-[1200px] px-6 pt-16 pb-8">
          <p className="eyebrow">Talent desk</p>
          <h2 className="h-section mt-5 max-w-3xl">Meet the reps. The name stays off the page.</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Approved reps show up here with the work history and the offer they will actually take.
            You send an invite or ask for a meeting. Phone numbers stay at the desk.
          </p>
        </div>
        <div className="mx-auto max-w-[1200px] px-6 py-8">
          <ListingFilters basePath="/" industry="" location="" showTravel />
          <p className="mt-6 text-sm text-muted-foreground" data-filter-count>
            {candidates.length} {candidates.length === 1 ? "profile" : "profiles"}. Profiles marked Example are fictional
            records, not people you can hire.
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
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-16">
        <CandidateMatchForm />
      </section>
    </PageShell>
  );
}
