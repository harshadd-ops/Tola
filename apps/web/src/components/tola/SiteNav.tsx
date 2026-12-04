"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { NeoButton } from "@/components/ui";
import { ThemeToggle } from "./ThemeToggle";
import { TolaMark, TolaWordmark } from "./TolaMark";

const PRIMARY_LINKS = [
  { href: "/stage", label: "stage", match: "/stage" },
  { href: "/jeweller", label: "jeweller", match: "/jeweller" },
  { href: "/karigar", label: "karigar", match: "/karigar" },
  { href: "/ledger", label: "ledger", match: "/ledger" },
] as const;

const FOOTER_LINKS = [
  { href: "/stage", label: "stage" },
  { href: "/jeweller", label: "jeweller" },
  { href: "/karigar", label: "karigar" },
  { href: "/ledger", label: "ledger" },
  { href: "/privacy", label: "privacy (dpdp)" },
  { href: "/terms", label: "terms and scope" },
] as const;

/**
 * Sticky frosted dark-vault navigation bar + full-height mobile drawer.
 */
export function SiteNav() {
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <header className="material-nav safe-top sticky top-0 z-40 border-b border-[var(--hairline)] pb-2.5">
        <div className="mx-auto flex h-11 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-10">
          <NextLink
            href="/"
            aria-label="tola home"
            className="inline-flex min-h-[44px] items-center no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus)]"
          >
            <TolaWordmark compact />
          </NextLink>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {PRIMARY_LINKS.map((item) => {
              const active = path === item.href || path.startsWith(`${item.match}/`);
              return (
                <NextLink
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  data-active={active ? "true" : undefined}
                  className={`nav-link-wipe inline-flex min-h-[40px] items-center text-[13.5px] font-medium no-underline ${
                    active ? "text-[var(--fg)]" : "text-[var(--fg-2)] hover:text-[var(--fg)]"
                  }`}
                >
                  {item.label}
                </NextLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <NeoButton
              href="/stage"
              variant="gold"
              size="sm"
              data-testid="nav-play"
              className="hidden sm:inline-flex"
              iconRight={<ArrowRight className="size-3.5" strokeWidth={2} />}
            >
              open stage
            </NeoButton>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              data-testid="mobile-nav-toggle"
              className="neopop-press inline-flex size-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-none border border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] md:hidden"
            >
              {menuOpen ? (
                <X className="size-5" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu className="size-5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          data-testid="mobile-nav-drawer"
          className="safe-bottom fixed inset-x-0 top-[calc(55px+max(12px,env(safe-area-inset-top)))] bottom-0 z-50 flex flex-col justify-between overflow-y-auto overscroll-contain border-t border-[var(--hairline-strong)] bg-[var(--pop-black)] px-5 py-6 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[var(--hairline)]">
            {PRIMARY_LINKS.map((item) => {
              const active = path === item.href || path.startsWith(`${item.match}/`);
              return (
                <NextLink
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[56px] items-center justify-between text-lg font-medium no-underline transition-colors ${
                    active ? "text-[var(--tola-gold-ink)]" : "text-[var(--fg)]"
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowRight className="size-4 text-[var(--ink-3)]" strokeWidth={1.75} aria-hidden="true" />
                </NextLink>
              );
            })}
            <NextLink
              href="/transit/TP-SHETTY-ORD14-DEMO"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[56px] items-center justify-between text-base font-medium text-[var(--fg-2)] no-underline"
            >
              <span>rule 55 transit pass</span>
              <ArrowRight className="size-4 text-[var(--ink-3)]" strokeWidth={1.75} aria-hidden="true" />
            </NextLink>
          </nav>

          <div className="mt-8 flex flex-col gap-4 border-t border-[var(--hairline)] pt-6">
            <NeoButton
              href="/stage"
              variant="gold"
              size="lg"
              fullWidth
              onClick={() => setMenuOpen(false)}
              iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
            >
              open stage
            </NeoButton>
            <div className="flex items-center justify-between text-xs text-[var(--ink-3)]">
              <NextLink
                href="/privacy"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-[44px] items-center hover:text-[var(--fg)]"
              >
                privacy (dpdp)
              </NextLink>
              <NextLink
                href="/terms"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-[44px] items-center hover:text-[var(--fg)]"
              >
                terms and scope
              </NextLink>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--hairline)] bg-[var(--pop-black)]">
      <div className="mx-auto max-w-[1200px] px-5 py-14 md:px-10 md:py-16">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div className="min-w-0">
            <NextLink
              href="/"
              aria-label="tola home"
              className="inline-flex items-center gap-3 no-underline"
            >
              <TolaMark size={32} className="shrink-0" />
              <span
                className="text-[clamp(2.25rem,4vw,3.25rem)] leading-none font-bold text-[var(--fg)] lowercase"
                style={{
                  fontFamily: "var(--font-display)",
                  letterSpacing: "-0.03em",
                  fontVariationSettings: '"opsz" 144, "SOFT" 0, "WONK" 0',
                }}
              >
                tola
              </span>
            </NextLink>

            <div className="mt-5 flex flex-wrap items-center gap-y-2 font-mono text-[12px] text-[var(--ink-3)]">
              <span>ZPLP-1 integer mg</span>
              <span className="mx-3 h-3 w-px bg-[var(--hairline-strong)]" aria-hidden="true" />
              <span>Ed25519 strict</span>
              <span className="mx-3 h-3 w-px bg-[var(--hairline-strong)]" aria-hidden="true" />
              <span>Rule 55 offline QR</span>
            </div>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {FOOTER_LINKS.map((item) => (
              <NextLink
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[var(--fg-2)] no-underline transition-colors hover:text-[var(--fg)]"
              >
                {item.label}
              </NextLink>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--hairline)] pt-6 text-[12px] text-[var(--ink-3)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            Prototype and 100-pilot build. Commercial weights require a stamped Class II balance; UPI intent is simulated in demo mode.
          </p>
          <p className="font-mono shrink-0">Tech4Bharat / GAVS 2026 / PS 2.2</p>
        </div>
      </div>
    </footer>
  );
}
