import { ArrowRight, Check, Scale, ShieldCheck } from "lucide-react";
import { TolaBalanceScene } from "@/components/three/TolaBalanceScene";
import { CountUp, NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { CompetitorComparison } from "@/features/landing/CompetitorComparison";
import { CredShowcase } from "@/features/landing/CredShowcase";
import { HeroDevices } from "@/features/landing/HeroDevices";
import { LedgerTicker } from "@/features/landing/LedgerTicker";
import { WasmTamperPlayground } from "@/features/landing/WasmTamperPlayground";
import { LedgerPipelineScrollSection } from "@/motion/gsapChoreography";
import { MaskHeadline, Reveal, RevealGroup, RevealItem } from "@/motion/primitives";

const HERO_PILLARS = [
  { title: "10-sec scale entry", detail: "Auto-reads balance, zero typing" },
  { title: "Instant Rule 55 slip", detail: "Offline QR pass for gold in transit" },
  { title: "Free karigar passbook", detail: "Voice receipt and bank Work Passport" },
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
      {/* Screen 1: CRED Editorial Hero — full monumental scale with proper spacious horizontal balance */}
      <section className="relative overflow-x-clip bg-[var(--bg)]">
        <div className="relative z-10 mx-auto grid max-w-[1320px] items-center gap-12 px-5 pt-10 pb-16 md:px-10 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:gap-12 lg:pt-14 lg:pb-20">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-[var(--ink-3)]">
              Online gold khata built for the 99% normal days
            </p>

            <MaskHeadline
              as="h1"
              text="Two signatures on every gram"
              className="t-hero mt-4 max-w-[12.5ch] text-[var(--fg)]"
            />

            <Reveal delay={0.14}>
              <p className="mt-5 max-w-[34rem] text-[16px] leading-[1.6] text-[var(--fg-2)]">
                10-second weighing-scale entry, instant GST Rule 55 transit slip, and a spoken receipt in your karigar&apos;s language — effortless daily hisab, zero month-end stress.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <NeoButton
                  href="/stage"
                  variant="gold"
                  size="lg"
                  data-testid="hero-play"
                  iconRight={<ArrowRight className="size-4" strokeWidth={1.75} />}
                >
                  Watch dual-screen demo
                </NeoButton>
                <NeoButton
                  href="/jeweller"
                  variant="ghost"
                  size="lg"
                  iconRight={<ArrowRight className="size-4" strokeWidth={1.75} />}
                >
                  Open shop console
                </NeoButton>
              </div>

              <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--hairline)] pt-6 sm:grid-cols-3">
                {HERO_PILLARS.map((pillar) => (
                  <div key={pillar.title} className="min-w-0">
                    <dt className="font-mono text-[12.5px] font-semibold text-[var(--fg)]">
                      {pillar.title}
                    </dt>
                    <dd className="mt-1.5 text-[12.5px] leading-[1.5] text-[var(--ink-3)]">
                      {pillar.detail}
                    </dd>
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

      {/* Screen 2: CRED-Style Feature Studio Visual Plates (Scale Lock, Rule 55, Voice, Work Passport) */}
      <CredShowcase />

      {/* Screen 3: Real Ground Insight (99% Normal Days vs 1% Rare Exception) — Clean CRED Minimalist Layout */}
      <section className="bg-[var(--bg)]">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="min-w-0 lg:col-span-6">
              <p className="font-mono text-[12px] font-medium text-[var(--tola-gold-ink)]">
                Built around how gold shops actually work
              </p>
              <MaskHeadline
                text="99% of days run on trust. Your khata should too."
                className="t-h1 mt-3.5 max-w-[16ch] text-[var(--fg)]"
              />
              <Reveal>
                <p className="mt-5 max-w-[34rem] text-[15.5px] leading-[1.68] text-[var(--fg-2)]">
                  Real jewellers work with trusted karigars for years — disputes do not happen 99% of the time. The real daily headache is tracking 40 open orders, converting 22K to fine gold, printing GST Rule 55 transit slips, and rebuilding ITC-04 for the CA. And on the rare 1% day a gram goes off (₹13,000–₹15,000), a shared voice receipt settles it calmly in 15 seconds.
                </p>

                {/* Crisp CRED typographic metrics row — zero nested cards, zero beige pills */}
                <div className="mt-8 grid grid-cols-2 gap-6 border-y border-[var(--hairline)] py-6">
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[var(--ink-3)]">
                      Read straight from shop scale
                    </p>
                    <p className="num mt-1.5 font-mono text-[32px] leading-none font-bold tracking-[-0.02em] text-[var(--tola-gold-ink)] sm:text-[38px]">
                      40.000 g
                    </p>
                  </div>
                  <div className="min-w-0 border-l border-[var(--hairline)] pl-6">
                    <p className="text-[12px] font-medium text-[var(--ink-3)]">
                      Exact integer ledger math
                    </p>
                    <p className="num mt-1.5 font-mono text-[32px] leading-none font-bold tracking-[-0.02em] text-[var(--fg)] sm:text-[38px]">
                      <CountUp value={40000} suffix=" mg" />
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--fg)]">
                      <span className="size-1.5 rounded-full bg-[var(--paccha-text)]" aria-hidden="true" />
                      <span>99% Daily Gold Khata</span>
                    </p>
                    <p className="mt-2 text-[13.5px] leading-[1.6] text-[var(--fg-2)]">
                      10-second scale capture (with camera OCR fallback), live fine-gold balances, instant QR Rule 55 transit slips, and 1-click CA export.
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--fg)]">
                      <span className="size-1.5 rounded-full bg-[var(--tola-gold-ink)]" aria-hidden="true" />
                      <span>1% Silent Safety Net</span>
                    </p>
                    <p className="mt-2 text-[13.5px] leading-[1.6] text-[var(--fg-2)]">
                      Every entry sends a friendly voice receipt in your karigar&apos;s language — no policing, zero blame, and no month-end arguments.
                    </p>
                  </div>
                </div>
              </Reveal>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <TolaBalanceScene />
            </div>
          </div>
        </div>
      </section>

      {/* Screen 4: End-to-End Everyday Flow */}
      <section className="border-y border-[var(--hairline)] bg-[var(--card)]/60">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-24">
          <p className="text-[13px] font-medium text-[var(--ink-3)]">How both sides use Tola</p>
          <MaskHeadline
            text="From weighing scale to UPI pay and Work Passport"
            className="t-h1 mt-3 max-w-2xl text-[var(--fg)]"
          />
          <p className="mt-3 max-w-2xl text-[15.5px] leading-[1.65] text-[var(--fg-2)]">
            Shop owner uses the counter screen; karigar confirms on his own phone in Bengali, Hindi, or Kannada. Deterministic code computes every gram and rupee — AI only translates voices and explains clearly.
          </p>
          <div className="mt-10">
            <LedgerPipelineScrollSection />
          </div>
        </div>
      </section>

      {/* Screen 5: Competitive Whitespace — Paper vs ERPs vs Khatabook vs Tola */}
      <section className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-24">
        <p className="text-[13px] font-medium text-[var(--ink-3)]">How we are different</p>
        <MaskHeadline
          text="Built for gold counters. Shared with the karigar."
          className="t-h1 mt-3 max-w-2xl text-[var(--fg)]"
        />
        <p className="mt-3 max-w-2xl text-[15.5px] leading-[1.65] text-[var(--fg-2)]">
          Khatabook only tracks rupees. Jewellery ERPs like Marg and Online Munim cost ₹12k–₹75k+ and lock the karigar out. Tola sits beside Tally or Marg as a fast two-sided gold khata that works for both hands.
        </p>
        <Reveal className="mt-9">
          <CompetitorComparison />
        </Reveal>
      </section>

      {/* Screen 6: Two Roles, One Shared Khata */}
      <section className="mx-auto max-w-[1320px] px-5 pb-20 md:px-10 md:pb-24">
        <p className="text-[13px] font-medium text-[var(--ink-3)]">Two roles, one shared khata</p>
        <MaskHeadline
          text="Daily ease for the shop. A credit file for the karigar."
          className="t-h1 mt-3 max-w-3xl text-[var(--fg)]"
        />

        <RevealGroup className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
          <RevealItem className="min-w-0">
            <VelvetCard variant="default" padding="lg" className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--tola-gold-ink)]">
                    <Scale className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>For the shop owner</span>
                  </span>
                  <StatusPill tone="gold">Jeweller</StatusPill>
                </div>

                <h3 className="t-h2 mt-4 text-[var(--fg)]">
                  Ten seconds at the counter. Five minutes at month end.
                </h3>

                <ul className="mt-5 flex flex-col gap-3">
                  {JEWELLER_POINTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[14.5px] leading-[1.6] text-[var(--fg-2)]"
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

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-5">
                <NeoButton
                  href="/jeweller"
                  variant="white"
                  size="md"
                  iconRight={<ArrowRight className="size-4" strokeWidth={1.75} />}
                >
                  Open shop console
                </NeoButton>
                <NeoButton href="/transit/TP-SHETTY-ORD14-DEMO" variant="ghost" size="md">
                  Inspect Rule 55 pass
                </NeoButton>
              </div>
            </VelvetCard>
          </RevealItem>

          <RevealItem className="min-w-0">
            <VelvetCard variant="raised" padding="lg" className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--paccha-text)]">
                    <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>For the karigar (free forever)</span>
                  </span>
                  <StatusPill tone="sealed">Karigar</StatusPill>
                </div>

                <h3 className="t-h2 mt-4 text-[var(--fg)]">
                  Spoken in his language. Proof he owns forever.
                </h3>

                <ul className="mt-5 flex flex-col gap-3">
                  {KARIGAR_POINTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[14.5px] leading-[1.6] text-[var(--fg-2)]"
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

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-5">
                <NeoButton
                  href="/karigar"
                  variant="paccha"
                  size="md"
                  iconRight={<ArrowRight className="size-4" strokeWidth={1.75} />}
                >
                  Open karigar passbook
                </NeoButton>
                <NeoButton href="/karigar/passport" variant="ghost" size="md">
                  Preview Work Passport
                </NeoButton>
              </div>
            </VelvetCard>
          </RevealItem>
        </RevealGroup>
      </section>

      {/* Screen 7: Under the Hood — Browser Rust WASM Tamper Check + Live Chain */}
      <section className="border-t border-[var(--hairline)] bg-[var(--card)]/50">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--ink-3)]">
                Under the hood — tamper-evident engineering proof
              </p>
              <MaskHeadline
                text="Why both sides and banks can trust every gram"
                className="t-h1 mt-3 text-[var(--fg)]"
              />
              <p className="mt-3 max-w-2xl text-[15px] leading-[1.65] text-[var(--fg-2)]">
                Simple on the counter, cryptographic underneath: integer-milligram Rust math compiled to browser WebAssembly, dual Ed25519 signatures, and SHA-256 chaining — zero blockchain required.
              </p>
            </div>
            <NeoButton
              href="/ledger"
              variant="ghost"
              size="md"
              iconRight={<ArrowRight className="size-4" strokeWidth={1.75} />}
            >
              Open chain verifier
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
