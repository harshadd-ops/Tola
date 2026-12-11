"use client";

import { useEffect, useRef } from "react";
import NextLink from "next/link";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Spinner } from "@heroui/react";
import { ArrowUpRightFromSquare, CircleInfo, Xmark } from "@gravity-ui/icons";
import { ArrowRight, Building2, Smartphone, Store } from "lucide-react";
import { PhoneFrame } from "@/components/tola/Devices";
import { ThemeToggle } from "@/components/tola/ThemeToggle";
import { TolaWordmark } from "@/components/tola/TolaMark";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { IssueScene } from "@/features/console/IssueScene";
import { GstScene, LedgerScene, LenderScene, PassportScene } from "@/features/console/ProofScenes";
import { ReturnScene } from "@/features/console/ReturnScene";
import { SettleScene } from "@/features/console/SettleScene";
import { WeekScene } from "@/features/console/WeekScene";
import { KarigarPhone } from "@/features/karigar/KarigarPhone";
import { reducedFade, spring } from "@/lib/springs";
import {
  PHONE_LANG_OPTIONS,
  getPhoneLangOption,
  useStoryStore,
} from "@/stores/story";
import { Closing } from "./Closing";
import { PhoneCaption } from "./PhoneCaption";
import { RealVsMocked } from "./RealVsMocked";
import { CHAPTERS, STORY_STEPS, getStepByIndex, type StoryStepDef } from "./steps";
import { StoryRail } from "./StoryRail";
import { useAutoAdvance, useStoryNav, useStoryState } from "./useStory";
import { useStoryKeys } from "./useStoryKeys";

function sceneFor(step: StoryStepDef) {
  switch (step.id) {
    case "S01":
    case "S02":
    case "S03":
      return { key: "issue", node: <IssueScene /> };
    case "S04":
      return { key: "return", node: <ReturnScene /> };
    case "S05":
    case "S06":
    case "S07":
      return { key: "week", node: <WeekScene /> };
    case "S08":
    case "S09":
      return { key: "settle", node: <SettleScene /> };
    case "S10":
      return { key: "passport", node: <PassportScene /> };
    case "S11":
      return { key: "lender", node: <LenderScene /> };
    case "S12":
      return { key: "gst", node: <GstScene /> };
    default:
      return { key: "ledger", node: <LedgerScene /> };
  }
}

function leftPovMeta(step: StoryStepDef) {
  if (step.id === "S11") {
    return {
      role: "CO-OP BANK VIEW",
      person: "Meera Rao · Credit Officer",
      Icon: Building2,
    };
  }
  if (step.id === "S04") {
    return {
      role: "SHOP OWNER VIEW",
      person: "Lakshmi · Shetty Jewellers Counter",
      Icon: Store,
    };
  }
  return {
    role: "SHOP OWNER VIEW",
    person: "Suresh Shetty · Online Gold Khata",
    Icon: Store,
  };
}

/**
 * /stage: Dual-POV 3-minute interactive walkthrough (DEMO_SPEC §3, §10).
 * Left: Shop Owner's Counter (or Co-op Bank verifier on S11).
 * Right: Rafiq's Karigar Phone (Free Bengali Passbook, synced live).
 * Bottom: Story Rail with presenter lines & step controls.
 */
