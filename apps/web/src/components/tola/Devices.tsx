import React from "react";
import { VaultPhoneFrame } from "@/components/ui/VaultPhoneFrame";

/**
 * Rafiq's phone on stage: true 390:844 Titanium Vault shell.
 */
export function PhoneFrame({
  time,
  children,
  caption = "Simulated phone",
  height = "min(660px, max(540px, calc(100dvh - 220px)))",
  highlighted = false,
}: {
  time: string;
  children: React.ReactNode;
  caption?: string;
  height?: string;
  highlighted?: boolean;
}) {
  return (
    <VaultPhoneFrame time={time} caption={caption} height={height} highlighted={highlighted}>
      {children}
    </VaultPhoneFrame>
  );
}

/** A clean Velvet Vault browser chrome for the lender verification preview. */
export function BrowserFrame({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <div className="overflow-clip rounded-[24px] border border-[var(--hairline-strong)] bg-[var(--card)] shadow-[inset_0_1px_0_var(--top-edge-catch)]">
      <div className="flex items-center gap-3 border-b border-[var(--hairline)] bg-[var(--card-2)] px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-full bg-[var(--pop-border)]" />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate rounded-full border border-[var(--hairline)] bg-[var(--card)] px-3 py-1 font-mono text-xs text-[var(--ink-3)]">
          {url}
        </span>
      </div>
      <div>{children}</div>
    </div>
  );
}
