"use client";

import { RotateCcw } from "lucide-react";
import { NeoButton, VelvetCard } from "@/components/ui";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-xl items-center justify-center px-5 py-12">
      <VelvetCard variant="raised" padding="lg" className="w-full">
        <p className="font-mono text-xs font-semibold text-[var(--tola-gold-ink)]">
          Unexpected error
        </p>
        <h1 className="t-h1 mt-2 text-[var(--fg)]">
          This view paused. Your ledger is intact.
        </h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--fg-2)]">
          {error.message || "A temporary rendering error interrupted this screen."}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <NeoButton
            variant="gold"
            size="md"
            onClick={reset}
            iconLeft={<RotateCcw className="size-4" strokeWidth={1.75} />}
          >
            Try again
          </NeoButton>
          <NeoButton href="/" variant="ghost" size="md">
            Back to home
          </NeoButton>
        </div>
      </VelvetCard>
    </main>
  );
}
