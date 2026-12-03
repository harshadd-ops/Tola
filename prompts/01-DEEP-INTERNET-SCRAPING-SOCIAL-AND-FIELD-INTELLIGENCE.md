# PROMPT 01 — DEEP REAL-WORLD INTERNET SCRAPING, SOCIAL LISTENING & FIELD INTELLIGENCE LOOP

## 0. AUTONOMOUS EXECUTION, GOAL & CRASH-RECOVERY CONTRACT
You are executing **Prompt 01 of 14** in `G:\HACKATHON_PROJECTS\TECH4BHARAT_GAVS_TOLA`. The user will NOT manually invoke slash skills — **you must load and execute every required skill directly from disk on Turn 1**.

### Step 0.1 — Mandatory Skill Bootstrap (Call `Read` on ALL of these immediately in parallel)
1. `C:\Users\satav\.claude\skills\agent-reach\SKILL.md` — Multi-platform read/search CLI (`agent-reach` at `C:\Users\satav\.local\bin\agent-reach.exe`) for Reddit, X/Twitter, YouTube transcripts/comments, Instagram, Facebook, LinkedIn, GitHub, Xiaohongshu/Bilibili hardware supply insights, and public-web fallbacks.
2. `C:\Users\satav\.claude\skills\war-room-council\SKILL.md` AND `C:\Users\satav\.claude\skills\war-room-council\references\recon-playbook.md` — Compulsory full-spectrum scraping & `[S#]` citation discipline.
3. `C:\Users\satav\.claude\skills\synced\d154713c-47ca-402e-a441-8b48dacd2f2d_0455a9f8-5a03-44f3-8dfe-fa432c32e42b\deep-research\SKILL.md` — Multi-wave source triangulation & contradiction detection.
4. `C:\Users\satav\.cursor\skills\literature_search_arxiv\SKILL.md` & `C:\Users\satav\.cursor\skills\literature_search_openalex\SKILL.md` — Academic literature retrieval (HCI for low-literacy South Asian users, informal goldsmith supply chains, offline CRDT/append-only cryptographic ledgers, Indic ASR numeral error rates, 7-segment display OCR).
5. `C:\Users\satav\.cursor\skills\agent-browser\SKILL.md` & `C:\Users\satav\.claude\skills\gstack\scrape\SKILL.md` — Headless & IDE browser scraping (`cursor-ide-browser` MCP) when static fetch fails.
6. `C:\Users\satav\.cursor\skills\ralph-loop\SKILL.md` — Atomic task execution, `.agent/logs/LOG.md` logging, and `<promise>` tags.

### Step 0.2 — Initialize / Resume Goal, Read Context Baton & State Checkpoint
1. Call `GetDynamicTools` with `{"namespace": "cursor"}` to load `CreateGoal`, `UpdateGoal`, `TodoWrite`, `Task`, `AwaitShell`, `WebSearch`, and `WebFetch`.
2. **Read `.planning/CONTEXT_BATON.md`, `.planning/SKILL_COUNCIL_LEDGER.md`, `.planning/PIPELINE_STATE.json`, `docs/00-overview/PROJECT_BRIEF.md`, and `.war-room/tola-enterprise-validation/research-report.md` FIRST.**
3. **Overnight Unattended Rule:** NEVER pause to ask the user questions. Audit `agent-reach`, `deep-research`, `literature_search_arxiv`, `literature_search_openalex`, `agent-browser`, and `gstack/scrape` in `.planning/SKILL_COUNCIL_LEDGER.md` via quick Blue-vs-Red tool selection so each platform uses the highest-signal extraction method without blind failures.
4. **Multi-Hop Recursive Scraping Mandate (No Shallow 1-Pass Searches!):**
   - For EVERY wave below (`CP-01-1`..`CP-01-8`), execute **at least 3 recursive search-and-follow hops**:
     - *Hop 1 (Broad + Vernacular Discovery):* Query in English + Hindi + Bengali + Kannada + Tamil + Marathi + Gujarati across social/video/forum/academic/official surfaces;
     - *Hop 2 (Deep Thread, Transcript & Comment Extraction):* Pull actual YouTube transcripts/subtitles (`agent-reach youtube`), full Reddit/Quora/CA-forum discussions, Play Store 1–3 star review bodies, GitHub READMEs/issues, and full statutory notifications;
     - *Hop 3 (Adversarial Gap-Filling):* Identify any claim with `< 3` independent real-world sources and run targeted follow-up scrapes until verified or disproven!
