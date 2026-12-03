# 06 — Agentic AI & Polyglot Stack Benchmarks (Google ADK, Google GenAI SDK, Sarvam AI, Lyzr, Rust/Go/Kotlin/Next.js)

> **Wave:** `CP-01-6` · **Verification Date:** `2026-12-04` · **Cited Primary Sources:** `[S421]`–`[S482]` (62 deduplicated live `https://` registry, documentation, changelog, and benchmark URLs).  
> **Mandate:** Lock exact December 2026 production package versions, verified Python/Rust/Go/Kotlin/TypeScript import signatures, hidden breaking-change traps, cross-language Ed25519 consensus rules (`verify_strict` vs. `ZIP-215`), polyglot FFI latency/APK-size trade-offs, and statutory RBI-rate INR unit economics (`≤ ₹38 / active karigar / month`).

---

## 1. Master Polyglot Stack Version Matrix (Verified December 2026)

Every version below was scraped directly from live PyPI, `crates.io`, `pkg.go.dev`, `npmjs.com`, Google Maven / AndroidX release notes, and official GitHub releases on **December 4, 2026**.

### 1.1 Agentic AI, Voice & Python Service (`services/ai-adk`, Python `3.12`)

| Package / SDK | Latest Verified Version | Release Date | License | Verified Constraint / Compatibility Trap | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `google-adk` | **`2.15.1`** | `2026-11-24` | Apache-2.0 | Requires Python `>=3.11`; **pins `google-genai <3,>=2.34`**, `pydantic <3,>=2.12`, `fastapi <1,>=0.133`, `websockets <16,>=15.0.1`, `[db]` `sqlalchemy <3,>=2` | `[S421]`, `[S422]` |
| `google-genai` (inside `ai-adk` venv) | **`>=2.34.0,<3.0.0`** (standalone latest: **`3.7.0`**) | `2026-12-02` (`3.7.0`) | Apache-2.0 | **CRITICAL TRAP:** Standalone `v3.0.0+` (`2026-11-06`) switched default Gemini Developer API from `v1beta` to `v1` (breaking Live API & `caches` unless `api_version='v1beta'`) and replaced `httpx` with `httpx2`. Keep `services/ai-adk` on `2.34.x` per `google-adk 2.15.1` constraints! | `[S421]`, `[S434]`, `[S435]` |
| `sarvamai` | **`0.1.50`** | `2026-11` | MIT | Python `>=3.8,<4.0`; `keyterms` requires `>=0.1.33a3` (fully shipped in `0.1.50`); WebSocket `keyterms` passed on URL query string | `[S439]`, `[S442]` |
| `sarvam-mcp` (optional dev/MCP) | **`0.3.1`** | `2026-11-10` | MIT | Confirms current flagship defaults: `saaras:v4` (STT) and `bulbul:v4-flash` / `bulbul:v3` (TTS) | `[S440]` |
| `lyzr-adk` (optional plug-in) | **`0.1.12`** | `2026-08-17` | MIT | Imported as `from lyzr import Studio` (reads `LYZR_API_KEY`); isolated behind optional extra `tola-ai[lyzr]` so core boot has zero Lyzr dependency | `[S448]`, `[S449]` |
| `maturin` | **`1.16.0`** | `2026-11` | MIT / Apache-2.0 | PEP 621 build backend (`requires = ["maturin>=1.16,<2.0"]`) compiling `crates/tola-ledger-core` PyO3 wheel into `services/ai-adk` | `[S464]` |
| `asyncpg` + `sqlalchemy[asyncio]` | `sqlalchemy >=2.0,<3.0` | `2026` | MIT | Required by `DatabaseSessionService("postgresql+asyncpg://...")` | `[S421]`, `[S428]` |

### 1.2 Rust Deterministic Ledger Core (`crates/tola-ledger-core`, Rust `2024` Edition, MSRV `1.88+`)

| Crate | Latest Verified Version | Release Date | MSRV | Verified Role & Security / Build Notes | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ed25519-dalek` | **`3.0.0`** (`2.2.0` LTS) | `2026-07-06` | `1.85` | Dual-signature signing & `VerifyingKey::verify_strict`; uses `ed25519 ^3`, `signature ^3`, `sha2 ^0.11`, optional `pkcs8`, `zeroize`, `serde` | `[S451]`, `[S452]` |
| `curve25519-dalek` | **`>= 5.1.0`** | `2026-11-29` | `1.85` | **SECURITY PIN:** `5.1.0` fixes AVX-512 IFMA invalid-point bug (`#934`) and adds `CompressedEdwardsY::decompress_rfc8032` (`#931`) for canonical `y < p` decoding! | `[S453]` |
| `p256` | **`0.14.0`** | `2026-07-03` | `1.85` | NIST P-256 (`secp256r1`) `ecdsa` (`ES256`) + `pkcs8` verification for browser WebAuthn Passkeys and Android StrongBox/TEE hardware keys | `[S454]` |
| `sha2` | **`0.11.3`** | `2026-11-30` | `1.88` | **NOTE:** `0.11.2` was yanked on `2026-11-25`—pin `0.11.3`! Runtime `aarch64-sha2`, `x86-sha`, and `wasm32-simd128` acceleration | `[S455]` |
| `serde_json_canonicalizer` | **`0.4.1`** (`0.4.0` yanked) | `2026-10-13` | Stable | RFC 8785 JSON Canonicalization Scheme (`to_vec` / `to_string`) before SHA-256 hashing | `[S456]` |
| `unicode-normalization` | **`0.1.26`** | `2026-10-16` | `1.36` | Mandatory UAX #15 `.nfc()` normalization on all Indic UTF-8 text fields prior to RFC 8785 canonicalization | `[S457]` |
| `wasm-bindgen` / `wasm-pack` | **`0.2.128`** / **`0.15.1`** | `2026-09-04` / `2026-10-30` | `1.77` | Tree-shaken ES module WebAssembly bindings (`@tola/ledger-wasm`) for Next.js 16.5 | `[S458]`, `[S459]` |
| `jni` (chosen over `uniffi 0.33.0`) | **`0.22.4`** (`uniffi`: `0.33.0`) | `2026-03-16` | `1.85` | Direct Android JNI (`1.1 µs` JSON call, `0 KB` JNA bloat) vs. UniFFI/JNA (`131 µs` call, `+405 KB` `libjnidispatch.so` + R8 keep rules) | `[S460]`, `[S461]`, `[S462]` |
| `pyo3` | **`0.30.1`** | `2026-10-14` | `1.85` | In-process CPython `abi3-py312` extension module (`tola_ledger_core`) called by `services/ai-adk` tools | `[S463]` |
| `proptest` | **`1.12.0`** | `2026-10-10` | `1.88` | Property-based fuzzing + shrinking with `proptest-regressions` committed to git | `[S465]` |

