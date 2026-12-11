"use client";

import React from "react";

/**
 * Apple-minimalist floating transparent RGBA studio hardware render for Section 4
 * ("99% of days run on trust"), adapting seamlessly to both Light and Dark themes.
 */
export function TolaBalanceScene({ className = "" }: { className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex flex-col items-center">
        <img
          src="/images/cred/trust-balance.png"
          alt="Minimalist brushed 24K gold and matte graphite precision jeweller balance in horizontal equilibrium"
          width={1600}
          height={1000}
          loading="lazy"
          className="block h-auto w-full max-w-[600px] object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.14)] dark:drop-shadow-[0_28px_46px_rgba(0,0,0,0.68)]"
        />
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-mono text-[12px] text-[var(--ink-3)]">
          <span className="num font-semibold text-[var(--tola-gold-ink)]">
            40.000 g gross · 36.640 g fine
          </span>
          <span>d = 1 mg · Zero floating-point error</span>
        </div>
      </div>
    </div>
  );
}