5. **Crash & Rate-Limit Recovery Rule:**
   - Every wave below (`CP-01-1` through `CP-01-8`) writes its raw cited findings immediately to `research/real-world-corpus/<wave>.md` AND appends structured entries to `research/real-world-corpus/sources.jsonl` (`{"id": "S101", "platform": "...", "url": "...", "date": "...", "author_role": "...", "verbatim_finding": "...", "workflow_implication": "..."}`).
   - If `.planning/PIPELINE_STATE.json` shows a wave is already `"done"` and its `.md` file exists with ≥ 15 verified `[S#]` sources, **skip it and resume at the next incomplete wave**.
   - **Never run more than 3 parallel scraping subagents per wave.** If any platform or search endpoint returns HTTP `429`, CAPTCHA, login wall, or timeout:
     1. Use `AwaitShell` to back off (`5s` → `15s` → `45s`);
     2. Fall over across `WebSearch` (`site:reddit.com`, `site:linkedin.com`, `site:instagram.com`, `site:x.com`, `site:youtube.com`, `site:quora.com`, `site:play.google.com`) → `agent-reach <channel> search/read` (`--backend public-web` if unauthenticated) → `WebFetch` → `cursor-ide-browser` snapshot;
     3. **Truth over theatre:** NEVER invent a URL, quote, star count, or post. If a platform blocks unauthenticated deep comments, record what public data succeeded and pivot queries to extract maximum public threads, vlogs, court/GST cases, and practitioner posts.

---

## 1. MISSION OBJECTIVE: WHY THIS RESEARCH MUST BE CRAZY-LEVEL DEEP
We are not building a naive student hackathon toy. Judges, jewellers (*sarafs*), CAs, and karigars must look at Tola and say: **"This team understands Zaveri Bazaar, Bowbazar, Chickpet/Avenue Road, Coimbatore, Thrissur, and Rajkot better than 10-year jewellery ERP vendors — they are ready for 100 live pilots tomorrow."**

Assume **every single assumption** currently in `docs/` might be incomplete, idealized, or broken in the real world. Your job in Prompt 01 is to scrape the open internet in looped waves until we have **250+ real, hyper-specific, URL-cited sources (`[S101]`–`[S350+]`)** across all 8 intelligence tracks below.

---

## 2. THE 8 COMPULSORY SCRAPING WAVES (EXECUTE ALL 8 CHECKPOINTS)

### `CP-01-1` — Social Voices of Real Karigars, Karkhana Owners & Goldsmiths (YouTube, Instagram, Facebook, Reddit, Quora, X)
Use `agent-reach` (especially YouTube search + subtitle/transcript extraction, Reddit, X/Twitter, Instagram/Facebook public web) + `WebSearch` across English, Hindi, Bengali (`কারিগর`, `সোনা`, `ঘাট`), Kannada, Tamil (`பொற்கொல்லர்`, `சேதாரம்`), Marathi, and Gujarati (`સોની`, `ઘાટ`):
- Scrape real YouTube workshop vlogs, shorts, and interviews of **Bengali migrant karigars** (Domjur, Singur, Howrah, Hooghly working in Mumbai Zaveri Bazaar, Delhi Karol Bagh, Bengaluru Avenue Road/Chickpet, Thrissur, Surat, Coimbatore).
- Extract exact real-world realities on:
  - What phones karigars actually carry (`₹5k–₹9k` Redmi/Realme/itel/Samsung A0x, cracked screens, gold-polish/acid/grease on fingers ruining capacitive touch or fingerprint sensors, noisy polishing blowers & blowtorches at `75–90 dB`, shared phones inside a 10-man *karkhana* under an *ostagar* / head karigar).
  - How *hisab* (accounting) is actually written today (*kaccha parchi*, WhatsApp photos of thermal balance slips, *jama-kharcha bahi*, *kharchi* weekly food/room cash advances, *diwali/puja* annual settlement traps, wage delays, unpaid *ghaat* deductions).
  - Real stories of **gold theft accusations, police harassment, coercive deductions, purity (*tunch*) disputes**, and migrant worker vulnerability (including 2025–2026 raids/verification drives).
