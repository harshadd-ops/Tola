# Video & Audio Attribution (`ATTRIBUTION.md`)

- **Mastered Championship Film:** `docs/assets/video/tola-championship-film.mp4` (`1920x1080`, `30 fps`, H.264 + AAC `48 kHz`, `120.5s`, mastered to `-14.0 LUFS` integrated / `-1.5 dBTP` via `ffmpeg loudnorm`).
- **Seamless Dual-Sign Showcase Loop:** `docs/assets/video/tola-dual-sign-loop.mp4` & `tola-dual-sign-loop.gif` (`6.0s` seamless cycle, `empty -> 40.000 g ZPLP-1 lock -> Bengali read-back -> dual Ed25519 seal -> empty`).
- **Visual Captures:** 100% real `2x` Retina captures from Tola's running Next.js 16.5 + Rust WASM + FastAPI application (`docs/assets/screenshots/`) using synthetic demo identities (`Suresh Shetty`, `Rafiq Sheikh`, `Manjunath Achar`).
- **Voiceover & Speech Clips:**
  - Bengali read-back (`S03_readback_bn.mp3`): Pre-baked Sarvam AI `Bulbul` clip from `seed/audio/`.
  - English narration: Deterministic local `48 kHz` TTS cleaned with `highpass=75` and `-16 LUFS` normalization.
- **Music Bed:** Procedural `48 kHz` D-major9 harmonic ambient pad synthesized locally in `scripts/build_championship_video.py` (100% original, royalty-free, zero third-party copyright claims).
- **Statistics Cited on Screen:** Grounded in `research/real-world-corpus/sources.jsonl` (`432` verified sources) and `docs/03-engineering/BENCHMARKS_AND_PROOF.md`.
