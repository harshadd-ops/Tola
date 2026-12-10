import { ArrowRight, Check, Scale, ShieldCheck } from "lucide-react";
import { TolaBalanceScene } from "@/components/three/TolaBalanceScene";
import { CountUp, NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { CompetitorComparison } from "@/features/landing/CompetitorComparison";
import { HeroDevices } from "@/features/landing/HeroDevices";
import { LedgerTicker } from "@/features/landing/LedgerTicker";
import { WasmTamperPlayground } from "@/features/landing/WasmTamperPlayground";
import { LedgerPipelineScrollSection } from "@/motion/gsapChoreography";
import { MaskHeadline, Reveal, RevealGroup, RevealItem } from "@/motion/primitives";

const HERO_PILLARS = [
  { title: "10-sec scale entry", detail: "auto-reads balance, zero typing" },
  { title: "instant rule 55 slip", detail: "offline QR pass for gold in transit" },
  { title: "free karigar passbook", detail: "voice receipt + bank work passport" },
] as const;

const JEWELLER_POINTS = [
  "10-second scale capture replaces paper notebooks and manual 22K-to-999 math",
  "Instant offline QR GST Rule 55 transit slip protects gold on the road",
  "5-minute weekly settlement with 1-click UPI pay and CA-ready ITC-04 drafts",
] as const;

const KARIGAR_POINTS = [
  "Free forever — hears every gold entry aloud in Bengali, Hindi, or Kannada",
  "Holds his own uneditable passbook copy, even offline in basement workshops",
  "Everyday work builds a consented Work Passport for 5% PM Vishwakarma loans",
] as const;

export default function Home() {
  return (
    <>
      {/* Screen 1: Hero — Online Gold Khata positioning, fits cleanly in 1280x800 */}
      <section className="relative overflow-x-clip">
        <div className="arc-light" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-8 pb-12 md:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 lg:pt-12 lg:pb-16">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-[var(--ink-3)]">
              online gold khata · built for the 99% normal days
            </p>

            <MaskHeadline
              as="h1"
              text="two signatures on every gram."
              className="t-hero mt-4 max-w-[11ch] text-[var(--fg)]"
            />

            <Reveal delay={0.14}>
              <p className="mt-5 max-w-[34rem] text-[16px] leading-relaxed text-[var(--fg-2)]">
                10-second weighing-scale entry, instant GST Rule 55 transit slip, and a voice receipt in your karigar&apos;s language — effortless daily hisab, zero month-end stress.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <NeoButton
                  href="/stage"
                  variant="gold"
                  size="lg"
                  data-testid="hero-play"
                  iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
                >
                  watch dual-screen demo
                </NeoButton>
                <NeoButton
                  href="/jeweller"
                  variant="ghost"
                  size="lg"
                  iconRight={<ArrowRight className="size-4" strokeWidth={2} />}
                >
                  open shop console
                </NeoButton>
              </div>

              <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--hairline)] pt-5 sm:grid-cols-3">
                {HERO_PILLARS.map((pillar) => (
                  <div key={pillar.title} className="min-w-0">
                    <dt className="font-mono text-[12.5px] font-semibold text-[var(--fg)]">
                      {pillar.title}
                    </dt>
                    <dd className="mt-0.5 text-[12px] text-[var(--ink-3)]">{pillar.detail}</dd>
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

      {/* Screen 2: Real Ground Insight (99% Normal Days vs 1% Rare Exception) + 3D Balance */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-[var(--ink-3)]">
              built around how gold shops actually work
            </p>
            <MaskHeadline
              text="99% of days run on trust. your khata should too."
              className="t-h1 mt-3 max-w-xl text-[var(--fg)]"
            />
            <Reveal>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--fg-2)]">
                Real jewellers work with trusted karigars for years — disputes do not happen 99% of the time. The real daily headache is tracking 40 open orders, converting 22K to fine gold, printing GST Rule 55 transit slips, and rebuilding ITC-04 for the CA. And on the rare 1% day a gram goes off (₹13,000–₹15,000), a shared voice receipt settles it calmly in 15 seconds.
              </p>

              <VelvetCard variant="raised" padding="md" className="mt-7">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-[var(--ink-3)]">
                      read straight from your shop scale
                    </span>
                    <p className="t-num-xl mt-1 text-[var(--tola-gold-ink)]">40.000 g</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs font-medium text-[var(--ink-3)]">
                      exact integer math (zero rounding error)
                    </span>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--fg)]">
                      <CountUp value={40000} suffix=" mg" />
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 border-t border-[var(--hairline)] pt-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <StatusPill tone="sealed">99% DAILY GOLD KHATA</StatusPill>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-2)]">
                      10-second scale capture (with camera OCR fallback), live fine-gold balances, instant QR Rule 55 transit slips, and 1-click CA export.
                    </p>
                  </div>
                  <div className="min-w-0 sm:border-l sm:border-[var(--hairline)] sm:pl-4">
                    <StatusPill tone="gold">1% SILENT SAFETY NET</StatusPill>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-2)]">
                      Every entry sends a friendly voice receipt in your karigar&apos;s language — no policing, zero blame, and no month-end arguments.
                    </p>
                  </div>
                </div>
              </VelvetCard>
            </Reveal>
          </div>

          <TolaBalanceScene />
        </div>
      </section>

      {/* Screen 3: End-to-End Everyday Flow */}
      <section className="border-y border-[var(--hairline)] bg-[var(--card)]/50">
        <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
          <p className="text-[12.5px] font-medium text-[var(--ink-3)]">how both sides use tola</p>
          <MaskHeadline
            text="from weighing scale to upi pay and work passport."
            className="t-h1 mt-3 max-w-2xl text-[var(--fg)]"
          />
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--fg-2)]">
            Shop owner uses the counter screen; karigar confirms on his own phone in Bengali, Hindi, or Kannada. Deterministic code computes every gram and rupee — AI only translates voices and explains clearly.
          </p>
          <div className="mt-10">
            <LedgerPipelineScrollSection />
          </div>
        </div>
      </section>

      {/* Screen 4: Competitive Whitespace — Paper vs ERPs vs Khatabook vs Tola */}
      <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
        <p className="text-[12.5px] font-medium text-[var(--ink-3)]">how we are different</p>
        <MaskHeadline
          text="built for gold counters. shared with the karigar."
          className="t-h1 mt-3 max-w-2xl text-[var(--fg)]"
        />
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--fg-2)]">
          Khatabook only tracks rupees. Jewellery ERPs like Marg and Online Munim cost ₹12k–₹75k+ and lock the karigar out. Tola sits beside Tally or Marg as a fast two-sided gold khata that works for both hands.
        </p>
        <Reveal className="mt-9">
          <CompetitorComparison />
        </Reveal>
      </section>

      {/* Screen 5: Two Roles, One Shared Khata (Asymmetric 2-column) */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16 md:px-10 md:pb-24">
        <p className="text-[12.5px] font-medium text-[var(--ink-3)]">two roles, one shared khata</p>
        <MaskHeadline
          text="daily ease for the shop. a credit file for the karigar."
          className="t-h1 mt-3 max-w-3xl text-[var(--fg)]"
        />

        <RevealGroup className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          <RevealItem className="min-w-0">
            <VelvetCard variant="gold" padding="lg" className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--tola-gold-ink)]">
                    <Scale className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>for the shop owner</span>
                  </span>
                  <StatusPill tone="gold">JEWELLER</StatusPill>
                </div>

                <h3 className="t-h2 mt-4 text-[var(--fg)]">
                  ten seconds at the counter. five minutes at month end.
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
                  open shop console
                </NeoButton>
                <NeoButton href="/transit/TP-SHETTY-ORD14-DEMO" variant="ghost" size="md">
                  inspect rule 55 pass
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
                    <span>for the karigar · free forever</span>
                  </span>
                  <StatusPill tone="sealed">KARIGAR</StatusPill>
                </div>

                <h3 className="t-h2 mt-4 text-[var(--fg)]">
                  spoken in his language. proof he owns forever.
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
                  open karigar passbook
                </NeoButton>
                <NeoButton href="/karigar/passport" variant="ghost" size="md">
                  preview work passport
                </NeoButton>
              </div>
            </VelvetCard>
          </RevealItem>
        </RevealGroup>
      </section>

      {/* Screen 6: Under the Hood — Technical Proof (Browser Rust WASM Tamper Check + Live Chain) */}
      <section className="border-t border-[var(--hairline)] bg-[var(--card)]/40">
        <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-10 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12.5px] font-medium text-[var(--ink-3)]">
                under the hood · tamper-evident engineering proof
              </p>
              <MaskHeadline
                text="why both sides and banks can trust every gram."
                className="t-h1 mt-3 text-[var(--fg)]"
              />
              <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[var(--fg-2)]">
                Simple on the counter, cryptographic underneath: integer-milligram Rust math compiled to browser WebAssembly, dual Ed25519 signatures, and SHA-256 chaining — zero blockchain required.
              </p>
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
        </div>
      </section>
    </>
  );
}
