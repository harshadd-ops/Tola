/** Precision geometric balance emblem: gold fulcrum, crisp beam, dual paccha seal ticks. */
export function TolaMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Fulcrum stem and base in 24K gold */}
      <path
        d="M14 3.5v4M14 11.5V23M9.5 23.5h9"
        stroke="var(--tola-gold-ink)"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="11.75"
        y="7.25"
        width="4.5"
        height="4.5"
        transform="rotate(45 14 9.5)"
        fill="var(--tola-gold-ink)"
      />

      {/* Precision balance beam */}
      <path
        d="M3.5 9.5h21"
        stroke="var(--fg)"
        strokeWidth={1.8}
        strokeLinecap="round"
      />

      {/* Pan suspension geometry */}
      <path
        d="M6.5 9.5L4.2 15.2M6.5 9.5l2.3 5.7M21.5 9.5l-2.3 5.7M21.5 9.5l2.3 5.7"
        stroke="var(--fg)"
        strokeOpacity={0.5}
        strokeWidth={1.4}
        strokeLinecap="round"
      />

      {/* Dual-seal verification ticks */}
      <path
        d="M3.6 18.4l1.9 1.9 3.6-4"
        stroke="var(--paccha-text)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.9 18.4l1.9 1.9 3.6-4"
        stroke="var(--paccha-text)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TolaWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[var(--fg)]">
      <TolaMark size={24} className="shrink-0" />
      <span
        className="text-[1.45rem] leading-none font-bold lowercase"
        style={{
          fontFamily: "var(--font-display)",
          letterSpacing: "-0.03em",
          fontVariationSettings: '"opsz" 72, "SOFT" 0, "WONK" 0',
        }}
      >
        tola
      </span>
      {!compact && (
        <span
          className="hidden border-l border-[var(--hairline-strong)] pl-2.5 text-[12px] font-medium text-[var(--ink-3)] sm:inline-flex sm:items-center sm:gap-2"
          lang="hi"
        >
          <span>तोला</span>
          <span lang="bn" className="border-l border-[var(--hairline)] pl-2">
            তোলা
          </span>
        </span>
      )}
    </span>
  );
}
