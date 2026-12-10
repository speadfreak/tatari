import Link from "next/link";
import { Hammer, SearchX } from "lucide-react";
import { LogoMark } from "@/components/site/logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 py-24 text-center">
      <div className="flex max-w-md flex-col items-center gap-6">
        <LogoMark size={64} />
        <p className="font-display text-7xl font-bold text-gold">404</p>
        <h1 className="font-display text-2xl font-bold">This page hasn&apos;t been built yet.</h1>
        <p className="text-sm leading-relaxed text-muted">
          Even the hardestworking pages take a break sometimes. The link may be old, or the page moved.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-gold px-6 py-2.5 text-sm font-medium text-[#171105]">
            Back home
          </Link>
          <Link href="/browse" className="flex items-center gap-2 rounded-full border border-line px-6 py-2.5 text-sm text-ink hover:border-gold">
            <SearchX className="size-4" aria-hidden="true" /> Browse jobs
          </Link>
          <Link href="/contact" className="flex items-center gap-2 rounded-full border border-line px-6 py-2.5 text-sm text-ink hover:border-gold">
            <Hammer className="size-4" aria-hidden="true" /> Report it
          </Link>
        </div>
      </div>
    </div>
  );
}
