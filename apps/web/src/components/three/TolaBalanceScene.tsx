"use client";

/**
 * Lazy-Loaded Three.js "One Tola of Light" Hero Artifact.
 * Zero WebGL cost on Operate routes; pauses automatically via IntersectionObserver when off-screen;
 * falls back to precision architectural SVG under prefers-reduced-motion or missing WebGL.
 */
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownToLine, ArrowUpFromLine, Scale } from "lucide-react";
import { NeoButton, VelvetCard } from "@/components/ui";

const LazyBalanceCanvas = dynamic(() => import("./TolaBalanceCanvas"), {
  ssr: false,
  loading: () => <StaticTolaPrismFallback />,
});

function StaticTolaPrismFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <svg
        viewBox="0 0 280 220"
        role="img"
        aria-label="1 Tola (11.664 g) precision gold balance"
        className="h-full max-h-[240px] w-auto"
      >
        <circle
          cx="140"
          cy="112"
          r="76"
          fill="none"
          stroke="var(--hairline-strong)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="140"
          y1="38"
          x2="140"
          y2="182"
          stroke="var(--tola-gold-ink)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <rect
          x="134"
          y="62"
          width="12"
          height="12"
          transform="rotate(45 140 68)"
          fill="var(--tola-gold-ink)"
        />
        <line
          x1="58"
          y1="68"
          x2="222"
          y2="68"
          stroke="var(--fg)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M58 68 L40 128 H76 Z"
          fill="none"
          stroke="var(--tola-gold-ink)"
          strokeWidth="1.8"
        />
        <rect
          x="48"
          y="112"
          width="20"
          height="15"
          fill="var(--tola-gold)"
          stroke="var(--tola-gold-border)"
          strokeWidth="1.2"
        />
        <path
          d="M222 68 L204 128 H240 Z"
          fill="none"
          stroke="var(--paccha-text)"
          strokeWidth="1.8"
        />
        <rect
          x="213"
          y="114"
          width="18"
          height="13"
          fill="var(--neo-paccha)"
          stroke="var(--paccha-border)"
          strokeWidth="1.2"
        />
        <rect x="104" y="182" width="72" height="9" fill="var(--tola-gold-ink)" />
      </svg>
    </div>
  );
}

export function TolaBalanceScene({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [inView, setInView] = useState(true);
  const [docHidden, setDocHidden] = useState(false);
  const [dropped, setDropped] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener("change", onChange);

    const onVisibility = () => setDocHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    try {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") || probe.getContext("webgl");
      setWebglSupported(Boolean(gl));
    } catch {
      setWebglSupported(false);
    }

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
      mq.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onVisibility);
      obs?.disconnect();
    };
  }, []);

  const showStatic = reducedMotion || !webglSupported;

  return (
    <div ref={hostRef} className={`min-w-0 ${className}`}>
      <VelvetCard variant="grid" padding="none" className="overflow-clip">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2 font-mono text-[var(--fg-2)]">
            <Scale className="size-3.5 text-[var(--tola-gold-ink)]" strokeWidth={1.5} aria-hidden="true" />
            <span>class II balance</span>
          </span>
          <span className="num font-mono text-[11px] text-[var(--ink-3)]">d = 1 mg</span>
        </div>

        <div className="h-[290px] w-full sm:h-[330px]">
          {showStatic ? (
            <StaticTolaPrismFallback />
          ) : (
            <LazyBalanceCanvas active={inView && !docHidden} dropped={dropped} />
          )}
        </div>

        {/* Tactile 1-Tola Zero-Pan Drop Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--card-2)]/90 px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="num font-mono text-[13px] font-semibold text-[var(--fg)]">
              {dropped ? "11.664 g" : "0.000 g"}
            </span>
            <span className="h-3 w-px bg-[var(--hairline-strong)]" aria-hidden="true" />
            <span className="text-[var(--ink-3)]">
              {dropped ? "1 tola (999 fine)" : "zplp-1 zero-pan verified"}
            </span>
          </div>

          <NeoButton
            variant="ghost"
            size="sm"
            onClick={() => setDropped((d) => !d)}
            iconLeft={
              dropped ? (
                <ArrowUpFromLine className="size-3.5" strokeWidth={1.75} />
              ) : (
                <ArrowDownToLine className="size-3.5" strokeWidth={1.75} />
              )
            }
          >
            {dropped ? "lift to 0.000 g" : "drop 1 tola"}
          </NeoButton>
        </div>
      </VelvetCard>
    </div>
  );
}
