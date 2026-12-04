"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useSessionStore } from "@/stores/session";

/**
 * Tactile dark-vault theme toggle.
 * Strictly preserves `aria-label="Light theme" | "Dark theme"` for WCAG & Playwright audits.
 */
export function ThemeToggle() {
  const theme = useSessionStore((s) => s.theme);
  const toggle = useSessionStore((s) => s.toggleTheme);
  const [systemDark, setSystemDark] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const dark = theme === "dark" || (theme === "system" && systemDark);
  const label = dark ? "Light theme" : "Dark theme";

  return (
    <button
      type="button"
      onClick={() => toggle()}
      aria-label={label}
      title={`${label} (D)`}
      className="neopop-press inline-flex size-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-none border border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg)] transition-[border-color,background-color,color,scale] duration-150 hover:border-[var(--tola-gold-border)] hover:bg-[var(--card-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] sm:size-10 sm:min-h-[40px] sm:min-w-[40px]"
    >
      {dark ? (
        <Sun className="size-4 text-[var(--tola-gold-ink)]" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Moon className="size-4 text-[var(--fg)]" strokeWidth={1.5} aria-hidden="true" />
      )}
    </button>
  );
}
