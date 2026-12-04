# Tola Design System (`DESIGN.md`) — GOAT v2.0 ("Gold is Light, Never Yellow Fill")

> **Visual Worlds:**
> - **Light ("Counter Alabaster"):** `#fcfcfc` warm paper canvas, `#ffffff` surface, `oklch(0.91 0.005 85)` 1px hairlines, `#141414` AAA ink (`18.4:1`), `#7a5208` gold-ink (`6.91:1`), `#4658c8` working indigo (`6.1:1`).
> - **Dark ("Hallmark Obsidian"):** `#0b0c0f` `19-Lux` workshop furnace slate, `#13151b` elevated card, `rgba(255,255,255,0.08)` top-edge light catch, `#f5c66b` 24K gold accent, `color-scheme: dark`.

## 1. Mode Separation (Persuade vs. Operate)
- **Persuade (`/` Landing & `/stage` Hero):** Lazy-loaded (`next/dynamic`, `dpr={[1, 1.75]}`, `IntersectionObserver` offscreen pause) **Three.js / React Three Fiber 1-Tola (`11.664 g`) Brass Balance & Optical Light Prism** (`TolaBalanceScene.tsx`) + **`useGSAP` (`@gsap/react`)** scroll-linked ledger pipeline choreography (`LedgerPipelineScrollSection`), with instant static SVG/CSS degradation under `prefers-reduced-motion: reduce`.
- **Operate (`/jeweller/*`, `/karigar/*`, `/passport/*`, `/ledger`):** **Zero WebGL, zero scroll-jacking.** Instant `< 10 s` counter scannability, `DM Mono` (`tabular-nums slashed-zero`) on every gram/rupee/hash figure, bespoke vector crests & live acoustic/Ed25519 halos (`Avatars.tsx`), QR Rule 55 Safe-Transit Pass cards (`TransitQrCard.tsx`), and Apple WWDC fluid springs (`damping: 1.0` default, `project(v, 0.998)` momentum handoff, `layoutId="gram-flight"`).

## 2. Typography & 6-Script Zero-Shift Harmony
- **Display:** `Fraunces Variable` (`-0.03em` tracking, `font-optical-sizing: auto`)
- **UI Body:** `Figtree Variable` (`16px` floor, `45–72ch` measure)
- **Numerals & Hashes:** `DM Mono` (`tabular-nums slashed-zero`, `en-IN` Latin digits everywhere)
- **Indic Scripts (Self-Hosted Fontsource Only):** `Mukta` (`hi`, `mr`), `Noto Sans Bengali` (`bn`), `Noto Sans Kannada` (`kn`), `Noto Sans Tamil` (`ta`) with zero tracking override (`0em`) and spacious leading. Sarvam's proprietary fonts (`Matter`, `Season Mix`) and logo are strictly forbidden.
