"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6 py-24 text-center">
      <div className="flex max-w-md flex-col items-center gap-5">
        <p className="font-display text-6xl font-bold text-red">500</p>
        <h1 className="font-display text-2xl font-bold">Something broke on our side.</h1>
        <p className="text-sm leading-relaxed text-muted">
          The error was logged. This is not a fake success page — it is a real failure, and we are on it.
        </p>
        {error.digest ? <p className="text-xs text-muted/70">Ref: {error.digest}</p> : null}
        <button onClick={reset} className="rounded-full bg-gold px-6 py-2.5 text-sm font-medium text-[#171105]">
          Try again
        </button>
      </div>
    </div>
  );
}