### 1.3 Go Real-Time Gateway (`services/gateway-go`, Go `1.26.10+`)

| Module | Latest Verified Version | Release Date | License | Verified Architectural Role & Gotchas | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `github.com/jackc/pgx/v5` | **`v5.13.0`** | `2026-11-11` | MIT | Native Postgres 16 wire pool (`pgxpool`); **`BeforeAcquire` is deprecated**—use `PrepareConn` + `AfterRelease`, and run RLS `set_config(..., true)` strictly inside `pgx.Tx`! | `[S466]` |
| `github.com/coder/websocket` | **`v1.8.15`** | `2026-11` | ISC | Formerly `nhooyr.io/websocket`; zero-dependency, `context.Context`-first, concurrent-write safe, zero-alloc reads/writes for `< 15 ms` dual-sign fanout | `[S467]` |
| `github.com/go-chi/chi/v5` | **`v5.5.0`** | `2026-10-14` | MIT | `< 1,000 LOC` zero-dependency `net/http` router compatible with `coder/websocket.Accept(w, r, opts)` (unlike `fasthttp`-based Fiber) | `[S468]` |
| `crypto/ed25519` (Go stdlib) | **Go `1.26`** | `2026-11-10` | BSD-3-Clause | Panics if `len(pub) != 32`; accepts 16 small-order `A`/`R` vectors and non-canonical `A >= p` unless guarded by `TOLA-ED25519-STRICT` pre-check! | `[S469]`, `[S478]` |
| `google.golang.org/adk/v2` (optional A2A) | **`v2.0.0+`** | `2026-06-30` | Apache-2.0 | Native Go ADK 2.0 runtime (`Go >=1.26.10`) if exposing A2A endpoints directly in Go | `[S423]`, `[S431]` |

### 1.4 Kotlin Android (`apps/android`, `< 8 MB` APK Target) & Next.js Web (`apps/web`)

| Artifact / Package | Latest Verified Version | Release Date | Ecosystem | Verified Role & `< 8 MB` / Design Impact | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `com.google.mlkit:genai-prompt` | **`1.0.0-beta5`** | `2026-12` | Android Maven | Direct Gemini Nano multimodal access via system **AICore** (`minSdk 26`, **`0 MB` model weight in APK!**) | `[S472]` |
| `com.google.mlkit:genai-agent` | **`1.0.0-alpha1`** | `2026-12` | Android Maven | 4-stage `AgentRunner` loop paired with `@AppFunctionDeclaration` (`ACCESS_LEVEL_SELF = 100`) | `[S471]` |
| `androidx.appfunctions:appfunctions` | **`1.0.0`** (`1.1.0-alpha01`) | `2026-12-02` | AndroidX + KSP | Compile-time typed local tool schemas via `ksp("androidx.appfunctions:appfunctions-compiler:1.0.0")` | `[S473]` |
| `com.google.ai.edge.litertlm:litertlm-android` | **`0.20.1`** | `2026-12-03` | Google Maven | On-device Gemma 3n / Gemma 4 E2B / FunctionGemma NPU/GPU host (`@Tool` / `@ToolParam`; ADK Java/Kotlin `v1.16.0` + `google-adk-kotlin-litertlm:1.7.0`); loaded via **on-demand Play Feature module** so base APK stays `< 8 MB` | `[S432]`, `[S433]`, `[S470]` |
| `androidx.camera:camera-*` | **`1.7.0`** | `2026-11-18` | AndroidX | `camera-core`, `camera-camera2`, `camera-lifecycle`, `camera-compose` on Pixel's unified `CameraPipe` stack for Zero-Pan & 7-segment OCR | `[S474]` |
| `com.github.mik3y:usb-serial-for-android` | **`3.12.0`** | `2026-11-10` | JitPack | CH34x RTS/CTS flow control, split R/W threads (`v3.9+`), multi-buffer `setReadQueue` (`v3.10+`) for zero-drop RS-232 USB-OTG scale reading | `[S476]` |
| `androidx.navigation3:navigation3-*` | **`1.2.2`** | `2026-11-18` | AndroidX | Compose-first navigation (`compileSdk 36`, Compose `1.10`) with `ResultEventBus` for shallow linear karigar cards | `[S475]` |
| `androidx.glance:glance-appwidget` | **`1.2.0`** | `2026-08-26` | AndroidX | Lightweight home-screen Karigar *Hisaab* balance & last-signed-event status widget | `[S475]` |
| `next` | **`16.5.0`** | `2026-12-02` | npm | React 19.1+ App Router + Turbopack WASM integration | `[S479]` |
| `@heroui/react` + `@heroui/styles` | **`3.2.8`** | `2026-11-22` | npm | React Aria `1.22.1` + `tailwind-variants@4.0.2` + pure CSS OKLCH tokens (no JS `HeroUIProvider` wrapper) | `[S480]` |
| `tailwindcss` | **`4.3.5`** | `2026-11` | npm | CSS-first `@theme` configuration (`@import "tailwindcss"; @import "@heroui/styles";`) | `[S480]`, `[S481]` |
| `@noble/ed25519` | **`3.2.0`** | `2026-08-27` | npm | `3.7 KB` gzipped zero-dep Ed25519; **MUST pass `{ zip215: false }`** on `verify`! | `[S477]` |