export function Stage() {
  const stepIndex = useStoryStore((s) => s.stepIndex);
  const phoneLang = useStoryStore((s) => s.phoneLang);
  const setPhoneLang = useStoryStore((s) => s.setPhoneLang);
  const hydrate = useStoryStore((s) => s.hydrate);
  const phoneLangMeta = getPhoneLangOption(phoneLang);
  const setShowRealVsMocked = useStoryStore((s) => s.setShowRealVsMocked);
  const { data: state, isError, refetch } = useStoryState(true);
  const reduced = useReducedMotion();
  const step = getStepByIndex(stepIndex);
  const scene = sceneFor(step);
  const chapter = CHAPTERS.find((c) => c.id === step.chapter)!;
  const nav = useStoryNav();
  const synced = useRef(false);
  const ready = useStoryStore((s) => s.ready);
  const setReady = useStoryStore((s) => s.setReady);
  const consoleRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  useStoryKeys();
  useAutoAdvance(state);

  useEffect(() => hydrate(), [hydrate]);

  // A new surface starts at the top (spatial consistency: the scene slides in whole).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [scene.key, reduced]);

  // On load, line the server up with the beat on screen (?step=S05 wins, else the remembered beat).
  // Reload after a crash keeps server progress when it already matches (DEMO_SPEC §9).
  useEffect(() => {
    if (synced.current || !state) return;
    synced.current = true;
    const param = new URLSearchParams(window.location.search).get("step");
    const fromUrl = param ? STORY_STEPS.findIndex((s) => s.id === param.toUpperCase()) : -1;
    const target = fromUrl >= 0 ? fromUrl : useStoryStore.getState().stepIndex;
    const doneCount = state.done.length;
    if (fromUrl >= 0 || (doneCount !== target && doneCount !== target + 1)) {
      void nav.goTo(target).finally(() => setReady(true));
    } else {
      setReady(true);
    }
  }, [nav, state, setReady]);

  useEffect(() => () => setReady(false), [setReady]);

  const leftPov = leftPovMeta(step);
  const LeftIcon = leftPov.Icon;
  const isPhoneTurn = step.focus === "phone";

  const scrollToPov = (target: "console" | "phone") => {
    const el = target === "phone" ? phoneRef.current : consoleRef.current;
    el?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[var(--bg)] pb-56">
      <div className="arc-light arc-light--stage" aria-hidden="true" />

      <header className="material-nav safe-top sticky top-0 z-30 border-b border-[var(--hairline-strong)]">
        <div className="mx-auto flex h-14 max-w-[1520px] items-center gap-3 px-3 sm:px-5 lg:px-8">
          <NextLink href="/" aria-label="Tola" className="shrink-0">
            <TolaWordmark compact />
          </NextLink>
          <StatusPill tone="gold" className="hidden xl:inline-flex">
            DUAL-POV DEMO
          </StatusPill>
          <span className="hidden h-5 w-px shrink-0 bg-[var(--hairline-strong)] md:block" aria-hidden="true" />
          <div className="hidden min-w-0 flex-1 md:block">
            <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--ink-3)] uppercase">
              {chapter.day} · {step.timeLabel} · {chapter.label}
            </p>
            <p className="truncate text-[13px] font-medium text-[var(--fg-2)]" data-testid="stage-cue">
              {step.cue}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <NeoButton
              href="/jeweller/issue"
              size="sm"
              variant="ghost"
              data-testid="stage-unscripted-toggle"
              className="hidden min-h-[44px] px-3 text-[12px] sm:inline-flex sm:h-9 sm:min-h-[36px]"
              iconRight={<ArrowUpRightFromSquare width={13} height={13} />}
            >
              Live unscripted counter
            </NeoButton>
            <button
              type="button"
              onClick={() => setShowRealVsMocked(true)}
              data-testid="open-real-vs-mocked"
              aria-label="What is real vs simulated"
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--pop-border)] bg-[var(--card-2)] px-2.5 text-[12px] font-semibold text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] hover:text-[var(--tola-gold-ink)] sm:h-9 sm:min-h-[36px]"
            >
              <CircleInfo width={15} height={15} aria-hidden="true" />
              <span className="hidden sm:inline">Real vs simulated</span>
            </button>
            <ThemeToggle />
            <NextLink
              href="/jeweller"
              className="hidden h-9 items-center gap-1.5 border border-[var(--hairline-strong)] px-3 text-[12px] font-semibold text-[var(--fg-2)] no-underline transition-colors hover:border-[var(--pop-border)] hover:text-[var(--fg)] lg:inline-flex"
            >
              <Xmark width={14} height={14} aria-hidden="true" />
              <span>Explore</span>
            </NextLink>
          </div>
        </div>
        <nav
          aria-label="Stage mobile navigation"
          className="mx-auto flex max-w-[1520px] items-center justify-between gap-2 border-t border-[var(--hairline)] px-3 py-1.5 sm:px-5 lg:hidden"
        >
          <NextLink
            href="/jeweller/issue"
            data-testid="stage-mobile-live-counter"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--tola-gold-border)]/50 bg-[var(--gold-bg)] px-3.5 text-[12px] font-semibold text-[var(--tola-gold-ink)] no-underline transition-colors hover:border-[var(--tola-gold-border)] sm:hidden"
          >
            <span>Live Counter</span>
            <ArrowUpRightFromSquare width={12} height={12} aria-hidden="true" />
          </NextLink>
          <span className="hidden truncate font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-3)] uppercase sm:inline md:hidden">
            {chapter.day} · {step.timeLabel} · {chapter.label}
          </span>
          <NextLink
            href="/jeweller"
            data-testid="stage-mobile-explore"
            className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3.5 text-[12px] font-semibold text-[var(--fg-2)] no-underline transition-colors hover:border-[var(--pop-border)] hover:text-[var(--fg)]"
          >
            <span>Explore</span>
            <ArrowUpRightFromSquare width={12} height={12} aria-hidden="true" />
          </NextLink>
        </nav>
      </header>

      <main id="main-content" className="relative z-10 mx-auto max-w-[1520px] px-3 pt-4 sm:px-5 lg:px-8">
        {isError && (
          <VelvetCard
            variant="raised"
            padding="sm"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 border-[var(--tola-gold-border)]"
          >
            <span className="text-sm text-[var(--fg-2)]">Reconnecting to the Tola API on port 8000…</span>
            <NeoButton size="sm" variant="gold" onClick={() => void refetch()}>
              Retry
            </NeoButton>
          </VelvetCard>
        )}

        {/* Quick POV Jump Bar for narrower screens (< 1180px) where Shop & Phone stack vertically */}
        <div
          className="mb-4 grid grid-cols-2 gap-2 min-[1180px]:hidden"
          role="region"
          aria-label="Switch perspective view"
          data-testid="stage-pov-jump"
        >
          <button
            type="button"
            onClick={() => scrollToPov("console")}
            className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-left text-xs font-semibold transition-colors ${
              !isPhoneTurn
                ? "border-[var(--fg)]/35 bg-[var(--card-2)] text-[var(--fg)]"
                : "border-[var(--hairline)] bg-[var(--card)] text-[var(--fg-2)]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <LeftIcon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">{step.id === "S11" ? "Bank View" : "Shop Owner"}</span>
            </span>
            {!isPhoneTurn ? <span className="shrink-0 font-mono text-[10px] text-[var(--tola-gold-ink)] uppercase">ACTIVE</span> : null}
          </button>
          <button
            type="button"
            onClick={() => scrollToPov("phone")}
            className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-left text-xs font-semibold transition-colors ${
              isPhoneTurn
                ? "border-[var(--fg)]/35 bg-[var(--card-2)] text-[var(--fg)]"
                : "border-[var(--hairline)] bg-[var(--card)] text-[var(--fg-2)]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <Smartphone className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">Karigar Phone</span>
            </span>
            {isPhoneTurn ? <span className="shrink-0 font-mono text-[10px] text-[var(--paccha-text)] uppercase">TURN</span> : null}
          </button>
        </div>

        <div className="grid items-start gap-7 min-[1180px]:grid-cols-[minmax(0,1fr)_auto]">
          {/* LEFT SURFACE: Shop Owner Counter (or Co-op Bank Verifier on S11) */}
          <div
            ref={consoleRef}
            className="min-w-0 scroll-mt-20 transition-opacity duration-300"
            style={{ opacity: isPhoneTurn ? 0.84 : 1 }}
            data-testid="stage-console"
          >
            {/* Shop Owner Perspective Banner (Clean CRED neutral hairline, zero colored borders/fills) */}
            <div
              data-testid="stage-console-pov"
              className={`mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 transition-colors ${
                !isPhoneTurn
                  ? "border-[var(--hairline-strong)] bg-[var(--card-2)]"
                  : "border-[var(--hairline)] bg-[var(--card)]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--card)] ${
                    !isPhoneTurn ? "text-[var(--tola-gold-ink)]" : "text-[var(--ink-3)]"
                  }`}
                >
                  <LeftIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--fg)] uppercase">
                    {leftPov.role}
                  </p>
                  <p className="truncate text-xs text-[var(--fg-2)]">{leftPov.person}</p>
                </div>
              </div>
              {!isPhoneTurn ? (
                <StatusPill tone="gold">ACTIVE NOW</StatusPill>
              ) : (
                <StatusPill tone="neutral">
                  <span className="inline-flex items-center gap-1">
                    <span>LOOK AT RAFIQ&apos;S PHONE</span>
                    <ArrowRight className="size-3" strokeWidth={2} aria-hidden="true" />
                  </span>
                </StatusPill>
              )}
            </div>

            {!state || !ready ? (
              <VelvetCard variant="default" padding="lg" className="flex h-80 items-center justify-center">
                <Spinner />
              </VelvetCard>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={scene.key}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: -28 }}
                  transition={reduced ? reducedFade : spring.default}
                >
                  {scene.node}
                </m.div>
              </AnimatePresence>
            )}
          </div>

          {/* RIGHT SURFACE: Karigar's Phone (Rafiq · Free Passbook) */}
          <div
            ref={phoneRef}
            className="flex scroll-mt-20 flex-col items-center gap-3 min-[1180px]:sticky min-[1180px]:top-[72px]"
            data-testid="stage-phone"
          >
            {/* Karigar Phone Perspective Banner + Quick Phone Language Switcher */}
            <div
              data-testid="stage-phone-pov"
              className={`flex w-full max-w-[368px] flex-col gap-2.5 rounded-[12px] border px-3.5 py-2.5 transition-colors ${
                isPhoneTurn
                  ? "border-[var(--hairline-strong)] bg-[var(--card-2)]"
                  : "border-[var(--hairline)] bg-[var(--card)]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--card)] ${
                      isPhoneTurn ? "text-[var(--paccha-text)]" : "text-[var(--ink-3)]"
                    }`}
                  >
                    <Smartphone className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--fg)] uppercase">
                      KARIGAR&apos;S PHONE
                    </p>
                    <p className="truncate text-xs text-[var(--fg-2)]">
                      Rafiq · Free Passbook ({phoneLangMeta.englishName})
                    </p>
                  </div>
                </div>
                <StatusPill tone={isPhoneTurn ? "sealed" : "neutral"}>
                  {isPhoneTurn ? "RAFIQ'S TURN" : "LIVE SYNCED"}
                </StatusPill>
              </div>

              <div
                role="group"
                aria-label="Phone language selector"
                data-testid="stage-phone-lang-switcher"
                className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2"
              >
                <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[var(--ink-3)] uppercase">
                  Phone language
                </span>
                <div className="inline-flex items-center rounded-full border border-[var(--hairline-strong)] bg-[var(--pop-black)]/70 p-0.5">
                  {PHONE_LANG_OPTIONS.map((opt) => {
                    const active = phoneLang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        lang={opt.code}
                        aria-pressed={active}
                        aria-label={`Switch phone language to ${opt.englishName}`}
                        data-testid={`stage-phone-lang-${opt.code}`}
                        onClick={() => setPhoneLang(opt.code)}
                        className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] ${
                          active
                            ? "bg-[var(--tola-gold)] text-[var(--text-on-gold)]"
                            : "text-[var(--fg-2)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex w-full max-w-[368px] justify-center">
              <PhoneFrame
                time={step.timeLabel}
                highlighted={isPhoneTurn}
                caption={`Rafiq's Phone · Free ${phoneLangMeta.englishName} Gold Passbook (Simulated)`}
              >
                {state && ready ? <KarigarPhone /> : null}
              </PhoneFrame>
            </div>
            <PhoneCaption step={step} />
          </div>
        </div>
      </main>

      <StoryRail />
      <RealVsMocked />
      <Closing />
    </div>
  );
}
