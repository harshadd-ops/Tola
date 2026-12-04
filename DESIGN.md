# Tola Design System (`DESIGN.md`)

## Visual Direction
**Gold is light, never yellow fill.** Tola pairs two calibrated surfaces: **Counter Alabaster** (bright `400–800 Lux` showroom counters) and **Hallmark Obsidian** (`19 Lux` floor-*gaddi* workshops). Persuade surfaces (`/`, `/stage` hero) earn one lazy-loaded Three.js 1-Tola (`11.664 g`) brass balance & optical prism (`TolaBalanceScene.tsx`) plus `useGSAP` scroll choreography; Operate surfaces (`/jeweller/*`, `/karigar/*`, `/ledger`, `/transit/*`) run zero WebGL and zero scroll-jacking for `< 10 s` counter speed.

## Colors
Defined in `apps/web/src/styles/tokens.css` (OKLCH with sRGB hex anchors):
- **Counter Alabaster (`:root`):** `--bg: #fcfcfc`, `--bg-2: #f6f5f2`, `--card: #ffffff`, `--ink: #141414` (`18.4:1`), `--ink-2: #3f3e3a`, `--ink-3: #686660`, `--hairline: oklch(0.91 0.005 85)`, `--gold-ink: #7a5208` (`6.91:1`), `--indigo: #4658c8` (`6.1:1`), `--ok: #157347`, `--warn: #9a5b00`, `--danger: #b42318`.
- **Hallmark Obsidian (`.dark`):** `--bg: #0b0c0f`, `--bg-2: #101218`, `--card: #13151b`, `--ink: #f4f3ef`, `--ink-2: #c6c4bc`, `--ink-3: #94928a`, `--hairline: rgba(255, 255, 255, 0.08)`, `--gold-ink: #f5c66b`, `--indigo: #8fa2ff`, `color-scheme: dark`.
- **Signature Light Arc:** Blurred atmospheric gradient (`#f9730c -> #ffb053 -> #f2c14e -> #a5bbfc -> #f4f7ff`) reserved for Persuade headers, never flat yellow card fills.

## Typography
Self-hosted SIL OFL fonts via Fontsource (`apps/web/src/styles/fonts.ts`; Sarvam proprietary fonts forbidden):
- **Display:** `Fraunces Variable` (`-0.03em` tracking, `font-optical-sizing: auto`).
- **UI Prose & Labels:** `Figtree Variable` (`16px` floor, `45–72ch` measure, sentence case).
- **Weights, Rupees & Hashes:** `DM Mono` (`tabular-nums slashed-zero`, `en-IN` Latin digits across all locales).
- **Indic Scripts:** `Mukta` (`hi`, `mr`), `Noto Sans Bengali` (`bn`), `Noto Sans Kannada` (`kn`), `Noto Sans Tamil` (`ta`) at `0em` tracking and `>= 1.5` line-height.

## Components
Built on HeroUI v3 (`@heroui/react` compound primitives) + custom domain instruments in `apps/web/src/components/tola/`:
- **`Gram` (`Gram.tsx`):** Tabular milligram/fine-gold formatter (`40.000 g`, `916 ‰`) that never splits number from unit.
- **`PersonaAvatar`, `ScaleSourceChip` & `AssuranceBadge` (`Avatars.tsx`):** Bespoke SVG crests (`saraf`, `karigar`, `munim`, `ostagar`, `verifier`), live Web Audio RMS halo, 600ms golden Ed25519 seal bloom, and provenance chips (`USB Serial`, `BLE`, `OCR`, `Device Key`).
- **`TransitQrCard` (`TransitQrCard.tsx`):** Instant offline CGST Rule 55 Safe-Transit Pass with vector QR, live IBJA valuation, and `Sec 132(1)` stock-in-trade seizure notice.
- **`WasmTamperPlayground` (`WasmTamperPlayground.tsx`):** Live client-side `tola_ledger_wasm.wasm` SHA-256 + Ed25519 chain verifier (`0.10 ms`) with 1-mg tamper toggle.
- **Touch & Motion Contract:** `44px` counter targets, `56px`–`64px` Karigar `Haan`/`Na` & PIN targets (`--tap-karigar`), `--spring-snappy` / `--spring-default` CSS `linear()` springs (`damping: 1.0`), and 3-tier `prefers-reduced-motion` support (`a11y.css`).
