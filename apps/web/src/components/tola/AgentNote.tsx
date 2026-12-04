import { FileText } from "lucide-react";
import { VelvetCard } from "@/components/ui";
import { SourcePill } from "./Chips";

/**
 * Agent text is always labelled as a draft and never styled like a ledger fact (DESIGN §15 #14).
 * The numbers inside it were computed by ledger-core and handed to the agent; it does no arithmetic.
 */
export function AgentNote({
  agent,
  children,
  source = "cached",
}: {
  agent: "Intake" | "Reconcile" | "Settle";
  children: React.ReactNode;
  source?: "cached" | "live" | "template";
}) {
  return (
    <VelvetCard
      variant="raised"
      padding="sm"
      role="note"
      className="agent-note overflow-clip rounded-[20px] border-l-[3px] border-l-[var(--tola-gold)]"
      data-testid={`agent-note-${agent.toLowerCase()}`}
    >
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--gold-hairline)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]"
          aria-hidden="true"
        >
          <FileText size={15} strokeWidth={1.6} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold tracking-[0.04em] text-[var(--fg)]">
                Draft by Tola&apos;s {agent} agent (Google ADK)
              </p>
              <SourcePill source={source} />
            </div>
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-3)] uppercase">
              AI draft · human confirms
            </span>
          </div>
          <div className="mt-1.5 text-sm leading-relaxed text-[var(--fg-2)]">{children}</div>
        </div>
      </div>
    </VelvetCard>
  );
}
