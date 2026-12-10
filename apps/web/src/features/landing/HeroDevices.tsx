"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCheck, Volume2 } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { BullionAssayCardStack, VaultPhoneFrame } from "@/components/ui";
import { spring } from "@/lib/springs";

const WAVE_HEIGHTS = [10, 18, 14, 22, 12, 16, 9] as const;

/**
 * Hero visual composition: fanned bullion assay stack alongside Rafiq's dark-vault phone preview.
 * Strictly decorative (`aria-hidden="true"`, zero focusable elements inside).
 */
export function HeroDevices() {
  const reduced = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [docHidden, setDocHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setDocHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    const el = hostRef.current;
    let obs: IntersectionObserver | null = null;
    if (el && "IntersectionObserver" in window) {
      obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]) setInView(entries[0].isIntersecting);
        },
        { threshold: 0.05 },
      );
      obs.observe(el);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      obs?.disconnect();
    };
  }, []);

  const wavePaused = !inView || docHidden;

  return (
    <div
      ref={hostRef}
      className="relative mx-auto flex w-full max-w-[560px] flex-col items-center gap-6 sm:block sm:h-[480px]"
      aria-hidden="true"
    >
      {/* Back-left fanned sovereign bullion card stack */}
      <m.div
        className="w-full max-w-[320px] sm:absolute sm:bottom-4 sm:left-0 sm:z-10 sm:w-[312px] sm:max-w-none"
        initial={reduced ? false : { opacity: 0, x: -18, y: 12 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={spring.gentle}
      >
        <BullionAssayCardStack
          weightLabel="40.000 g"
          finenessLabel="916 HALLMARK"
          challanSerial="R55-0014"
          passportTotal="194.000 g VERIFIED"
          className="max-w-none"
        />
      </m.div>

      {/* Right titanium phone shell showing Rafiq's live dark-vault co-sign screen */}
      <m.div
        className="w-full max-w-[268px] sm:absolute sm:top-0 sm:right-0 sm:z-20 sm:w-[262px]"
        initial={reduced ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring.gentle, delay: 0.08 }}
      >
        <VaultPhoneFrame
          time="9:41"
          height="460px"
          forceDark
          className="w-full"
          screenClassName="!bg-[#0d0d0d] !text-[#ffffff]"
        >
          <div className="flex h-full flex-col justify-between gap-2.5 px-3.5 pt-1 pb-2.5">
            {/* Top identity + SEALED paccha pill */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p lang="bn" className="truncate text-[13px] font-semibold text-[#ffffff]">
                  রফিক শেখ
                </p>
                <p className="font-mono text-[9.5px] text-[#9e9e9e]">ORD #14 / 916 PPT</p>
              </div>
              <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full border border-[#9fb21f]/60 bg-[#e5fe40]/12 px-2 font-sans text-[9px] font-bold tracking-[0.1em] text-[#e5fe40] uppercase">
                <CheckCheck className="size-2.5" strokeWidth={2.2} />
                SEALED
              </span>
            </div>

            {/* Tabular milligram weight block */}
            <div className="rounded-[18px] border border-[#e8c05a]/30 bg-[#141414] px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <div className="flex items-center justify-between text-[10px] text-[#c7c7c7]">
                <span>from shop scale</span>
                <span className="font-mono text-[#e8c05a]">22K · 916</span>
              </div>
              <p className="num mt-1 font-mono text-[26px] leading-none font-extrabold tracking-tight text-[#ffffff]">
                40.000 <span className="text-[14px] font-semibold text-[#9e9e9e]">g</span>
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-white/8 pt-2 font-mono text-[10px]">
                <span className="text-[#9e9e9e]">fine gold</span>
                <span className="text-[#e8c05a]">36.640 g</span>
              </div>
            </div>

            {/* Bengali readback waveform card */}
            <div className="rounded-[18px] border border-white/10 bg-[#171717] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#e8c05a]">
                  <Volume2 className="size-3" strokeWidth={1.75} />
                  <span>bengali voice receipt</span>
                </span>
                <span
                  className="flex h-4 items-center gap-[2.5px] text-[#e5fe40]"
                  data-paused={wavePaused ? "true" : "false"}
                >
                  {WAVE_HEIGHTS.map((h, idx) => (
                    <span
                      key={idx}
                      className="wave-bar"
                      style={{
                        height: `${h * 0.65}px`,
                        animationDelay: `${idx * 0.11}s`,
                        animationPlayState: wavePaused ? "paused" : "running",
                      }}
                    />
                  ))}
                </span>
              </div>
              <p lang="bn" className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#c7c7c7]">
                চল্লিশ গ্রাম বাইশ ক্যারেট সোনা, দুই হাতে স্বাক্ষরিত।
              </p>
            </div>

            {/* 0px NeoPOP co-sign bar (non-interactive decorative preview) */}
            <div className="flex h-10 items-center justify-center gap-2 rounded-none border-[1.5px] border-[#9fb21f] bg-[#e5fe40] text-[12px] font-extrabold tracking-[0.02em] text-[#0d0d0d] shadow-[4px_4px_0_0_#7a8916]">
              <CheckCheck className="size-3.5" strokeWidth={2.2} />
              <span>হ্যাঁ · confirm receipt</span>
            </div>
          </div>
        </VaultPhoneFrame>
      </m.div>
    </div>
  );
}
