import React from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VaultPhoneFrameProps {
  time?: string;
  caption?: string;
  children: React.ReactNode;
  className?: string;
  screenClassName?: string;
  height?: string;
  forceDark?: boolean;
}

/**
 * Titanium Device Shell (390px logical screen, 52px outer radius, metallic titanium rim,
 * Dynamic Island pill, crisp 9:41 status bar with Lucide telemetry icons, home indicator).
 */
export function VaultPhoneFrame({
  time = "9:41",
  caption,
  children,
  className,
  screenClassName,
  height = "min(740px, max(540px, calc(100dvh - 210px)))",
  forceDark = false,
}: VaultPhoneFrameProps) {
  return (
    <figure className={cn("m-0 flex flex-col items-center gap-3", className)}>
      <div
        className="relative w-full max-w-[390px] rounded-[52px] p-[2px] shadow-[var(--shadow-device)]"
        style={{
          height,
          aspectRatio: "390 / 844",
          background:
            "linear-gradient(160deg, #5a5a5a 0%, #1a1a1a 30%, #3a3a3a 60%, #111111 100%)",
        }}
      >
        <div className="relative flex h-full w-full flex-col overflow-clip rounded-[50px] bg-[#0a0a0a] p-[8px]">
          <div
            className={cn(
              "relative flex h-full w-full flex-col overflow-clip rounded-[42px]",
              forceDark
                ? "bg-[#0d0d0f] text-white"
                : "bg-[var(--pop-black)] text-[var(--fg)]",
              screenClassName,
            )}
          >
            {/* Status bar + Dynamic Island */}
            <div
              className={cn(
                "relative flex h-12 shrink-0 items-center justify-between px-6 pt-1 text-[13px] font-bold",
                forceDark ? "text-white" : "text-current",
              )}
            >
              <span className="num font-mono text-[12px] font-semibold tracking-tight">{time}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-1/2 h-[26px] w-[112px] -translate-x-1/2 rounded-full bg-[#000000] ring-1 ring-white/10"
              />
              <span
                className={cn(
                  "flex items-center gap-1.5",
                  forceDark ? "text-white/75" : "text-current opacity-75",
                )}
                aria-hidden="true"
              >
                <Signal size={13} strokeWidth={1.75} />
                <Wifi size={13} strokeWidth={1.75} />
                <BatteryFull size={15} strokeWidth={1.75} />
              </span>
            </div>

            {/* Logical screen viewport */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

            {/* Home indicator */}
            <div className="flex h-6 shrink-0 items-center justify-center bg-transparent">
              <span
                aria-hidden="true"
                className={cn(
                  "h-[5px] w-[134px] rounded-full",
                  forceDark ? "bg-white/30" : "bg-current opacity-25",
                )}
              />
            </div>
          </div>
        </div>
      </div>
      {caption ? (
        <figcaption className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-[var(--ink-3)] uppercase">
          <span className="inline-block size-1.5 bg-[var(--tola-gold)]" aria-hidden="true" />
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
