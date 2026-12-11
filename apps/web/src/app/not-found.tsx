import { ArrowRight } from "lucide-react";
import { NeoButton, VelvetCard } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-xl items-center justify-center px-5 py-12">
      <VelvetCard variant="raised" padding="lg" className="w-full">
        <p className="num font-mono text-xs font-semibold text-[var(--tola-gold-ink)]">
          404 · Not found
        </p>
        <h1 className="t-h1 mt-2 text-[var(--fg)]">Nothing is weighed at this route.</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--fg-2)]">
          This link does not match an active ledger view, transit pass, or Work Passport.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <NeoButton
            href="/stage"
            variant="gold"
            size="md"
            iconRight={<ArrowRight className="size-4" strokeWidth={1.75} />}
          >
            Watch dual-screen demo
          </NeoButton>
          <NeoButton href="/" variant="ghost" size="md">
            Home
          </NeoButton>
        </div>
      </VelvetCard>
    </main>
  );
}
