import { ArrowRight } from "@gravity-ui/icons";
import { PersonaAvatar, ScaleSourceChip } from "@/components/tola/Avatars";
import { LinkButton } from "@/components/tola/LinkButton";
import { TolaBalanceScene } from "@/components/three/TolaBalanceScene";
import { HeroDevices } from "@/features/landing/HeroDevices";
import { LedgerTicker } from "@/features/landing/LedgerTicker";
import { WasmTamperPlayground } from "@/features/landing/WasmTamperPlayground";
import { LedgerPipelineScrollSection } from "@/motion/gsapChoreography";
import { MaskHeadline, Reveal, RevealGroup, RevealItem } from "@/motion/primitives";

const STATS = [
  {
    figure: "₹4.68 lakh",
    label: "of 22K gold a karigar carries in one 40 g parcel at Dec 2026 IBJA bullion rates — usually against an unsigned paper parchi",
  },
  {
    figure: "1 g ≈ ₹11,697",
    label: "value of a single gram of 22K variance argued at month-end — nearly a month of an artisan's household savings",
  },
  {
    figure: "0 of 14 ERPs",
    label: "give the migrant karigar an uneditable cryptographic copy in his own language or a consented Work Passport",
  },
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="arc-light" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.08fr_1fr] lg:pt-20">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <ScaleSourceChip source="serial" zeroPanVerified />
              <span className="tabular-gram rounded-full border border-[var(--hairline-strong)] bg-[var(--card)] px-2.5 py-1 text-xs text-[var(--ink-2)]">
                तोला · তোলা · ತೊಲ
              </span>
            </div>

            <MaskHeadline
              as="h1"
              text="Two signatures on every gram."
              className="t-hero mt-6 max-w-[12ch] text-[var(--ink)]"
            />

            <Reveal delay={0.2}>
              <p className="mt-5 max-w-[36rem] text-lg leading-relaxed text-[var(--ink-2)]">
                Weighed on a stamped Class II balance. Spoken back in Bengali, Hindi, Kannada, or Tamil. Signed by both hands, shielded in transit by an instant Rule 55 QR pass.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <LinkButton href="/stage" size="lg" testId="hero-play">
                  Play the week
                  <ArrowRight />
                </LinkButton>
                <LinkButton href="/jeweller" size="lg" variant="secondary">
                  Explore as Suresh
                </LinkButton>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-5 border-t border-[var(--hairline)] pt-5">
                <PersonaAvatar
                  archetype="saraf"
                  name="Suresh Shetty"
                  nativeName="ಸುರೇಶ್ ಶೆಟ್ಟಿ"
                  keyFingerprint="8f3a..c9"
                  haloState="signed"
                  size="sm"
                  showMeta
                />
                <PersonaAvatar
                  archetype="karigar"
                  name="Rafiq Sheikh"
                  nativeName="রফিক শেখ"
                  keyFingerprint="4b19..e2"
                  haloState="signed"
                  size="sm"
                  showMeta
                />
              </div>
            </Reveal>
          </div>

          <div className="flex flex-col gap-5">
            <HeroDevices />
          </div>
        </div>
      </section>

      {/* Screen 2: Real-World Market & Field Reality + Interactive 1-Tola Balance & Prism */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <MaskHeadline
              text="A one-gram argument costs a month of artisan savings."
              className="t-section max-w-xl"
            />
            <Reveal>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-2)]">
                Across Avenue Road, Bowbazar, Zaveri Bazaar, and Coimbatore, gold moves on verbal wastage norms and month-end memory. When solder rework, stone weight, or transit checks collide, neither side holds neutral proof.
              </p>
            </Reveal>
            <RevealGroup className="mt-8 grid gap-4 sm:grid-cols-3">
              {STATS.map((s) => (
                <RevealItem
                  key={s.figure}
                  className="rounded-[var(--r-md)] border border-[var(--hairline-strong)] bg-[var(--card)] p-5"
                >
                  <p className="tabular-gram text-xl font-semibold text-[var(--ink)]">{s.figure}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ink-3)]">{s.label}</p>
                </RevealItem>
              ))}
            </RevealGroup>
          </div>

          <TolaBalanceScene />
        </div>
      </section>

      {/* Screen 3: GSAP Choreographed Four-Stage Sovereign Pipeline */}
      <section className="border-y border-[var(--hairline)] bg-[var(--bg-2)]">
        <div className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
          <MaskHeadline
            text="Four deterministic steps. Zero AI math."
            className="t-section max-w-2xl"
          />
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-2)]">
            Every milligram, fineness point, wastage allowance, and GST rupee is computed in Rust integer arithmetic; Google ADK and Sarvam handle multilingual speech and neutral variance mediation behind human confirmation.
          </p>
          <div className="mt-10">
            <LedgerPipelineScrollSection />
          </div>
        </div>
      </section>

      {/* Screen 4: Live Ledger Ticker + Client-Side Rust WASM Tamper Simulator */}
      <section className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <MaskHeadline text="Every line, signed twice, verified in your browser." className="t-section" />
          </div>
          <LinkButton href="/ledger" variant="secondary">
            Open full chain verifier
            <ArrowRight />
          </LinkButton>
        </div>

        <Reveal className="mt-8">
          <WasmTamperPlayground />
        </Reveal>

        <Reveal className="mt-6">
          <LedgerTicker />
        </Reveal>
      </section>

      {/* Screen 5: Dual Value Proposition */}
      <section className="mx-auto max-w-[1240px] px-4 pb-24 sm:px-6">
        <MaskHeadline
          text="Transit & dispute shield for the shop. Formal credit proof for the karigar."
          className="t-section max-w-3xl"
        />
        <RevealGroup className="mt-10 grid gap-5 md:grid-cols-2">
          <RevealItem className="rounded-[var(--r-lg)] border border-[var(--hairline-strong)] bg-[var(--card)] p-7">
            <PersonaAvatar archetype="saraf" name="Suresh Shetty · Shetty Jewellers" haloState="signed" showMeta />
            <h3 className="t-card mt-5">Ten seconds at the scale. Zero Saturday arguments.</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-3)]">
              Every issue prints a QR-signed CGST Rule 55 Safe-Transit Pass, checks weekly variance against signed norms (PercentOfGross, ExtraTouchPpt, SetharamInKind), and prepares CA-ready SAC 9988 / unregistered job-work vouchers.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton href="/jeweller" variant="secondary">
                Open Jeweller Console
                <ArrowRight />
              </LinkButton>
              <LinkButton href="/transit/TP-SHETTY-ORD14-DEMO" variant="ghost">
                Inspect Rule 55 Transit Pass
              </LinkButton>
            </div>
          </RevealItem>

          <RevealItem className="rounded-[var(--r-lg)] border border-[var(--hairline-strong)] bg-[var(--card)] p-7">
            <PersonaAvatar archetype="karigar" name="Rafiq Sheikh · रफ़ीक़ · রফিক" haloState="signed" showMeta />
            <h3 className="t-card mt-5">Spoken in Bengali. Accepted by co-operative banks.</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-3)]">
              Rafiq hears every gram in his own language, holds an uneditable mirror across all three shops he serves, and shares a consented, revocable Work Passport toward 5% PM Vishwakarma credit.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton href="/karigar" variant="secondary">
                Open Karigar Mirror
                <ArrowRight />
              </LinkButton>
              <LinkButton href="/karigar/passport" variant="ghost">
                Build Work Passport
              </LinkButton>
            </div>
          </RevealItem>
        </RevealGroup>
      </section>
    </>
  );
}
