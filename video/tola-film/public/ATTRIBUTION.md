# Film & Motion Asset Attribution (`ATTRIBUTION.md`)

## 1. Delivered Video Files
- **Championship Narrated Film (Mastered):** `docs/assets/video/tola-championship-film.mp4`
  - **Engine:** Remotion `4.0.524` (`video/tola-film/src/Film.tsx`)
  - **Specs:** `1920x1080`, `30 fps`, H.264 + AAC `256 kbps` (`48 kHz`), `136.6 s` (`4,094` frames)
  - **Loudness Master:** Two-pass `ffmpeg loudnorm` + `alimiter=0.84` -> **`-13.9 LUFS` integrated · `-1.5 dBFS` peak**
- **No-Music Narrated Stem:** `video/tola-film/out/film-nobgm.mp4` (`--props='{"bgm":false}'`)
- **Seamless Counter-to-Karigar Showcase Loop:** `docs/assets/video/tola-dual-sign-loop.mp4` & `tola-dual-sign-loop.gif` (`6.0 s`, `MOTION_CHECK` seam & empty-beat verified `frame[0] == frame[149]`)

## 2. Real Product Captures & Data Policy
- Captured read-only at `1920x1080` `@2x` DPR via `video/tola-film/scripts/capture.mjs` from Tola's live Next.js 16.5 + Rust WASM + Google ADK + FastAPI stack (`public/live/*.png` & `src/live-layout.json`).
- **Zero Real Personal Data:** Only synthetic demo identities (`Suresh Shetty`, `Rafiq Sheikh`, `Manjunath Achar`, `Meera Rao`) and demo GSTIN/tokens are shown on screen.

## 3. Multi-Voice Narration & Speech Clips
- **Bengali Read-Back & Dispute Voice (`rafiq_readback_bn`, `rafiq_dispute_bn`):** Pre-baked Sarvam AI `Bulbul` / synthetic Bengali clips (`seed/audio/S03_readback_bn.mp3`, `seed/audio/S06_dispute_bn.webm`), normalized to `-16 LUFS` (`48 kHz` mono WAV).
- **English Documentary Narrator & Counter Dialogue (`en-US-AndrewMultilingualNeural`, `en-IN-PrabhatNeural`):** Whisper-verified (`faster-whisper` `base.en`, `src/words.json` word timestamps + `src/voiceover.json` measured durations).

## 4. Music & Sound Effects Licenses
- **Sound Effects (`video/tola-film/public/sfx/`):** Mixkit Sound Effects Free License (https://mixkit.co/license/ — commercial & hackathon use permitted, not redistributed as a standalone SFX pack):
  - `#2705` `wind-pass-vibrate`, `#163` `swoosh-slow`, `#2608` `transition-soft`, `#2604` `air-woosh-deep`, `#2299` `bass-hit-short`, `#2579` `switch-light`, `#2585` `switch-tap`, `#3083` `sparkle-touch`.
- **Documentary Score (`video/tola-film/public/music/bed.mp3`):** Original procedural `48 kHz` `Dmaj9 / Bm11` warm ambient score synthesized locally in `video/tola-film/scripts/fetch_soundtrack.py` (100% original, zero third-party copyright claims), ducked `-10.6 dB` under narration.

## 5. On-Screen Statistics & Sources
- `4.5M+` karigars, `₹4–5 Lakh` 22K custody, `40%` Red Rouge fingerprint failure `[S142]`, `19 Lux` rooms `[S105]`, IBJA Dec 3 2026 `₹1,27,695 / 10g` `[S509]`, Legal Metrology Rules 2011 7th Sched. Para `5(3)(vi)(b)` `[S265]`, `NPCI OC-185B` `[S330]`, `PM Vishwakarma` `79%` drop-off `[S333]` — full URLs in `research/real-world-corpus/sources.jsonl` (`432` verified URLs).
- Engineering benchmarks (`51,000+` Rust `proptest`, `39.60 KB` WASM `0.10 ms`, `800 syncs/s` Go, `1.66 MB` Android R8 APK, `180/180` AI evals, `₹16.48/mo` COGS, `79.1%` SaaS gross margin) — verified in `docs/03-engineering/BENCHMARKS_AND_PROOF.md`.
