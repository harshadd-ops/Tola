# Android On-Device Edge AI Contract (`ANDROID_EDGE_AI_SPEC.md`)

> **Target:** Prompt 10 Native Kotlin + Jetpack Compose App (`apps/android`, `< 8 MB` base APK, `minSdk 26`, `2 GB RAM` floor)
> **Skills Governed:** `mlkit-agent-api`, `ml-kit-genai-prompt-api`, `appfunctions`, `litert-lm`, `litert-runtime`

---

## 1. Three-Tier Device Capability Router (`Zero-APK-Bloat` Guarantee)

Because `₹6,999` 2GB-RAM phones (`Redmi A3`, `itel A70`, `Samsung A06` `[S145]`) lack AICore and cannot bundle a 600 MB LLM inside an `< 8 MB` APK, `EdgeMunimRouter` probes hardware capability dynamically at runtime:

| Tier | Device Class | Runtime API | APK Size Impact | Offline Behavior |
|---|---|---|---|---|
| **Tier E1 (AICore Present)** | Mid/Flagship Android 14–16 (`Pixel`, `Samsung S/A3x+`) | `com.google.mlkit:genai-agent:1.0.0-alpha1` (`AgentRunner`) + `com.google.mlkit:genai-prompt:1.0.0-beta4` (`@Generable`) | **`~120 KB`** thin client library (`0 MB` weights in APK; shared OS AICore Gemini Nano) | Multi-turn `AgentSession` calling local `@AppFunctionDeclaration` Room/JNI tools at `temperature = 0.0f` |
| **Tier E2 (Opt-In Wi-Fi Pack)** | 4GB+ non-AICore shop counter tablets | `com.google.ai.edge.litertlm:litertlm-android:0.18.0` loading external `Qwen3-0.6B.litertlm` from `filesDir` (never `assets/`!) | **`~380 KB`** binding (`0 MB` weights in APK) | Confined single-thread executor `Engine` + `Conversation` (`cancelProcess` before `close` under `Mutex`) |
| **Tier E3 (2GB-RAM Default)** | `₹6,999` 2GB-RAM migrant karigar phones (`GenAiException.ErrorCode.NOT_AVAILABLE = 8`) | Deterministic Rust JNI intent matcher + immutable `{{slot}}` vernacular templates (`bn`/`hi`/`kn`/`ta`) + Android TTS / cached Bulbul Opus clips | **`0 KB`** extra | `< 5 ms` instant offline answers with `0 MB` ML heap pressure! |

---

## 2. Typed Local `@AppFunctionDeclaration` Tool Schemas (`ACCESS_LEVEL_SELF`)

All local ledger tools exposed to `AgentRunner` use `androidx.appfunctions:appfunctions` restricted strictly to `AppFunctionMetadata.ACCESS_LEVEL_SELF` (blocking external apps/assistants from reading the karigar's gold balances) and wrap mutating drafts in `HitlConfirmationTool` (`AgentTool(delegate)`):

1. `getKarigarMultiShopSummary(karigarId: String): KarigarBalanceSummary`
   - Calls Rust JNI `tola-ledger-core` over verified local Room `LedgerEventEntity` rows; returns integer `totalFineMg`, `openOrdersCount`, `unsettledKharchiPaise`, and `chainVerifiedOk`.
2. `getOrderVarianceDetail(orderCode: String): OrderVarianceDetail`
   - Returns deterministic `issuedMg`, `returnedNetMg`, `scrapMg`, `allowedMg`, `varianceMg`, `wastageMode`, and `msmed43bhDisputeWindowOpen`.
3. `getVishwakarmaReadiness(karigarId: String): VishwakarmaStatus`
   - Returns `verifiedUpiTxnCount`, `remainingTxnsForTranche2` (`max(0, 100 - count)`), and `tierAGramsHandledMg`.

**Mandatory Guardrail on All 3 Tiers:** Every generated response string passes through `ZeroUnsanctionedDigitGuard.verify(responseText, allowedIntegersFromToolOutput)` before display or TTS playback; on any violation or `GenAiException`, `EdgeMunimRouter` falls back immediately to Tier E3 deterministic templates!