- Save to `research/real-world-corpus/01-karigar-lived-reality.md`.

### `CP-01-2` — Jeweller (*Saraf*), Counter Staff & Manufacturer Pain + Incumbent ERP Failures (LinkedIn, Play Store, YouTube ERP Tutorials, Reddit, Quora, G2/Capterra/IndiaMART)
Scrape real user reviews, tutorial videos, complaint threads, LinkedIn posts by jewellers/GJC/IBJA members, and feature matrices of every jewellery software in India:
- **Marg Jewellery ERP, Jwelly ERP, SoniERP, Online Munim, Synergics, Ornate, SwarnApp, GoldBook, Khatabook, Vyapar, Tally Prime job-work setups.**
- Extract verbatim 1-star to 3-star complaints, YouTube comment questions on "karigar issue receive entry in Marg / Online Munim / Tally", and IndiaMART/LinkedIn posts:
  - Why counter staff bypass software during wedding rush and scribble on slips instead!
  - How multi-stage job-work actually flows (*melting/alloying → tarpatta/sheet-wire → dhalai/casting → filing/ghat → stone setting/jadai → meenakari → पॉलिश/polishing → rhodium → HUID hallmarking*) — what happens when Order #14 touches **3 different karigars** sequentially?!
  - How *katran* (clippings), *chura/bhuka/nyara* (bench sweepings, hand-wash water sediment, carpet burn recovery), *wax/lac/stone/kundan/beads* weights, and *solder/kdm* purity drops are actually calculated on the counter!
- Save to `research/real-world-corpus/02-jeweller-and-erp-gaps.md`.

### `CP-01-3` — Real Jewellery Weighing Machines, Serial/BLE Protocols & Fraud Vectors (Manuals, GitHub, YouTube, Legal Metrology Cases)
Scrape actual manuals, datasheets, IndiaMART listings, YouTube repair/calibration/computer-connection videos, and GitHub repos for balances used in Indian jewellery shops:
- **Essae (DS-852G, AJ/FB series), Mettler Toledo (JE/ME/NewClassic), Sartorius, Citizen Scales (CX 220, CY 220, CG series), Contech (CA/CB series), Wensar, Phoenix, Aczet, Sansui.**
- Extract:
  - Exact RS-232 DB9 pinouts (null-modem vs straight, RTS/CTS/DTR quirks), baud rates (`1200`/`2400`/`9600`), continuous vs `PRINT`-button ASCII frame formats, stability indicators (`ST`/`US`, `*`, `g` suffix), USB-OTG adapter chipsets (`FT232RL`, `CH340G`, `CP2102`, `PL2303`) on Android!
  - Which Indian shop balances actually have RS-232 enabled vs disabled/sealed by Legal Metrology inspectors! (CRITICAL question: does plugging a serial/USB cable into a stamped Class II balance violate the Legal Metrology lead seal in Karnataka/Maharashtra/West Bengal? Scrape the exact Act/Rules & inspector practices!)
  - Known real-world weighing frauds (remote-controlled rigged load cells, hidden tare offsets, fan drafts, ferromagnetic weights, display tampering).
