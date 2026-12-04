"use client";

import { useState } from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Bars, Xmark } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { LinkButton } from "./LinkButton";
import { ThemeToggle } from "./ThemeToggle";
import { TolaWordmark } from "./TolaMark";

const LINKS = [
  { href: "/jeweller", label: "Jeweller" },
  { href: "/jeweller/issue", label: "Issue" },
  { href: "/jeweller/returns", label: "Returns" },
  { href: "/jeweller/reconcile", label: "Reconcile" },
  { href: "/karigar", label: "Karigar" },
  { href: "/ledger", label: "Ledger" },
  { href: "/lender/passport/ps-rafiq-w42-demo0001a", label: "Lender view", match: "/lender" },
];

/** Translucent nav (DESIGN §9 layer 2): includes mobile drawer for 390x844 (DEF-03). */
export function SiteNav() {
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="material-nav sticky top-0 z-40 border-b border-[var(--hairline)]">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 sm:px-6">
        <NextLink href="/" aria-label="Tola">
          <TolaWordmark />
        </NextLink>
        <nav aria-label="Explore" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = l.match ? path.startsWith(l.match) : path === l.href;
            return (
              <NextLink
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
                  active ? "bg-[var(--bg-3)] font-medium text-[var(--ink)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {l.label}
              </NextLink>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <LinkButton href="/stage" testId="nav-play" className="hidden sm:inline-flex">
            Play the week
            <ArrowRight />
          </LinkButton>
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            className="lg:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            onPress={() => setMenuOpen((v) => !v)}
            data-testid="mobile-nav-toggle"
          >
            {menuOpen ? <Xmark /> : <Bars />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--hairline)] bg-[var(--card)] px-4 py-3 lg:hidden"
          data-testid="mobile-nav-drawer"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {LINKS.map((l) => {
              const active = l.match ? path.startsWith(l.match) : path === l.href;
              return (
                <NextLink
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-xl px-3 py-2 text-sm ${
                    active ? "bg-[var(--bg-3)] font-semibold text-[var(--ink)]" : "text-[var(--ink-2)] hover:bg-[var(--bg-2)]"
                  }`}
                >
                  {l.label}
                </NextLink>
              );
            })}
            <NextLink
              href="/stage"
              onClick={() => setMenuOpen(false)}
              className="col-span-2 mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-3 py-2 text-sm font-medium text-[var(--bg)]"
            >
              Play the week
              <ArrowRight width={14} height={14} />
            </NextLink>
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--hairline)]">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-4 py-8 text-xs text-[var(--ink-3)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Prototype &amp; 100-Pilot Build · UPI intent simulated in demo · Commercial weights require a stamped Class II balance.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <NextLink href="/privacy" className="hover:text-[var(--ink)]">
            Privacy (DPDP)
          </NextLink>
          <NextLink href="/terms" className="hover:text-[var(--ink)]">
            Terms &amp; Scope
          </NextLink>
          <span>Tech4Bharat · GAVS 2026 · PS 2.2</span>
        </div>
      </div>
    </footer>
  );
}
