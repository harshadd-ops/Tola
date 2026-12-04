"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Pause, Play } from "lucide-react";
import { Gram } from "@/components/tola/Gram";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { useStoryState } from "@/features/story/useStory";

const LABEL: Record<string, string> = {
  ISSUE: "Issue",
  RETURN: "Return",
  SCRAP_RETURN: "Scrap",
  DUST_CREDIT: "Dust",
  DISPUTE_OPEN: "Dispute",
  ADJUSTMENT: "Allowance",
  DISPUTE_RESOLVE: "Resolved",
  SETTLEMENT: "Settlement",
};

/** Live hash-chained ledger ticker driven by `/v1/demo/state`, with pause control and reduced-motion wrap. */
export function LedgerTicker() {
  const { data } = useStoryState();
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [docHidden, setDocHidden] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onVisibility = () => setDocHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    const el = hostRef.current;
    let obs: IntersectionObserver | null = null;
    if (el && "IntersectionObserver" in window) {
      obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]) setInView(entries[0].isIntersecting);
        },
        { threshold: 0.05 },
      );
      obs.observe(el);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      obs?.disconnect();
    };
  }, []);

  const events = data?.events ?? [];
  if (!events.length) return null;
  const items = [...events, ...events];
  const trackPaused = userPaused || !inView || docHidden;

  return (
    <div ref={hostRef}>
      <VelvetCard variant="default" padding="sm" className="overflow-clip">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill tone={data?.chain.valid ? "sealed" : "danger"}>
              {data?.chain.valid ? "CHAIN VERIFIED" : "CHAIN BROKEN"}
            </StatusPill>
            <span className="num font-mono text-xs text-[var(--ink-3)]">
              {data?.chain.length} signed events
            </span>
          </div>

          <NeoButton
            variant="ghost"
            size="sm"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            iconLeft={
              userPaused ? (
                <Play className="size-3.5" strokeWidth={1.75} />
              ) : (
                <Pause className="size-3.5" strokeWidth={1.75} />
              )
            }
          >
            <span className="inline-grid">
              <span
                className={userPaused ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"}
                aria-hidden={!userPaused}
              >
                resume
              </span>
              <span
                className={userPaused ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"}
                aria-hidden={userPaused}
              >
                pause
              </span>
            </span>
          </NeoButton>
        </div>

        <div className="ticker" data-paused={trackPaused}>
          <ul className="ticker-track">
            {items.map((e, i) => {
              const sigCount = Number(e.jeweller_signed) + Number(e.karigar_signed);
              return (
                <li
                  key={`${e.id}-${i}`}
                  aria-hidden={i >= events.length}
                  className="flex shrink-0 items-center gap-3 rounded-full border border-[var(--hairline-strong)] bg-[var(--card-2)] py-2 pr-3.5 pl-4"
                >
                  <span className="num font-mono text-xs font-semibold text-[var(--fg)]">{e.id}</span>
                  <span className="text-xs text-[var(--ink-3)]">
                    {LABEL[e.type] ?? e.type} {e.order}
                  </span>
                  {e.weight_mg !== null && <Gram mg={e.weight_mg} size="sm" />}
                  {sigCount === 2 ? (
                    <CheckCheck
                      className="size-3.5 shrink-0 text-[var(--paccha-text)]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : sigCount === 1 ? (
                    <Check
                      className="size-3.5 shrink-0 text-[var(--tola-gold-ink)]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="num font-mono text-[11px] text-[var(--ink-3)]">
                    #{e.hash.slice(0, 6)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </VelvetCard>
    </div>
  );
}
