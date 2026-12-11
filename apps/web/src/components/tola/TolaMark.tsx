export type TolaMarkTone = "brand" | "mono" | "gold";

/**
 * Tola Monolith — Palantir-grade architectural emblem crafted on a 32×32 precision grid.
 * Concentric yoke curves, 45° parallel keystone channels, and counter-poised dual-signature pans.
 */
export function TolaMark({
  size = 24,
  tone = "brand",
  className,
}: {
  size?: number;
  tone?: TolaMarkTone;
  className?: string;
}) {
  const ink =
    tone === "mono"
      ? "currentColor"
      : tone === "gold"
        ? "var(--tola-mark-gold)"
        : "var(--tola-mark-ink)";
  const gold = tone === "mono" ? "currentColor" : "var(--tola-mark-gold)";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Left & right concentric equilibrium yoke arms */}
      <path
        d="M12.1 6.5H7.5A4 4 0 0 0 3.5 10.5V13.5H6.5V10.5A1 1 0 0 1 7.5 9.5H12.1L10.6 8Z"
        fill={ink}
      />
      <path
        d="M19.9 6.5H24.5A4 4 0 0 1 28.5 10.5V13.5H25.5V10.5A1 1 0 0 0 24.5 9.5H19.9L21.4 8Z"
        fill={ink}
      />

      {/* Central fulcrum pylon & 45° chamfered plinth */}
      <path
        d="M14.5 11.9L16 13.4L17.5 11.9V24H20L21.5 25.5V27H10.5V25.5L12 24H14.5Z"
        fill={ink}
      />

      {/* 1-Tola bullion keystone diamond */}
      <path d="M16 5L19 8L16 11L13 8Z" fill={gold} />

      {/* Dual-signature counter-poised weighing pans */}
      <path d="M3.5 16.5H10.5V18L9 19.5H5L3.5 18Z" fill={gold} />
      <path d="M21.5 16.5H28.5V18L27 19.5H23L21.5 18Z" fill={gold} />
    </svg>
  );
}

export function TolaWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[var(--fg)]">
      <TolaMark size={26} className="shrink-0" />
      <span className="font-sans text-[17px] leading-none font-bold tracking-[0.14em] uppercase">
        TOLA
      </span>
      {!compact && (
        <span
          className="hidden border-l border-[var(--hairline-strong)] pl-3 text-[12px] font-medium tracking-normal text-[var(--ink-3)] sm:inline-flex sm:items-center sm:gap-2"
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
