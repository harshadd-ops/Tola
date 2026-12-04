import { ArrowRight, Check, Scale, ShieldCheck } from "lucide-react";
import { TolaBalanceScene } from "@/components/three/TolaBalanceScene";
import { CountUp, NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { HeroDevices } from "@/features/landing/HeroDevices";
import { LedgerTicker } from "@/features/landing/LedgerTicker";
import { WasmTamperPlayground } from "@/features/landing/WasmTamperPlayground";
import { LedgerPipelineScrollSection } from "@/motion/gsapChoreography";
import { MaskHeadline, Reveal, RevealGroup, RevealItem } from "@/motion/primitives";

const HARDWARE_SPECS = [
  { title: "ZPLP-1 mg lock", detail: "integer milligrams" },
  { title: "Ed25519 strict", detail: "dual hardware keys" },
  { title: "Rule 55 offline QR", detail: "instant transit pass" },
] as const;

const JEWELLER_POINTS = [
  "Sub-10 second ZPLP-1 scale issue with zero typed weights",
  "Instant offline QR-signed CGST Rule 55 safe-transit pass",
  "Deterministic weekly variance checks against signed wastage norms",
] as const;

const KARIGAR_POINTS = [
  "Spoken readback in Bengali, Hindi, and Kannada before co-signing",
  "Offline IndexedDB outbox engineered for basement workshops",
  "Consented, revocable work passport with zero credit score",
] as const;

export default function Home() {
  return (
    <>
      {/* Screen 1: Hero — fits cleanly inside 1280x800 without scrolling */}
      <section className="relative overflow-x-clip">
        <div className="arc-light" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-8 pb-12 md:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 lg:pt-12 lg:pb-16">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-[var(--ink-3)]">
              stamped class II gold job-work ledger
            </p>

            <MaskHeadline
              as="h1"
              text="two signatures on every gram."
              className="t-hero mt-4 max-w-[11ch] text-[var(--fg)]"
            />

            <Reveal delay={0.14}>
              <p className="mt-5 max-w-[33rem] text-[16px] leading-relaxed text-[var(--fg-2)]">
                weighed on a stamped balance, spoken in his language, sealed by both.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <NeoButton
                  href="/stage"
                  variant="gold"
                  size="lg"
                  data-testid="hero-play"
                  iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
                >
                  run 3-min stage
                </NeoButton>
                <NeoButton
                  href="/ledger"
                  variant="ghost"
                  size="lg"
                  iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
                >
                  verify a hash chain
                </NeoButton>
              </div>

              <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--hairline)] pt-5 sm:grid-cols-3">
                {HARDWARE_SPECS.map((spec) => (
                  <div key={spec.title} className="min-w-0">
                    <dt className="font-mono text-[12.5px] font-semibold text-[var(--fg)]">
                      {spec.title}
                    </dt>
                    <dd className="mt-0.5 text-[12px] text-[var(--ink-3)]">{spec.detail}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <div className="min-w-0">
            <HeroDevices />
          </div>
        </div>
      </section>

      {/* Screen 2: The Weight Truth + 3D Balance */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-[var(--ink-3)]">the weight truth</p>
            <MaskHeadline
              text="one gram argued costs a month of artisan savings."
              className="t-h1 mt-3 max-w-xl text-[var(--fg)]"
            />
            <Reveal>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--fg-2)]">
                Across Avenue Road, Bowbazar, Zaveri Bazaar, and Coimbatore, bullion moves on unsigned paper slips and month-end memory. Tola locks every parcel directly from the balance in integer milligrams before either hand signs.
              </p>

              <VelvetCard variant="raised" padding="md" className="mt-7">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-[var(--ink-3)]">
                      hardware scale lock
                    </span>
                    <p className="t-num-xl mt-1 text-[var(--tola-gold-ink)]">40.000 g</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs font-medium text-[var(--ink-3)]">
                      stored in rust i64
                    </span>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--fg)]">
                      <CountUp value={40000} suffix=" mg" />
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 border-t border-[var(--hairline)] pt-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <StatusPill tone="sealed">SCALE LOCKED</StatusPill>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-2)]">
                      RS-232, USB-OTG, BLE, or LiteRT 7-segment display lock. Both parties verify the exact milligram digest.
                    </p>
                  </div>
                  <div className="min-w-0 sm:border-l sm:border-[var(--hairline)] sm:pl-4">
                    <StatusPill tone="danger">PAPER PARCHI</StatusPill>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-3)]">
                      Verbal wastage norms and editable shop books leave neither side with neutral proof when rework or transit checks hit.
                    </p>
                  </div>
                </div>
              </VelvetCard>
            </Reveal>
          </div>

          <TolaBalanceScene />
        </div>
      </section>

      {/* Screen 3: Pipeline Choreography */}
      <section className="border-y border-[var(--hairline)] bg-[var(--card)]/50">
        <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
          <p className="text-[12.5px] font-medium text-[var(--ink-3)]">deterministic pipeline</p>
          <MaskHeadline
            text="four sealed steps. zero ai math."
            className="t-h1 mt-3 max-w-2xl text-[var(--fg)]"
          />
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--fg-2)]">
            Every milligram, fineness point, wastage allowance, and GST rupee is computed in Rust integer arithmetic. Google ADK and Sarvam handle multilingual readback and neutral variance mediation behind human confirmation.
          </p>
          <div className="mt-10">
            <LedgerPipelineScrollSection />
          </div>
        </div>
      </section>

      {/* Screen 4: Live Browser Rust WASM Tamper Playground + Live Chain Ticker */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-[var(--ink-3)]">browser verification</p>
            <MaskHeadline
              text="every line, signed twice, verified locally."
              className="t-h1 mt-3 text-[var(--fg)]"
            />
          </div>
          <NeoButton
            href="/ledger"
            variant="ghost"
            size="md"
            iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
          >
            open chain verifier
          </NeoButton>
        </div>

        <Reveal className="mt-8">
          <WasmTamperPlayground />
        </Reveal>

        <Reveal className="mt-5">
          <LedgerTicker />
        </Reveal>
      </section>

      {/* Screen 5: Two Roles, One Ledger (Asymmetric 2-column — never 3 equal cards) */}
      <section className="mx-auto max-w-[1200px] px-5 pb-24 md:px-10">
        <p className="text-[12.5px] font-medium text-[var(--ink-3)]">two roles, one ledger</p>
        <MaskHeadline
          text="transit shield for the shop. work proof for the bench."
          className="t-h1 mt-3 max-w-3xl text-[var(--fg)]"
        />

        <RevealGroup className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          <RevealItem className="min-w-0">
            <VelvetCard variant="gold" padding="lg" className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--tola-gold-ink)]">
                    <Scale className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>for the jeweller counter</span>
                  </span>
                  <StatusPill tone="gold">MERCHANT</StatusPill>
                </div>

                <h3 className="t-h2 mt-4 text-[var(--fg)]">
                  ten seconds at the scale. zero saturday arguments.
                </h3>

                <ul className="mt-5 flex flex-col gap-3">
                  {JEWELLER_POINTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[var(--fg-2)]"
                    >
                      <Check
                        className="mt-1 size-4 shrink-0 text-[var(--tola-gold-ink)]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <NeoButton
                  href="/jeweller"
                  variant="gold"
                  size="md"
                  iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
                >
                  open merchant console
                </NeoButton>
                <NeoButton href="/transit/TP-SHETTY-ORD14-DEMO" variant="ghost" size="md">
                  inspect transit pass
                </NeoButton>
              </div>
            </VelvetCard>
          </RevealItem>

          <RevealItem className="min-w-0">
            <VelvetCard variant="raised" padding="lg" className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--paccha-text)]">
                    <ShieldCheck className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>for the karigar bench</span>
                  </span>
                  <StatusPill tone="sealed">ARTISAN</StatusPill>
                </div>

                <h3 className="t-h2 mt-4 text-[var(--fg)]">
                  spoken in his language. held in his hand.
                </h3>

                <ul className="mt-5 flex flex-col gap-3">
                  {KARIGAR_POINTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[var(--fg-2)]"
                    >
                      <Check
                        className="mt-1 size-4 shrink-0 text-[var(--paccha-text)]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <NeoButton
                  href="/karigar"
                  variant="paccha"
                  size="md"
                  iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
                >
                  open karigar app
                </NeoButton>
                <NeoButton href="/karigar/passport" variant="ghost" size="md">
                  build work passport
                </NeoButton>
              </div>
            </VelvetCard>
          </RevealItem>
        </RevealGroup>
      </section>
    </>
  );
}
