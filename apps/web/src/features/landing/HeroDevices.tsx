"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCheck, QrCode, RotateCcw, Volume2 } from "lucide-react";
import { m } from "motion/react";
import { BullionAssayCardStack, VaultPhoneFrame } from "@/components/ui";
import { spring } from "@/lib/springs";

const WAVE_HEIGHTS = [10, 18, 14, 22, 12, 16, 10] as const;

/**
 * Interactive CRED-Minimalist Hero Showcase:
 *   - Left: 3-card tactile obsidian deck with integrated segmented selector
 *   - Right: Pure #000000 OLED 390:844 phone preview (~240 x 520 px)
 */
export function HeroDevices() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [docHidden, setDocHidden] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [playingVoice, setPlayingVoice] = useState(false);
  const [activeCard, setActiveCard] = useState(0);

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

  useEffect(() => {
    if (!playingVoice) return;
    const timer = window.setTimeout(() => setPlayingVoice(false), 3200);
    return () => window.clearTimeout(timer);
  }, [playingVoice]);

  const handleConfirmToggle = () => {
    setConfirmed((prev) => {
      const next = !prev;
      setActiveCard(next ? 1 : 0);
      return next;
    });
  };

  const handleVoiceToggle = () => {
    setPlayingVoice((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(
            "Shetty Jewellers sent 40 grams 22K gold for bangles, 2.5 percent wastage.",
          );
          utter.lang = "en-IN";
          utter.rate = 0.96;
          window.speechSynthesis.speak(utter);
        } catch {
          // Silent visual wave fallback
        }
      } else if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  };

  const wavePaused = !inView || docHidden || (!playingVoice && confirmed);

  return (
    <div
      ref={hostRef}
      className="mx-auto flex w-full max-w-[630px] flex-col items-center gap-8 md:grid md:grid-cols-[minmax(296px,318px)_auto] md:items-center md:justify-center md:gap-7 xl:justify-end"
      data-testid="hero-interactive-showcase"
    >
      {/* Left: Clickable 3-card sovereign deck */}
      <m.div
        className="flex w-full justify-center md:justify-end"
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={spring.gentle}
      >
        <BullionAssayCardStack
          weightLabel="40.000 g"
          finenessLabel="916 Hallmark"
          challanSerial="R55-0014"
          passportTotal="194.000 g"
          confirmed={confirmed}
          activeCard={activeCard}
          onSelectCard={setActiveCard}
        />
      </m.div>

      {/* Right: True 390:844 OLED smartphone preview (~249 x 540 px) */}
      <m.div
        className="flex flex-col items-center"
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={spring.gentle}
      >
        <VaultPhoneFrame
          time="9:41"
          height="540px"
          forceDark
          highlighted={confirmed}
          screenClassName="!bg-[#000000] !text-[#ffffff]"
        >
          <div className="flex h-full flex-col justify-between gap-2.5 px-3 pt-1 pb-2">
            {/* Top identity + monochrome status tag */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p lang="bn" className="truncate text-[13px] font-semibold text-white">
                  রফিক শেখ
                </p>
                <p className="font-mono text-[11px] text-[#84848e]">Ord #14 · 916</p>
              </div>
              <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.04] px-2 font-mono text-[11px] font-medium text-white">
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: confirmed ? "#d7ee5c" : "#e8c776" }}
                  aria-hidden="true"
                />
                <span>{confirmed ? "Sealed" : "1 of 2"}</span>
              </span>
            </div>

            {/* Clean OLED tabular weight block */}
            <div className="rounded-[10px] border border-white/10 bg-[#0a0a0d] px-3 py-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#b8b8c0]">
                <span>Shop scale</span>
                <span className="font-mono text-[#e8c776]">22K · 916</span>
              </div>
              <p className="num mt-1 font-mono text-[24px] leading-none font-bold tracking-tight text-white">
                40.000 <span className="text-[13px] font-semibold text-[#84848e]">g</span>
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-white/8 pt-2 font-mono text-[11px]">
                <span className="text-[#84848e]">Fine gold</span>
                <span className="text-[#e8c776]">36.640 g</span>
              </div>
            </div>

            {/* Interactive Bengali readback card */}
            <button
              type="button"
              onClick={handleVoiceToggle}
              aria-pressed={playingVoice}
              className="neopop-press w-full rounded-[10px] border border-white/10 bg-[#0d0d11] px-3 py-2.5 text-left transition-colors hover:border-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#e8c776]">
                  <Volume2 className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>{playingVoice ? "Playing receipt" : "Tap to listen"}</span>
                </span>
                <span
                  className="flex h-4 items-center gap-[2.5px] text-white/85"
                  data-paused={wavePaused ? "true" : "false"}
                  aria-hidden="true"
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
              <p lang="bn" className="mt-1.5 text-[11.5px] leading-snug text-[#e4e4e7]">
                চল্লিশ গ্রাম বাইশ ক্যারেট সোনা, ২.৫% ঘাটতি।
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#84848e]">
                “40 g 22K gold issued, 2.5% wastage.”
              </p>
            </button>

            {/* Instant Rule 55 monochrome status once confirmed */}
            {confirmed ? (
              <div className="flex items-center justify-between gap-2 rounded-[8px] border border-white/15 bg-[#111115] px-2.5 py-2 text-[11px] text-white">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <QrCode className="size-3.5 shrink-0 text-[#d7ee5c]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Rule 55 QR saved</span>
                </span>
                <span className="font-mono text-[#b8b8c0]">R55-0014</span>
              </div>
            ) : null}

            {/* Sharp 0px NeoPOP confirm button with explicit CSS variables so it stays crisp */}
            <button
              type="button"
              onClick={handleConfirmToggle}
              data-testid="hero-phone-confirm"
              style={
                confirmed
                  ? {
                      ["--neo-bg" as string]: "#141418",
                      ["--neo-fg" as string]: "#ffffff",
                      ["--neo-border" as string]: "rgba(255,255,255,0.26)",
                      ["--neo-shadow" as string]: "#3f3f46",
                    }
                  : {
                      ["--neo-bg" as string]: "#e5bc5b",
                      ["--neo-fg" as string]: "#09090b",
                      ["--neo-border" as string]: "#f3d27a",
                      ["--neo-shadow" as string]: "#6e5010",
                    }
              }
              className="neopop-btn flex min-h-[44px] w-full items-center justify-center gap-1.5 px-3 text-[12px] font-bold"
            >
              {confirmed ? (
                <>
                  <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Reset preview</span>
                </>
              ) : (
                <>
                  <CheckCheck className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  <span lang="bn">হ্যাঁ · Confirm</span>
                </>
              )}
            </button>
          </div>
        </VaultPhoneFrame>
      </m.div>
    </div>
  );
}