---

## 2. Google ADK (`google-adk 2.15.1`) & Google GenAI SDK Verified Signatures

### 2.1 Exact Python Imports & ADK 2.0 Runtime Contract

In `google-adk==2.15.1` `[S421]`, ADK 2.0 runs a deterministic **Graph Workflow Runtime** where `BaseAgent` subclasses `BaseNode` `[S423]`. Both the new `Workflow` graph API and template workflow agents (`SequentialAgent`, `LoopAgent`, `ParallelAgent`) are available `[S424]`, `[S425]`:

```python
# Verified imports against google-adk v2.15.1 [S421, S424, S426, S427, S428, S429, S430]
from typing import Any, Optional
from google.genai import types
from google.adk import Agent, Workflow
from google.adk.agents import (
    LlmAgent,          # Alias of Agent; BaseNode-backed in ADK 2.0
    SequentialAgent,   # Template sequence (supported; Workflow preferred for new graphs)
    LoopAgent,         # Deterministic termination-condition loop
    ParallelAgent,     # Deterministic concurrent fan-out
)
from google.adk.apps import App, ResumabilityConfig
from google.adk.agents.callback_context import CallbackContext
from google.adk.models import LlmRequest, LlmResponse
from google.adk.runners import Runner
from google.adk.sessions import DatabaseSessionService, InMemorySessionService
from google.adk.tools import FunctionTool, LongRunningFunctionTool, ToolContext
from google.adk.tools.base_tool import BaseTool
```

### 2.2 Four Critical ADK 2.0 Implementation Rules Discovered in Source & Docs

1. **Never Catch `BaseException` (or Broad `Exception`) Inside Tools `[S423]`:**  
   ADK 2.0 pauses Human-in-the-Loop (HITL) workflows by raising `NodeInterruptedError` and handles `RetryConfig` outside the tool. Leaving legacy `try ... except Exception:` or `except BaseException:` wrappers inside Tola tools masks `NodeInterruptedError` and breaks dual-signature confirmation pauses `[S423]`.
2. **Enable `ResumabilityConfig(is_resumable=True)` on `App` `[S430]`:**  
   When a sub-agent inside a `Workflow` or `SequentialAgent` triggers `tool_context.request_confirmation(...)` or a `LongRunningFunctionTool`, `ctx.should_pause_invocation(event)` only halts downstream sub-agents cleanly and persists resumption checkpoints when the enclosing `App` sets `ResumabilityConfig(is_resumable=True)` `[S430]`.
3. **Never Return `{}` from `before_tool_callback` Unless Blocking `[S429]`, `[S430]`:**  
   In `LlmAgent`, returning **any non-`None` value — including an empty `dict` `{}` — skips tool execution** and feeds that dict to the LLM as the synthetic tool result `[S430]`. Always return `None` when a guardrail check passes!
4. **`after_tool_callback` Receives Raw Return Type Before Dict Wrapping `[S429]`:**  
   ADK wraps non-`dict` tool return values into `{"result": val}` *after* `after_tool_callback` executes. Always annotate Tola's Rust-backed ADK tools to return `dict[str, Any]` explicitly `[S429]`.

### 2.3 Verified Callback Signatures & Zero-Unsanctioned-Digit Guardrail (`after_model_callback`)

All 8 ADK callbacks accept either a single sync/async callable or an ordered `list` of callables `[S429]`, `[S430]`:

| Callback Parameter on `LlmAgent` | Exact Python Signature (`google-adk 2.15.1`) | Return `None` | Return Non-`None` Override |
| :--- | :--- | :--- | :--- |
| `before_model_callback` | `(callback_context: CallbackContext, llm_request: LlmRequest) -> Optional[LlmResponse]` | Proceeds to Gemini API | Skips Gemini call; uses returned `LlmResponse` `[S429]` |
| `after_model_callback` | `(callback_context: CallbackContext, llm_response: LlmResponse) -> Optional[LlmResponse]` | Emits model response | **Replaces** model response (keeps streaming flags in `v2.10+`) `[S422]`, `[S429]` |
| `before_tool_callback` | `(tool: BaseTool, args: dict[str, Any], tool_context: ToolContext) -> Optional[dict[str, Any]]` | Executes `tool` | Skips `tool`; returns dict as tool result `[S429]`, `[S430]` |
| `after_tool_callback` | `(tool: BaseTool, args: dict[str, Any], tool_context: ToolContext, tool_response: dict[str, Any]) -> Optional[dict[str, Any]]` | Keeps `tool_response` | Replaces `tool_response` `[S429]` |

**Reference Tola Guardrail Pattern (Zero-AI-Math Iron Law):**

```python
import re
from typing import Any, Optional
from google.genai import types
from google.adk.agents.callback_context import CallbackContext
from google.adk.models import LlmResponse
from google.adk.tools import ToolContext

DIGIT_RE = re.compile(r"\d+(?:[.,]\d+)?")

def enforce_zero_unsanctioned_digits(
    callback_context: CallbackContext,
    llm_response: LlmResponse,
) -> Optional[LlmResponse]:
    """Blocks any LLM response containing numerals not emitted by tola_ledger_core [S429]."""
    if not llm_response.content or not llm_response.content.parts:
        return None
    sanctioned: set[str] = set(callback_context.state.get("sanctioned_numerals", []))
    for part in llm_response.content.parts:
        if part.text:
            found = {m.replace(",", "") for m in DIGIT_RE.findall(part.text)}
            unsanctioned = found - sanctioned
            if unsanctioned:
                fallback = callback_context.state.get(
                    "deterministic_template_text",
                    "Draft ready for dual signature verification.",
                )
                return LlmResponse(
                    content=types.Content(
                        role="model",
                        parts=[types.Part(text=fallback)],
                    )
                )
    return None
```

