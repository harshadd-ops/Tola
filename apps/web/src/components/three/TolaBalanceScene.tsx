"use client";

/**
 * Lazy-Loaded Three.js "One Tola of Light" Hero Artifact (`CP-08-3`).
 *
 * Guarantees:
 *   1. Zero WebGL cost on Operate routes (`/jeweller/*`, `/karigar/*`); mounted ONLY on Persuade hero.
 *   2. Automatic `IntersectionObserver` pause (`active=false`) when scrolled off-screen (`0%` idle GPU).
 *   3. Crisp geometric SVG + CSS spectral-light fallback whenever `prefers-reduced-motion: reduce` is
 *      enabled or WebGL context creation is unavailable on low-spec hardware.
 */
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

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
        aria-label="1 Tola (11.664 g) precision gold balance and light prism"
        className="h-full max-h-[240px] w-auto"
      >
        <defs>
          <linearGradient id="tola-arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f9730c" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#f2c14e" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#a5bbfc" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        <ellipse cx="140" cy="116" rx="108" ry="74" fill="url(#tola-arc-grad)" />
        <line x1="140" y1="42" x2="140" y2="182" stroke="var(--gold-deep)" strokeWidth="3" strokeLinecap="round" />
        <line x1="62" y1="68" x2="218" y2="68" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M62 68 L44 128 H80 Z" fill="none" stroke="var(--gold-deep)" strokeWidth="2" />
        <rect x="52" y="112" width="20" height="15" rx="2" fill="var(--gold-500)" stroke="var(--gold-deep)" strokeWidth="1.2" />
        <path d="M218 68 L200 128 H236 Z" fill="none" stroke="var(--indigo-600)" strokeWidth="2" />
        <rect x="209" y="114" width="18" height="13" rx="2" fill="var(--indigo-600)" />
        <rect x="104" y="182" width="72" height="10" rx="4" fill="var(--gold-deep)" />
      </svg>
    </div>
  );
}

export function TolaBalanceScene({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [inView, setInView] = useState(true);
  const [dropped, setDropped] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener("change", onChange);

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
      obs?.disconnect();
    };
  }, []);

  const showStatic = reducedMotion || !webglSupported;

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden rounded-[var(--r-lg)] border border-[var(--hairline-strong)] bg-[var(--card)] ${className}`}
      style={{
        backgroundImage:
          "radial-gradient(85% 70% at 22% 18%, rgba(255,176,83,0.16), transparent 65%), radial-gradient(75% 65% at 82% 82%, rgba(165,187,252,0.18), transparent 65%)",
      }}
    >
      <div className="h-[300px] w-full sm:h-[340px]">
        {showStatic ? (
          <StaticTolaPrismFallback />
        ) : (
          <LazyBalanceCanvas active={inView} dropped={dropped} />
        )}
      </div>

      {/* Tactile 1-Tola Zero-Pan Drop Toggle */}
      <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--bg-base)]/85 px-4 py-2.5 text-xs backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="tabular-gram font-medium text-[var(--ink)]">
            {dropped ? "11.664 g · 1 Tola (999 Fine)" : "0.000 g · ZPLP-1 Zero-Pan Verified"}
          </span>
          <span className="hidden text-[var(--ink-3)] sm:inline">
            Class II · d = 1 mg
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDropped((d) => !d)}
          className="cursor-pointer rounded-full border border-[var(--hairline-strong)] bg-[var(--card)] px-3 py-1 font-medium text-[var(--ink)] transition-[transform,background-color] duration-150 hover:bg-[var(--bg-2)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
        >
          {dropped ? "Lift pan to 0.000 g" : "Drop 1-Tola weight"}
        </button>
      </div>
    </div>
  );
}
