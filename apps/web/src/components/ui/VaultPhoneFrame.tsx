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
  highlighted?: boolean;
}

/**
 * Sleek CRED-style Titanium Device Shell locked to true 390:844 smartphone proportions.
 * Uses refined 32px hardware corners (no bloated cartoon curves) and pure #000000 OLED screen.
 */
export function VaultPhoneFrame({
  time = "9:41",
  caption,
  children,
  className,
  screenClassName,
  height = "min(680px, max(520px, calc(100dvh - 220px)))",
  forceDark = false,
  highlighted = false,
}: VaultPhoneFrameProps) {
  return (
    <figure className={cn("m-0 flex flex-col items-center gap-3", className)}>
      <div className="relative flex w-fit max-w-full items-center justify-center">
        {/* Subtle physical side hardware buttons */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[88px] -left-[2.5px] h-4 w-[2.5px] rounded-l-sm bg-[#4f4f58]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[120px] -left-[2.5px] h-8 w-[2.5px] rounded-l-sm bg-[#3f3f46]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[162px] -left-[2.5px] h-8 w-[2.5px] rounded-l-sm bg-[#3f3f46]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[132px] -right-[2.5px] h-12 w-[2.5px] rounded-r-sm bg-[#3f3f46]"
        />

        {/* Titanium outer bezel */}
        <div
          className="relative mx-auto max-w-full rounded-[34px] p-[1.5px] shadow-[var(--shadow-device)]"
          style={{
            height,
            width: `min(100%, calc((${height}) * 390 / 844))`,
            aspectRatio: "390 / 844",
            background: highlighted
              ? "linear-gradient(155deg, rgba(255,255,255,0.48) 0%, #32323a 35%, rgba(255,255,255,0.22) 70%, #1a1a20 100%)"
              : "linear-gradient(155deg, #52525b 0%, #222228 32%, #3a3a42 62%, #141418 100%)",
          }}
        >
          {/* Inner matte glass bezel */}
          <div className="relative flex h-full w-full flex-col overflow-clip rounded-[32px] bg-[#050506] p-[6px]">
            <div
              className={cn(
                "relative flex h-full w-full flex-col overflow-clip rounded-[26px] border border-white/[0.06]",
                forceDark ? "bg-[#000000] text-white" : "bg-[var(--pop-black)] text-[var(--fg)]",
                screenClassName,
              )}
            >
              {/* Minimalist OLED Status Bar + Camera Pill */}
              <div
                className={cn(
                  "relative flex h-9 shrink-0 items-center justify-between px-4 pt-0.5 text-[11px] font-semibold",
                  forceDark ? "text-white" : "text-current",
                )}
              >
                <span className="num font-mono text-[11px] font-semibold tracking-tight">{time}</span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[6px] left-1/2 flex h-[17px] w-[66px] -translate-x-1/2 items-center justify-end rounded-full bg-[#000000] px-2 ring-1 ring-white/10"
                >
                  <span className="size-1.5 rounded-full bg-[#151c2c]" />
                </span>
                <span
                  className={cn(
                    "flex items-center gap-1",
                    forceDark ? "text-white/80" : "text-current opacity-75",
                  )}
                  aria-hidden="true"
                >
                  <Signal size={11} strokeWidth={1.75} />
                  <Wifi size={11} strokeWidth={1.75} />
                  <BatteryFull size={13} strokeWidth={1.75} />
                </span>
              </div>

              {/* Logical screen viewport */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>

              {/* Home indicator */}
              <div className="flex h-4 shrink-0 items-center justify-center bg-transparent">
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-[3.5px] w-[88px] rounded-full",
                    forceDark ? "bg-white/25" : "bg-current opacity-20",
                  )}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {caption ? (
        <figcaption className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.02em] text-[var(--ink-3)]">
          <span>{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}