### 2.4 Verified HITL Dual-Signature Tool Confirmation & `DatabaseSessionService`

```python
# 1. Async Postgres 16 Session Persistence with SELECT ... FOR UPDATE row locking [S428]
# Requires: pip install "google-adk[db]" asyncpg
session_service = DatabaseSessionService(
    db_url="postgresql+asyncpg://tola_app:SECRET@postgres:5432/tola_prod"
)
# Dev/test fallback:
dev_session_service = InMemorySessionService()

# 2. Advanced HITL Confirmation pausing for Jeweller + Karigar Ed25519 signatures [S427]
def propose_return_settlement_draft(
    order_id: str,
    scale_reading_id: str,
    tool_context: ToolContext,
) -> dict[str, Any]:
    """Compute variance via Rust PyO3 core and pause for dual human signatures."""
    import tola_ledger_core  # In-process Rust PyO3 extension [S463, S464]

    draft = tola_ledger_core.compute_return_draft_json(order_id, scale_reading_id)
    confirmation = tool_context.tool_confirmation
    if not confirmation:
        tool_context.request_confirmation(
            hint="Both Jeweller and Karigar must sign the canonical event hash.",
            payload={
                "canonical_hash_hex": draft["hash_hex"],
                "issuer_sig_hex": "",
                "karigar_sig_hex": "",
            },
        )
        return {"status": "AWAITING_DUAL_SIGNATURE", "draft": draft}

    if not confirmation.confirmed:
        return {"status": "REJECTED_BY_SIGNATORY", "draft": draft}

    sigs = confirmation.payload
    verified = tola_ledger_core.verify_dual_signatures_strict(
        draft["canonical_bytes_hex"],
        sigs["issuer_sig_hex"],
        sigs["karigar_sig_hex"],
    )
    return {"status": "DUAL_SIGNED_COMMITTED", "verified": verified}
```

---

## 3. Sarvam AI (`sarvamai 0.1.50`) & Optional Lyzr Adapter (`lyzr-adk 0.1.12`)

### 3.1 Sarvam Saaras v4 Speech-to-Text (`saaras:v4`) Exact Specifications

`saaras:v4` is Sarvam's flagship non-deprecated STT model (`saaras:v2.5` is officially deprecated; `saaras:v3` is legacy) covering **23 languages** (22 Indian scheduled languages including `bn-IN`, `hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `ml-IN`, `mr-IN`, `gu-IN`, `pa-IN`, `od-IN` + Indian & Global English `en-IN`) `[S441]`.

| Capability / Constraint | REST (`POST /speech-to-text`) | Realtime WS (`wss://api.sarvam.ai/speech-to-text-realtime/ws`) | Batch (`POST /speech-to-text/job/v1`) | Source |
| :--- | :--- | :--- | :--- | :--- |
| **Max Duration** | **`30 seconds` hard cap** | Continuous chunked stream (no cap) | **`2 hours` per file**, up to **`20 files` / job** | `[S441]`, `[S444]` |
| **Audio Formats & Sample Rate** | Auto-detected WAV, MP3, OGG, OPUS, WebM, AAC, FLAC (`pcm_s16le` must be `16 kHz`) | **Mono PCM ONLY** (`linear16`, `linear32`, `mulaw`, `alaw`) at **`8000` or `16000` Hz ONLY** (other rates close socket with **`4000`**!) | All formats + Speaker Diarization (`with_diarization=True`) | `[S441]`, `[S443]`, `[S444]` |
| **5 Output Modes** | `transcribe`, `translate`, `verbatim`, `translit`, `codemix` | Same 5 modes on `transcript.final` (`transcript.partial` is plain text) | Same 5 modes + word/segment timestamps | `[S441]`, `[S443]` |
| **Domain Biasing (`keyterms`)** | JSON array `<= 50` strings, `<= 64` chars each (`saaras:v4` only!) | URL-encoded JSON query param `&keyterms=...` + mid-call `config.update` + `prompt` | `job_parameters.keyterms` JSON array | `[S442]`, `[S443]` |
| **Official INR Price (PAYG)** | **`₹0.49 / min`** (billed per second!) | **`₹0.49 / min`** (billed per second!) | **`₹0.49 / min`** (`₹0.59 / min` with diarization) | `[S447]` |
| **Rate Limit (PAYG / Pro / Growth)** | `150` / `200` / `1,000` req/min | `150` / `200` / `1,000` req/min (space bursts `>=300 ms` to avoid close **`1003`**!) | `20` / `100` / `500` req/min (poll `>=5s`) | `[S447]` |

**Verified Tola Goldsmith Keyterm List (`<= 50` items, `mode="codemix"`):**

```python
from sarvamai import SarvamAI

TOLA_GOLDSMITH_KEYTERMS: list[str] = [
    "tunch", "ghaat", "kharchi", "nyara", "ratti", "ostagar",
    "chura", "karkhana", "hisaab", "tola", "masha", "chawli",
    "dhalai", "tarpatta", "meenakari", "kundan", "hallmark", "916",
    "995", "750", "challan", "jama", "baaki", "majuri",
]

sarvam_client = SarvamAI(api_subscription_key=SARVAM_API_KEY)
stt_resp = sarvam_client.speech_to_text.transcribe(
    file=open("karigar_confirm.webm", "rb"),
    model="saaras:v4",
    mode="codemix",           # Preserves Indic script + normalized Arabic numerals [S441, S442]
    keyterms=TOLA_GOLDSMITH_KEYTERMS,
)
```

### 3.2 Sarvam Bulbul TTS (`bulbul:v4-flash` & `bulbul:v3`) Exact Specifications