- Save to `research/real-world-corpus/03-weighing-hardware-and-protocols.md`.

### `CP-01-4` — Statutory, Tax, Accounting, Banking & Law Enforcement Ground Truth (GSTN, Income Tax, RBI, BIS, PM Vishwakarma, Court Judgments)
Scrape official notifications, CA forum threads (TaxGuru, CAclubindia, LinkedIn CAs specializing in Bullion/Jewellery), GST AAR rulings, and RBI/BIS/MeitY circulars:
- **CGST Sec 143, Rule 45, Rule 55 challans, Form ITC-04, HSN 7108/7113/7112 (waste & scrap!), SAC 9988**, unregistered karigar treatment, e-Way Bill exemption/mandate on gold movement for job-work across states/intracity (CRITICAL: check CGST Rule 138(14) Annexure — gold/jewellery e-Way Bill rules in Karnataka/Maharashtra/WB!).
- **Income Tax Sec 194C TDS, Sec 69A unexplained bullion seizure risks** (what happens when a karigar carries 180g of gold in his pocket on a train/bus and police stop him?! A signed digital Rule 55 Challan + QR verifiable by police/GST flying squad could literally save an innocent karigar from arrest/seizure — verify this!).
- **Bharatiya Sakshya Adhiniyam (BSA) 2023 Sec 63**, **DPDP Act 2023 & Rules 2025**, **RBI Digital Lending Directions 2025**, **Account Aggregator / RBIH ULI**, **PM Vishwakarma (Sonar trade)** actual loan disbursement & rejection bottlenecks scraped from applicant complaints on YouTube/Twitter/Facebook!
- Save to `research/real-world-corpus/04-statutory-tax-police-and-credit-reality.md`.

### `CP-01-5` — Academic Literature & Open-Source Prior Art (arXiv, OpenAlex, ACM CHI/COMPASS, GitHub)
Use `literature_search_arxiv`, `literature_search_openalex`, `agent-reach github`, and `WebSearch`:
- Low-literacy & voice/icon HCI in India (Indrani Medhi Thies, Kentaro Toyama, Devanuj, Mobile Vaani, CGNet Swara, Bhashini/AI4Bharat field evaluations, WhatsApp business adoption among informal artisans).
- Indic ASR numeral & code-switching error benchmarks (Sarvam Saaras v3/v4, AI4Bharat IndicConformer, Whisper on Bengali/Hindi/Kannada numbers).
- Cryptographic append-only ledgers, Certificate Transparency / Trillian Merkle trees, RFC 8785 JCS, offline-first sync protocols, WebAuthn/Android StrongBox key attestation.
- 7-segment LCD/LED OCR models on GitHub (OpenCV, YOLOv8n/Nano, TFLite/LiteRT 7-segment digit recognition repos with MIT/Apache-2.0 licenses).
- Save to `research/real-world-corpus/05-academic-and-github-prior-art.md`.

### `CP-01-6` — Agentic AI & Polyglot Stack Benchmarks (Google ADK, Google GenAI SDK, Lyzr, Sarvam, Rust/Go/Kotlin)
Fetch official 2025–2026 documentation and GitHub repos for:
- **Google Agent Development Kit (`google-adk` Python & Java/Kotlin if available)** and **Google GenAI SDK (`google-genai`)**: `LlmAgent`, `LoopAgent`, `ParallelAgent`, `SequentialAgent`, `FunctionTool`, `LongRunningFunctionTool`, `tool_context.request_confirmation()`, session persistence (`DatabaseSessionService`), callbacks/guardrails (`before_model_callback`, `after_model_callback`, `before_tool_callback`), Vertex AI / Gemini 2.5 Flash pricing & rate limits, Live API / multimodal capabilities.
- **Sarvam AI (`sarvamai`)** latest `saaras:v4` keyterm prompting, `bulbul:v3` speaker/pace controls, WebSocket streaming, batch limits.
- **Lyzr Agent Studio (`lyzr-adk`)** sponsor integration points so both Google ADK depth AND sponsor visibility shine seamlessly.
- **Rust (`ed25519-dalek`, `sha2`, `serde_json_canonicalizer`, `wasm-bindgen`, `uniffi`)**, **Go (`pgx/v5`, `gorilla/websocket` / `nhooyr.io/websocket`, `chi` / `fiber`)**, **Kotlin Android (`LiteRT-LM`, `ML Kit GenAI Agent API`, `CameraX`, `UsbManager` `usb-serial-for-android`)** compatibility & production benchmarks.
- Save to `research/real-world-corpus/06-ai-adk-and-polyglot-tech-specs.md`.

