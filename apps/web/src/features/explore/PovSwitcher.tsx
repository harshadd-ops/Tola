import NextLink from "next/link";

/** Jump between the three ways to present Tola, mid-demo: shop owner, karigar phone, or both side by side. */
export function PovSwitcher({ current }: { current: "shop" | "karigar" }) {
  const link =
    "inline-flex min-h-[44px] items-center border px-3 text-[12.5px] font-semibold no-underline transition-colors";
  return (
    <nav
      aria-label="Switch view"
      data-testid="pov-switcher"
      className="mb-4 flex flex-wrap items-center gap-2"
    >
      <span className="font-mono text-[10.5px] font-semibold tracking-[0.12em] text-[var(--ink-3)] uppercase">
        {current === "shop" ? "Shop owner view" : "Karigar's passbook"}
      </span>
      {current === "shop" ? (
        <NextLink href="/karigar" className={`${link} border-[var(--hairline-strong)] text-[var(--fg-2)] hover:border-[var(--pop-border)]`}>
          Preview Karigar&apos;s Phone View →
        </NextLink>
      ) : (
        <NextLink href="/jeweller" className={`${link} border-[var(--hairline-strong)] text-[var(--fg-2)] hover:border-[var(--pop-border)]`}>
          ← Shop Owner Console
        </NextLink>
      )}
      <NextLink href="/stage" className={`${link} border-[var(--tola-gold-border)] bg-[var(--gold-bg)] text-[var(--tola-gold-ink)]`}>
        Open Dual-Screen Demo (/stage)
      </NextLink>
    </nav>
  );
}