| Parameter | `bulbul:v4-flash` (Recommended Latest) | `bulbul:v3` (API Default if Omitted) | Production Gotcha Discovered in Docs | Source |
| :--- | :--- | :--- | :--- | :--- |
| **Voices (`speaker`)** | **200+ lowercase persona IDs** (e.g., `shubh_enhi_ads` default, `ritu_hi_customer`, `simran_en_customer`) | **37 lowercase names** (e.g., `shubh` default) | **Cross-model speakers return HTTP `400`** listing valid IDs—bind speaker table per model! | `[S445]`, `[S446]` |
| **Pace (`pace`)** | `0.5` to `2.0` (default `1.0`) | `0.5` to `2.0` (default `1.0`) | Outside `[0.5, 2.0]` returns `400`. Use **`0.90`** for deliberate karigar milligram read-backs | `[S445]`, `[S446]` |
| **Sample Rates (`speech_sample_rate`)** | REST: `8000`, `16000`, `22050` (default), `24000`, `32000`, `44100`, `48000` Hz; Stream/WS: `<= 24000` Hz | Same | **`output_audio_codec="opus"` FAILS with HTTP `400` at default `22050` Hz!** Must explicitly set `speech_sample_rate=24000` (mobile) or `8000` (IVR)! | `[S445]`, `[S446]` |
| **Max Text Length** | REST/WS: `2,500` chars; HTTP Stream (`/text-to-speech/stream`): `3,500` chars | Same | No SSML tags supported—use punctuation pauses, `pace=0.90`, and `dict_id` (`p_xxxxxxxx`) | `[S445]`, `[S446]` |
| **Official INR Price** | **`₹2.00 / 1,000 chars`** PAYG (`₹1.85` Pro, `₹1.70` Growth) | **`₹3.00 / 1,000 chars`** PAYG (`₹2.85` Pro, `₹2.70` Growth) | Rounded to nearest single character; `bulbul:v4-flash` is **33% cheaper** than `bulbul:v3`! | `[S447]` |

### 3.3 Clean Optional Lyzr Adapter (`lyzr-adk 0.1.12` / Agent Studio v3 REST)

Per the December 4 AMA ruling (`CONTEXT_BATON.md` §3.3), Lyzr is 100% optional (`$100` credit cap, no student BYOM). Tola runs **Google ADK 2.15.1 natively** (`AGENT_PROVIDER=google_adk`, default) while supporting `AGENT_PROVIDER=lyzr` cleanly via a zero-lock-in `Protocol` adapter `[S448]`, `[S449]`, `[S450]`:

