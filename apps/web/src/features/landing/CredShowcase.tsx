"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import { MaskHeadline } from "@/motion/primitives";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

interface CredFeaturePlate {
  index: string;
  kicker: string;
  headline: string;
  body: string;
  href: string;
  cta: string;
  image: string;
  alt: string;
  align: "left" | "right";
}

const PLATES: readonly CredFeaturePlate[] = [
  {
    index: "01",
    kicker: "Scale lock",
    headline: "Weigh once. Zero typing.",
    body: "Place raw 22K gold on your existing shop balance. Tola locks exact integer milligrams directly from the scale and converts to 999 fine automatically.",
    href: "/stage?step=S01",
    cta: "See scale capture",
    image: "/images/cred/scale-lock.png",
    alt: "Minimalist Space-Black precision jeweller balance holding two 22K gold bangles",
    align: "right",
  },
  {
    index: "02",
    kicker: "Safe transit",
    headline: "Rule 55 slip in one tap.",
    body: "The moment both confirm, Tola issues an offline QR CGST Rule 55 transit challan with live IBJA valuation so gold moves between counter and workshop without checkpost friction.",
    href: "/transit/TP-SHETTY-ORD14-DEMO",
    cta: "Inspect Rule 55 pass",
    image: "/images/cred/rule55-pass.png",
    alt: "Minimalist anodized titanium CGST Rule 55 Safe-Transit Pass with milled gold chip and QR relief",
    align: "left",
  },
  {
    index: "03",
    kicker: "Shared voice",
    headline: "Spoken in his own tongue.",
    body: "Your karigar hears every weight and wastage rate aloud in Bengali, Hindi, or Kannada and confirms with one tap — calm, verifiable proof with zero blame.",
    href: "/stage?step=S03",
    cta: "Hear voice read-back",
    image: "/images/cred/voice-confirm.png",
    alt: "Sculpted satin-titanium and champagne-gold minimalist acoustic waveform",
    align: "right",
  },
  {
    index: "04",
    kicker: "Work passport",
    headline: "Daily hisab builds formal credit.",
    body: "Every completed order compounds into a consented, revocable Work Passport — helping artisans unlock 5% PM Vishwakarma and co-op bank credit without exposing shop secrets.",
    href: "/karigar/passport",
    cta: "Preview Work Passport",
    image: "/images/cred/work-passport.png",
    alt: "Three fanned precision-milled titanium, space-black, and champagne-gold Work Passport cards",
    align: "left",
  },
];

/**
 * Apple / CRED ultra-minimalist alternating showcase with transparent RGBA floating hardware renders.
 * Adapts seamlessly to both Alabaster Light and Obsidian Dark themes with zero box borders or glow blobs.
 */
export function CredShowcase() {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ allowMotion: "(prefers-reduced-motion: no-preference)" }, (ctx) => {
        if (!ctx.conditions?.allowMotion) return;

        gsap.to(".cred-scroll-bar", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: document.documentElement,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.2,
          },
        });

        gsap.utils.toArray<HTMLElement>(".cred-plate-media").forEach((el) => {
          gsap.fromTo(
            el,
            { y: 20, scale: 0.97 },
            {
              y: -10,
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top 90%",
                end: "bottom 25%",
                scrub: 0.5,
              },
            },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: scopeRef },
  );

  return (
    <div ref={scopeRef} className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent"
      >
        <div
          className="cred-scroll-bar h-full w-full bg-[var(--tola-gold)]"
          style={{ transform: "scaleX(0)", transformOrigin: "left center" }}
        />
      </div>

      <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] bg-[var(--bg)]">
        {PLATES.map((plate) => {
          const textFirst = plate.align === "right";
          return (
            <section
              key={plate.index}
              className="mx-auto grid max-w-[1320px] items-center gap-10 px-5 py-16 md:grid-cols-12 md:gap-10 md:px-10 md:py-24 lg:gap-14"
            >
              <div className={`min-w-0 md:col-span-5 ${textFirst ? "md:order-1" : "md:order-2"}`}>
                <p className="font-mono text-[12px] font-medium text-[var(--tola-gold-ink)]">
                  {plate.index} / {plate.kicker}
                </p>
                <MaskHeadline
                  text={plate.headline}
                  className="t-h1 mt-3.5 max-w-[14ch] text-[var(--fg)]"
                />
                <p className="mt-5 max-w-[30rem] text-[15.5px] leading-[1.68] text-[var(--fg-2)]">
                  {plate.body}
                </p>
                <Link
                  href={plate.href}
                  className="group mt-7 inline-flex min-h-[44px] items-center gap-2 border-b border-[var(--hairline-strong)] pb-1 text-[13.5px] font-semibold text-[var(--fg)] no-underline transition-colors hover:border-[var(--tola-gold-ink)] hover:text-[var(--tola-gold-ink)]"
                >
                  <span>{plate.cta}</span>
                  <ArrowRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <div className={`min-w-0 md:col-span-7 ${textFirst ? "md:order-2" : "md:order-1"}`}>
                <div
                  className={`cred-plate-media flex items-center justify-center bg-transparent ${textFirst ? "md:justify-end" : "md:justify-start"}`}
                >
                  <img
                    src={plate.image}
                    alt={plate.alt}
                    width={1600}
                    height={1000}
                    loading="lazy"
                    className="block h-auto w-full max-w-[640px] object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.14)] dark:drop-shadow-[0_28px_46px_rgba(0,0,0,0.68)]"
                  />
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
