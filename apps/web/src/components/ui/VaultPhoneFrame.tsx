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
  width?: string;
  aspectRatio?: string;
  scrollScreen?: boolean;
  forceDark?: boolean;
  highlighted?: boolean;
}

/**
 * Sleek Titanium Device Shell with slim OLED bezel and crisp hardware lines.
 * Supports fixed-viewport app shells (`scrollScreen={false}`) so inner headers and bottom nav stay pinned.
 */
export function VaultPhoneFrame({
  time = "9:41",
  caption,
  children,
  className,
  screenClassName,
  height = "min(700px, max(560px, calc(100dvh - 200px)))",
  width,
  aspectRatio = "390 / 844",
  scrollScreen = true,
  forceDark = false,
  highlighted = false,
}: VaultPhoneFrameProps) {
  const frameStyle: React.CSSProperties = {
    height,
    width: width ?? `min(100%, calc((${height}) * 390 / 844))`,
    ...(width ? {} : { aspectRatio }),
    background: highlighted
      ? "linear-gradient(155deg, rgba(255,255,255,0.48) 0%, #32323a 35%, rgba(255,255,255,0.22) 70%, #1a1a20 100%)"
      : "linear-gradient(155deg, #52525b 0%, #222228 32%, #3a3a42 62%, #141418 100%)",
  };

  return (
    <figure className={cn("m-0 flex max-w-full flex-col items-center gap-3", className)}>
      <div className="relative flex w-fit max-w-full items-center justify-center">
        {/* Subtle physical side hardware buttons */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[94px] -left-[2.5px] h-4 w-[2.5px] rounded-l-sm bg-[#4f4f58]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[128px] -left-[2.5px] h-9 w-[2.5px] rounded-l-sm bg-[#3f3f46]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[174px] -left-[2.5px] h-9 w-[2.5px] rounded-l-sm bg-[#3f3f46]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[142px] -right-[2.5px] h-13 w-[2.5px] rounded-r-sm bg-[#3f3f46]"
        />

        {/* Titanium outer bezel */}
        <div
          className="relative mx-auto max-w-full rounded-[38px] p-[1.5px] shadow-[var(--shadow-device)]"
          style={frameStyle}
        >
          {/* Inner matte glass bezel */}
          <div className="relative flex h-full w-full flex-col overflow-clip rounded-[36px] bg-[#060608] p-[5px]">
            <div
              className={cn(
                "relative flex h-full w-full flex-col overflow-clip rounded-[31px] border border-white/[0.07]",
                forceDark ? "bg-[#000000] text-white" : "bg-[var(--pop-black)] text-[var(--fg)]",
                screenClassName,
              )}
            >
              {/* Minimalist OLED Status Bar + Slim Camera Cutout */}
              <div
                className={cn(
                  "relative flex h-8 shrink-0 items-center justify-between px-5 pt-0.5 text-[11px] font-semibold",
                  forceDark ? "text-white" : "text-current",
                )}
              >
                <span className="num font-mono text-[11px] font-semibold tracking-tight">{time}</span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[7px] left-1/2 flex h-[15px] w-[58px] -translate-x-1/2 items-center justify-end rounded-full bg-[#000000] px-1.5 ring-1 ring-white/10"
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
              <div
                className={cn(
                  "flex min-h-0 flex-1 flex-col",
                  scrollScreen ? "overflow-y-auto overscroll-contain" : "overflow-hidden",
                )}
              >
                {children}
              </div>

              {/* Home indicator */}
              <div
                className={cn(
                  "flex h-3.5 shrink-0 items-center justify-center",
                  forceDark ? "bg-transparent" : "bg-[var(--card)]/95",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-[3.5px] w-[96px] rounded-full",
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