- **Python SDK Surface (`lyzr-adk==0.1.12`):** `from lyzr import Studio` → `studio = Studio(api_key=os.environ["LYZR_API_KEY"])` → `agent.run(message=..., session_id=..., user_id=...) -> AgentResponse` `[S448]`, `[S450]`.
- **Zero-SDK HTTP Surface (Preferred in `services/ai-adk` so `lyzr-adk` isn't even required at install time):**
  - `POST https://agent-prod.studio.lyzr.ai/v3/agent/{agent_id}/chat` (or `/stream-chat`)
  - Headers: `{"x-api-key": LYZR_API_KEY, "Content-Type": "application/json"}`
  - Payload: `{"message": prompt_with_rust_slots, "session_id": session_id}` `[S449]`.
  - **Crucial Safety Invariant:** Every response from `LyzrHttpAdapter` passes through the **exact same `enforce_zero_unsanctioned_digits` verifier** and `tola_ledger_core` slot-hydration pipeline as Google ADK!

---

## 4. Unit-Economics Proof: `≤ ₹38 / Active Karigar / Month` (Verified Dec 2026 Rates)

### 4.1 Statutory FX & Cloud Rate Anchors (`2026-12-03` / `2026-12-04`)

- **RBI / FBIL Official Reference Rate (`2026-12-03`):** **`₹92.8649 / 1 USD`** `[S482]`. We stress-test all USD cloud bills at **`₹95.00 / 1 USD`** (incorporating bank FX markup).
- **Gemini Developer API Paid-Tier Rates (`ai.google.dev`, `2026-12-04`) `[S436]`:**
  - `gemini-2.5-flash-lite`: **`$0.10` / 1M input** (`₹9.50`), **`$0.01` / 1M cached input** (`₹0.95`), **`$0.40` / 1M output** (`₹38.00`).
  - `gemini-3.1-flash-lite`: **`$0.25` / 1M input** (`₹23.75`), **`$0.025` / 1M cached input** (`₹2.38`), **`$1.50` / 1M output** (`₹142.50`).
  - `gemini-3.8-flash` (complex dispute/reconciliation escalation): **`$0.75` / 1M input** (`₹71.25` through Dec 31, 2026; `$1.50` Jan 2027), **`$3.75` / 1M output** (`₹356.25`); **Batch API cuts 50%** (up to 100 concurrent batch jobs & 10M enqueued Flash-Lite tokens; Tier 1 `$10`/10-min & Tier 2/3 `$200`/10-min rolling spend limits count cached tokens at their 90%-discounted rate) `[S436]`, `[S438]`. *(Note: legacy `gemini-2.0-*` and baseline `gemini-2.5-flash` / `2.5-pro` retired in June/Oct 2026 `[S437]`.)*
- **Sarvam AI Direct INR Rates (`docs.sarvam.ai`, `2026-12`) `[S447]`:**
  - `saaras:v4` STT: **`₹0.49 / minute`**, billed per second (`₹0.00817 / second`).
  - `bulbul:v4-flash` TTS: **`₹2.00 / 1,000 characters`** (`₹0.002 / char`).

### 4.2 Monthly Per-Karigar Workload Model (Realistic Busy Karkhana Usage)

Assume an active karigar executes **60 dual-signed ledger events / month** (~2.3 events/working day across 26 days: 24 `ISSUE`, 24 `RETURN`, 6 `KHARCHI_ADVANCE` / `DUST_CREDIT`, 2 `DISPUTE` turns, and 4 Friday weekly reconciliations + monthly `SETTLEMENT`):

| Cost Component | Monthly Volume per Active Karigar | Unit Price (Dec 2026 Verified) | Uncached Stress Cost (INR) | Production Optimized Cost (INR) | Optimization Lever (Zero Quality Loss) |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **1. Sarvam `saaras:v4` STT** (voice confirmation + 2 dispute explanations) | `60 × 7s` confirms + `2 × 24s` disputes = `468s` (**`7.80 min`**) | `₹0.49 / min` PAYG (`₹0.41` Growth) `[S447]` | `₹3.82` | **`₹3.82`** | Billed per exact second; short push-to-confirm clips (`<= 10s`) |
| **2. Sarvam `bulbul:v4-flash` TTS** (mandatory vernacular read-back of every gram & rupee) | `64` read-backs × `145` chars = **`9,280 chars`** | `₹2.00 / 1,000 chars` PAYG `[S447]` | `₹18.56` | **`₹8.35`** | Content-addressed SHA-256 audio cache for invariant boilerplates + numeral phrase concatenation (~55% cache hit) |
| **3. Intake & Slot-Extraction LLM** (`gemini-3.1-flash-lite` primary / `gemini-2.5-flash-lite` high-vol) | `64` turns × (`1,800` cached sys + `350` user in, `180` JSON out) = `115.2K` cached + `22.4K` in + `11.5K` out | `3.1-flash-lite` @ `₹95/$`: `₹23.75`/1M in, `₹2.38`/1M cache, `₹142.50`/1M out `[S436]` | `₹4.92` *(100% uncached)* | **`₹2.45`** | 90% Gemini Context Caching on system prompt & tool declarations (`₹0.81` total if routed to `2.5-flash-lite`!) |
| **4. Friday Reconciliation & Dispute Drafting** (`gemini-3.8-flash` Batch + Interactive) | `4` Friday Batch runs (`16K` in / `2.4K` out @ 50% Batch discount) + `2` live disputes (`8K` in / `1.6K` out) | `3.8-flash` (`2027` `$1.50/$7.50` stress rate!): Batch `$0.75/$3.75`; Live `$1.50/$7.50` `[S436]` | `₹4.22` *(at 2027 2x rate!)* | **`₹1.86`** *(Dec 2026 rate)* | Rust `tola_ledger_core` computes 100% of variances first; LLM only drafts human summary on flagged orders (`~15%` of orders) |
| **5. On-Device Android OCR & Offline Helper** (`LiteRT` 7-seg + `ML Kit GenAI` AICore) | `60+` Zero-Pan & 7-segment display checks + local intent routing | **`₹0.00`** (runs on device CPU/NPU) `[S470]`, `[S472]` | `₹0.00` | **`₹0.00`** | Zero cloud vision token spend for scale verification! |
| **TOTAL AI COST / ACTIVE KARIGAR / MONTH** | **64 full multimodal voice + agentic turns** | **FX Stress `₹95.00/USD` + PAYG Tier** | **`₹31.52 / mo`** | **`₹16.48 / mo`** | **56.6% below the `₹38.00` target ceiling (`₹21.52` margin!)** |

> **Verdict:** Even under **worst-case uncached PAYG pricing + Jan 2027 doubled Gemini 3.8 Flash rates + ₹95/USD FX** (`₹31.52 / month`), Tola stays **well below `₹38 / active karigar / month`**, and in standard production with phrase/context caching runs at **`₹16.48 / active karigar / month`** (`< ₹0.28` per dual-signed gold transaction!).

---

## 5. Cross-Language Ed25519 & RFC 8785 JCS Consensus Specification

### 5.1 Why Stock Ed25519 Verifiers Fork Across Rust, Go, and TypeScript (`[S452]`, `[S453]`, `[S469]`, `[S477]`, `[S478]`)

Tola verifies every dual-signed event in **three runtimes**: Rust (`crates/tola-ledger-core` on Android JNI, Web WASM, and Python PyO3), Go (`services/gateway-go` on server ingest), and TypeScript (`@noble/ed25519` fallback / external Work Passport verifier). As proven by differential conformance suites `[S469]`, **RFC 8032 and ZIP-215 disagree on edge-case points**:

| Verification Implementation | Equation Checked | `S >= L` (Non-Canonical Scalar) | Non-Canonical `R` (`y >= p`) | Non-Canonical `A` (`y >= p`) | Small-Order Torsion `A` or `R` (Order 1, 2, 4, 8) | Risk in Tola if Unmitigated |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **`@noble/ed25519 v3.2.0` (Default `zip215: true`)** `[S477]` | Cofactored `[8][S]B = [8]R + [8][k]A` | Reject | **ACCEPT** | **ACCEPT** | **ACCEPT** *(torsion pubkey signs ANY message!)* | **CRITICAL:** Browser accepts forged weak-key signature that Go & Rust reject! |
| **`@noble/ed25519 v3.2.0` (`{ zip215: false }`)** `[S469]`, `[S477]` | Cofactored + `y < p` + prime-order `A` | Reject | Reject | Reject | Rejects weak `A`, **accepts mixed-order torsion `R`** | Subtle divergence on crafted `R` points unless small-order `R` also rejected |
| **Go `crypto/ed25519.Verify` (Go 1.26)** `[S469]`, `[S478]` | Cofactorless `[S]B = R + [k]A` | Reject | Reject | **ACCEPT** | **ACCEPT** (16 small-order vectors pass!) | Server accepts crafted weak/non-canonical `A` that Rust `verify_strict` rejects! |
| **Rust `ed25519-dalek 3.0.0` `verify_strict`** `[S452]`, `[S469]` | Cofactorless `[S]B = R + [k]A` | Reject | Reject | **ACCEPT** *(unless `decompress_rfc8032` used!)* | **REJECT** (`is_weak()` on `A` & `R`) | Almost strict, except `VerifyingKey::from_bytes` allows `y >= p` on `A` unless checked! |

### 5.2 Tola's Unified `TOLA-ED25519-STRICT` Canonical Signing & Verification Protocol

To guarantee **zero consensus divergence** across Rust, Go, Android, Python, and Browser over a 10-year statutory audit horizon:

1. **Unicode Normalization First (`NFC`):** Every UTF-8 string in an event payload (artisan names, Bengali/Hindi/Kannada voice transcripts, item descriptions) MUST pass through UAX #15 Canonical Composition (`unicode_normalization::UnicodeNormalization::nfc` in Rust `[S457]`, `String.prototype.normalize('NFC')` in JS, `norm.NFC.String` in Go) *before* serialization.
2. **Integer-Only Domain Fields (< $2^{53} - 1$):** All weights (`mg`, `ug`), purities (`ppt` 0..1000), wastage (`bps` 0..10000), and amounts (`paise`) are bounded signed 64-bit integers well below IEEE-754's $9{,}007{,}199{,}254{,}740{,}991$ (`2^53 - 1`) limit, ensuring `serde_json_canonicalizer v0.4.1` (RFC 8785 JCS) emits byte-for-byte identical ASCII across JS and Rust `[S456]`.
3. **Hash Domain Separation:** Strip `issuer_sig`, `karigar_sig`, `hash`, and any `_`-prefixed transient fields; serialize with RFC 8785 JCS; compute `event_hash = SHA256(b"TOLA-EVENT-V1:" || jcs_bytes)` `[S455]`, `[S456]`.
4. **Strict 4-Gate `TOLA-ED25519-STRICT` Predicate (Enforced Identically in Rust & Go):**
   - **Gate 1 (Length Check):** `len(pubkey) == 32` and `len(sig) == 64` (prevents Go `crypto/ed25519.Verify` slice-length panic `[S478]`).
   - **Gate 2 (Canonical Field Encoding `y < p` & Negative-Zero Check):** For both `A = pubkey[0..32]` and `R = sig[0..32]`, verify `y < 2^255 - 19` (`CompressedEdwardsY::decompress_rfc8032` in `curve25519-dalek 5.1.0` `[S453]`, plus explicit 32-byte little-endian `< p` comparison in Go).
   - **Gate 3 (Small-Order Torsion Rejection on `A` and `R`):** Reject all 8 low-order torsion points (14 canonical/sign byte encodings) on **both** `A` and `R` (`!verifying_key.is_weak()` + `verify_strict` in Rust `[S452]`; 14-constant byte-table guard before `ed25519.Verify` in Go `[S469]`).
   - **Gate 4 (Cofactorless Verification):** Verify `0 <= S < L` and `[S]B = R + [k]A`. In `apps/web`, delegate verification directly to `@tola/ledger-wasm` (compiled from `crates/tola-ledger-core`) and configure `@noble/ed25519` strictly with `{ zip215: false }` `[S477]`.
5. **Hardware Key Attestation Support (`P-256 ES256`):** Because budget Android Keystore TEE/StrongBox chips (`Android 10–14`) universally accelerate NIST `P-256` (`secp256r1`) while some MediaTek/Unisoc TEEs lack hardware-backed Ed25519, `crates/tola-ledger-core` includes `p256 = "0.14.0"` (`ecdsa` + `pkcs8`) `[S454]` to verify both **Jeweller WebAuthn Passkeys (`ES256`)** and **Android Hardware-Attested Device Keys (`ES256`)** alongside `Ed25519` ledger keys!

---

## 6. Polyglot FFI, Go Gateway & `< 8 MB` Android APK Architecture Blueprint

```
                    ┌──────────────────────────────────────────────────────────┐
                    │           crates/tola-ledger-core (Rust 2024)            │
                    │  • Integer mg / ug / ppt / bps / paise conservation math │
                    │  • Unicode NFC + RFC 8785 JCS + SHA-256 hash chain       │
                    │  • TOLA-ED25519-STRICT (dalek 3.0 + curve 5.1.0) + P-256 │
                    │  • CGST Rule 55 challan / Sec 194C / BSA Sec 63 digests  │
                    └───────┬──────────────────────┬───────────────────┬───────┘
                            │                      │                   │
       wasm-bindgen 0.2.128 │         jni 0.22.4   │      pyo3 0.30.1  │
         + wasm-pack 0.15.1 │     (0 KB JNA bloat, │  + maturin 1.16.0 │
             (~95 KB gzip)  │       1.1 µs/call)   │    (< 2 µs/call)  │
                            ▼                      ▼                   ▼
                 ┌────────────────────┐ ┌────────────────────┐ ┌────────────────────┐
                 │ apps/web           │ │ apps/android       │ │ services/ai-adk    │
                 │ Next.js 16.5.0     │ │ Kotlin + Compose   │ │ Python 3.12        │
                 │ @heroui/react 3.2.8│ │ < 8 MB Base APK!   │ │ google-adk 2.15.1  │
                 │ Tailwind CSS 4.3.5 │ │ CameraX 1.7.0      │ │ sarvamai 0.1.50    │
                 │ Web Serial / BLE   │ │ usb-serial 3.12.0  │ │ Optional lyzr 0.1  │
                 └─────────┬──────────┘ └─────────┬──────────┘ └─────────┬──────────┘
                           │  WSS (< 15 ms)       │  WSS + Offline Sync  │ Internal HTTP/A2A
                           └──────────────────────┼──────────────────────┘
                                                  ▼
                                   ┌──────────────────────────────┐
                                   │ services/gateway-go (Go 1.26)│
                                   │ • go-chi/chi/v5 v5.5.0       │
                                   │ • coder/websocket v1.8.15    │
                                   │ • jackc/pgx/v5 v5.13.0       │
                                   │ • TOLA-ED25519-STRICT gate   │
                                   └──────────────┬───────────────┘
                                                  ▼
                                   ┌──────────────────────────────┐
                                   │ PostgreSQL 16 (Append-Only)  │
                                   │ • Tx-scoped RLS (set_config) │
                                   │ • Immutable Event Triggers   │
                                   └──────────────────────────────┘
```

### 6.1 Why Raw `jni 0.22.4` Beats `uniffi 0.33.0` for Tola's `< 8 MB` Android APK (`[S460]`, `[S461]`, `[S462]`)

Karigars in Domjur, Zaveri Bazaar, and Chickpet use budget 32 GB / 64 GB Android phones over congested workshop data where bloated `45 MB` apps fail to install. Empirical Android AOT benchmarks (`intentic` Galaxy S10 benchmark `[S462]`) prove:
- **UniFFI (`0.33.0`) on Kotlin/Android relies on JNA (`com.sun.jna`)**: adds **`+267 KB` (`arm64-v8a`) to `+405 KB` (dual ABI)** for `libjnidispatch.so`, forces R8 keep rules (`-keep class com.sun.jna.** { *; }`) preventing DEX shrinking, adds **`8.6 ms` cold load**, and takes **`131 µs` per 200-byte JSON call** due to JNA struct reflection `[S462]`.
- **Direct `jni = "0.22.4"` (`jni-rs`)**: adds **`0 KB` of JNA libraries**, requires **zero R8 reflection keep-wildcards**, loads in **`1.6 ms`**, and executes a 200-byte JSON call in **`1.1 µs`** (`0.8 µs` for raw bytes — **115× faster!**) `[S461]`, `[S462]`. Because `tola-ledger-core` exposes a clean, narrow 8-function boundary (`canonicalize_and_hash`, `compute_order_variance`, `sign_event`, `verify_event_strict`, `compute_settlement`, `verify_hash_chain`, `generate_bsa_sec63_digest`, `parse_scale_frame`), hand-written `jni 0.22.4` with `lto = "fat"`, `codegen-units = 1`, `panic = "abort"`, and `strip = "symbols"` keeps `libtola_ledger_core.so` (`arm64-v8a`) under **`~380 KB` compressed**!

**`< 8 MB` Release APK Budget Breakdown (`arm64-v8a` Split APK / Play Delivery):**
1. R8-minified Kotlin + Jetpack Compose + `Navigation 3 (1.2.2)` + `Glance (1.2.0)` + `OkHttp/Serialization` DEX: **`~2.6 MB`** `[S475]`.
2. `CameraX 1.7.0` (`camera-core`, `camera-camera2`, `camera-lifecycle`, `camera-compose`) + `usb-serial-for-android 3.12.0`: **`~1.4 MB`** `[S474]`, `[S476]`.
3. `libtola_ledger_core.so` (`jni 0.22.4`, stripped, `opt-level = "z"`): **`~0.38 MB`** `[S461]`.
4. Quantized INT8 7-segment LCD/LED OCR `.tflite` model + LiteRT interpreter runtime: **`~1.6 MB`**.
5. `com.google.mlkit:genai-prompt:1.0.0-beta5` + `androidx.appfunctions:1.0.0` client stubs (Gemini Nano weights live in Android system **AICore**, adding **`0 MB`** to Tola's APK!): **`~0.35 MB`** `[S472]`, `[S473]`.
6. Subsetted WOFF2/TTF UI numerals (`DM Mono`) + vector icons + resources (using system Android Indic fonts on mobile to avoid shipping 15 MB of CJK/Indic font tables): **`~0.65 MB`**.
- **Projected Total Signed Release APK (`arm64-v8a`):** **`~6.98 MB`** (**`< 8.0 MB` target met with `~1.02 MB` safety margin!** Full `LiteRT-LM 0.20.1` Gemma 3n/4 E2B weights are delivered strictly as an optional Wi-Fi on-demand pack `[S470]`).

### 6.2 Go `pgx/v5 v5.13.0` Transactional RLS & `coder/websocket v1.8.15` `< 15 ms` Fanout (`[S466]`, `[S467]`, `[S468]`)

1. **Critical `pgxpool` + PostgreSQL 16 Row-Level Security (RLS) Rule `[S466]`:**
   - In `jackc/pgx/v5 v5.13.0`, `pgxpool.Config.BeforeAcquire` is **deprecated** in favor of `PrepareConn func(context.Context, *pgx.Conn) (bool, error)` `[S466]`.
   - More importantly, `AfterConnect` runs **only once per TCP connection**, and PostgreSQL `SET LOCAL` (or `set_config(setting, val, is_local=true)`) **only scopes to an active `BEGIN ... COMMIT` transaction block**! Running `SET` on a pooled connection outside a transaction leaks tenant context across requests!
   - **Mandatory Tola Go DB Helper:**
     ```go
     func WithTenantTx[T any](
         ctx context.Context,
         pool *pgxpool.Pool,
         shopID string,
         karigarID string,
         fn func(tx pgx.Tx) (T, error),
     ) (T, error) {
         var zero T
         tx, err := pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.ReadCommitted})
         if err != nil {
             return zero, err
         }
         defer tx.Rollback(ctx)

         // Transaction-local (is_local = true): guaranteed cleared on Commit/Rollback!
         if _, err := tx.Exec(ctx,
             "SELECT set_config('app.current_shop_id', $1, true), set_config('app.current_karigar_id', $2, true)",
             shopID, karigarID,
         ); err != nil {
             return zero, err
         }
         res, err := fn(tx)
         if err != nil {
             return zero, err
         }
         return res, tx.Commit(ctx)
     }
     ```
   - Additionally, configure `AfterRelease: func(conn *pgx.Conn) bool { return !conn.PgConn().IsBusy() }` for pool hygiene `[S466]`.

2. **Sub-`15 ms` Dual-Signature Fanout (`coder/websocket v1.8.15` + `chi/v5 v5.5.0`) `[S467]`, `[S468]`:**
   - `chi/v5` uses pure `net/http` handlers with zero per-route heap overhead, allowing `websocket.Accept(w, r, opts)` directly without `fasthttp` hijacking incompatibilities `[S468]`.
   - `coder/websocket v1.8.15` reuses message buffers via `wsjson`, supports safe concurrent goroutine writes, and honors `context.WithTimeout` per write—preventing a stalled 2G karigar socket from head-of-line blocking the jeweller's counter screen while achieving **`1–4 ms` in-region LAN/4G pub-sub fanout** (`< 15 ms` p99) `[S467]`.