### `CP-01-7` — Hackathon Jury, SME Evaluators, TRL-6 & Real Market Dataset Scraping
Scrape public profiles, talks, LinkedIn posts, X posts, and real Indian bullion/jewellery market datasets for **Tech4Bharat / GAVS 2026 / HackCulture / Orange Caterpillar / JanAI / RVCE / KAVMS (Karnataka State Jewellers Federation / Avenue Road jewellers)**:
- **Real Market Data Harvesting (Per Dec 4 AMA "No Dummy Database" Directive):** Scrape real historical & current **IBJA / MCX 24K/22K/18K gold rates**, real **BIS Hallmarking Centre & HUID structure**, real **cluster wastage/making-charge benchmarks** across Bengaluru (Avenue Road/Chickpet), Mumbai (Zaveri Bazaar), Kolkata (Bowbazar/Domjur), Coimbatore, Thrissur, and Rajkot, and real **GST HSN/SAC + Legal Metrology balance model registries** into `research/real-world-corpus/real-market-reference-data.json` so our database uses **authentic market data** (with DPDP-safe anonymized artisan identities), never toy `Test User 123` dummy rows!
- Extract what SME evaluators look for at **TRL-6** (completeness of constraints, boundaries, and ground edge cases over isolated code tricks).
- Save to `research/real-world-corpus/07-hackathon-jury-and-winning-edge.md`.

### `CP-01-8` — Master Cross-Indexed Evidence Synthesis & Contradiction Ledger
Synthesize all 7 waves into `research/real-world-corpus/08-MASTER-EVIDENCE-AND-CONTRADICTIONS.md`:
1. **What in Tola's current design/repo is VALIDATED** by real-world evidence (with `[S#]` proof).
2. **What in Tola's current design/repo is BROKEN, NAIVE, OR INCOMPLETE** in the real world (every single gap listed starkly with `[S#]` proof — e.g., police transit challan proof, multi-karigar handoffs, Legal Metrology seal rules, greased fingers on low-spec phones, *ostagar* karkhana hierarchy, e-Way Bill annexure rules, *dhalai* vs handmade norms, WhatsApp/voice habits).
3. Verify `research/real-world-corpus/sources.jsonl` contains **≥ 200 deduplicated, real URLs** with zero fabricated links.

---

## 3. EXIT GATES (DO NOT FINISH UNTIL ALL PASS)
- [ ] All 8 markdown corpus files (`01`..`08`) exist in `research/real-world-corpus/` and are non-trivial, deeply detailed, multi-hop researched, and backed by verbatim findings.
- [ ] `research/real-world-corpus/sources.jsonl` validates as clean JSONL with **≥ 250 real, deduplicated URLs** across social, video transcripts, forums, GitHub, ERP reviews, academic papers, and statutory circulars.
- [ ] Write `research/handoffs/HANDOFF-01.md` AND update `.planning/CONTEXT_BATON.md` + `.planning/SKILL_COUNCIL_LEDGER.md` (recording verdicts for all research/scraping skills used) + `.planning/PIPELINE_STATE.json` (`"01": {"status": "completed"}`) + `.agent/logs/LOG.md`.
- [ ] Output `<promise>PROMPT-01:COMPLETE</promise>`.
