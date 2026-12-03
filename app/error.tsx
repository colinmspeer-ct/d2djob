"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-20">
      <p className="eyebrow">Error</p>
      <h1 className="h-hero mt-5 text-[clamp(2.5rem,6vw,4rem)]">This page did not load.</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
        Try it again. If it keeps failing, the desk log will have the reason.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-8 inline-flex items-center justify-center rounded-full bg-primary px-8 py-4 text-base font-medium text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}
