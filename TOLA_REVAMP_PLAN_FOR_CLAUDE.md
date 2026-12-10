# Tola — Repositioning & Demo Revamp Plan (Handoff Brief for Claude)

> **Purpose of this file:** Give this entire file directly to Claude inside the `Tola` repo. It contains **(1) strict rules not to break anything**, **(2) our new product positioning & implementation plan**, **(3) the exact dual-POV demonstration experience we want (Shop Owner View + Karigar Phone View)**, **(4) verification gates**, and **(5) the full contents of `TOLA_FINAL_FLOW.md`** as complete strategic & field context.
>
> **Note to Claude — Use Your Own Brain:** This document gives you our **vision, decisions, real vendor context, and safety guardrails** — NOT a rigid checklist that boxes you in. Feel free to **think independently, do a little research if helpful, and add your own unique UX/product improvements** that make Tola clearer, smoother, and more impressive to demonstrate. Just keep the **overall idea & positioning 100% consistent** and **do not break any existing functionality**.

---

## PART 1 — MANDATORY GUARDRAILS (DO NOT BREAK ANYTHING)

Before touching a single line of code, read `CLAUDE.md` and inspect the relevant files in `apps/web/`, `services/`, and `crates/`. Follow these hard safety rules strictly:

1. **DO NOT break any existing functionality, routes, APIs, math, or tests.**
   - Leave `crates/tola-ledger-core/` (Rust integer mg math & crypto), `services/gateway-go/`, `services/ai-adk/`, `apps/android/`, `hardware/`, and `infra/` **completely intact** unless a tiny non-breaking display string truly needs syncing (and even then, prefer frontend presentation changes over touching backend contracts).
   - **Never alter API contracts** (`API-01`..`API-25`, `/v1/*` request/response shapes).
   - **Never change canonical Order #14 math or seed numbers:**
     - Issued: `40.000 g` (`40,000 mg`, `916‰` = `36.640 g` fine), norm `2.50%` (`1,000 mg` allowed)
     - Returned: `38.120 g` piece + `0.500 g` scrap = `38.620 g` → loss `1.380 g` → variance `+0.380 g` (`+380 mg`, ≈ `₹5,188`)
     - Agreed rework adjustment: `0.130 g` (`130 mg`) → remaining balance `0.250 g` gross (`229 mg` fine)
     - Settlement: `₹4,800` labour + `₹240` GST (5%) = `₹5,040` UPI intent (simulated)
2. **Preserve all existing test hooks & story mechanics:**
   - Keep `/stage` **zero-login** and keep all 13 `StepId`s (`S01`..`S13`) working end-to-end with auto-advance, keyboard nav, `?step=` deep linking, and reset.
   - Keep existing `data-testid` attributes intact (add new ones if helpful, never silently delete ones used by Playwright/Vitest).
3. **Preserve all Non-Negotiable Laws from `CLAUDE.md`:**
   - All weights in integer milligrams (`mg`), zero float arithmetic, zero AI math (AI only listens, translates, explains, drafts).
   - Never claim gold purity from a camera photo; never compute a credit score (`CICRA` safe); no blockchain; no Sarvam proprietary fonts (`Matter`, `Season Mix`) or logo.
4. **Always run the full frontend verification suite before finishing** (see Part 4). If any existing test breaks due to intentional copy changes, inspect carefully and update only the affected text assertion — never weaken functional checks.

---

## PART 2 — WHY WE ARE REVAMPING (THE POSITIONING SHIFT)

After talking to real on-ground gold vendors, we learned a crucial truth:
> **"We work with trusted karigars for years — disputes don't happen 99% of the time."**

Because of this, framing Tola as an *"anti-theft / dispute-policing crypto ledger"* feels forced and creates immediate pushback from shop owners.

### The New Winning Positioning
Reposition Tola everywhere (landing page, `/stage` story narration, `/jeweller` console, `/karigar` phone passbook, and pitch docs) around **three simple, natural layers**:

| Layer | Old Framing (Avoid Leading With This) | New Framing (Lead With This Everywhere) |
|---|---|---|
| **Primary Hook (99% Normal Days)** | "Stop gold theft & track disputes cryptographically" | **A fast, 10-second Online Gold Khata** (digital gold ledger) that reads from the weighing scale, auto-calculates fine gold & wastage, prints the **mandatory QR GST Rule 55 Safe-Transit Slip**, and exports **Form GST ITC-04** for the CA. |
| **Quiet Safety Net (1% Rare Days)** | "Two signatures so nobody can cheat" | **Shared digital receipt** (just like Khatabook's SMS, spoken in the karigar's language). On the 99% normal days it's effortless; on the rare 1% rework/mismatch day, both sides settle calmly in 15 seconds with zero month-end fights. |
| **Long-Term Upside (Month 6+)** | "Cryptographic audit trail" | **Free Karigar Work Passport** — everyday normal work automatically builds a verified work history so the karigar can unlock **5% PM Vishwakarma / co-op bank loans** (free forever for the karigar; shop secrets stay private). |

**Tone check:** Warm, practical, everyday Indian jewellery-shop language first. Keep all our real TRL-6 engineering proof (Rust integer core, WASM 0.1ms tamper check, Ed25519, ZPLP-1 scale lock, Google ADK, Sarvam voice) **100% accessible and verifiable**, just positioned cleanly as *"Under the Hood / Why Both Sides Can Trust It"* rather than scaring off shop owners or business mentors in the first 5 seconds.

---

## PART 3 — DIRECTION & GOALS (USE YOUR JUDGMENT — NOT A RIGID SCRIPT)

Treat the 5 areas below as **outcome goals and starting direction**, not a restrictive "only do this" list. After reading the codebase (and doing any quick domain/UX research you find useful), feel free to **improve, simplify, or add unique touches** that elevate the experience — as long as the core positioning stays consistent and nothing breaks.

### 1. Landing Page Repositioning (`apps/web/src/app/(site)/page.tsx` & landing components)
- **Hero Section (Above the Fold):**
  - Replace dense tech-jargon eyebrow/copy (`"stamped class II gold job-work ledger"`, `"ZPLP-1 mg lock"`, `"Ed25519 strict"`) with instant plain-English clarity:
    - Clearly communicate **"Online Gold Khata for Jewellers & Karigars"** — *10-second scale entry, instant GST Rule 55 transit slip, voice receipt in his language, and a free Work Passport.*
    - Keep the iconic brand tagline (**"Two signatures on every gram."** or **"Two confirmations on every gram."** — choose what harmonizes best with the brand mark and story) paired with an unmistakably plain, vendor-friendly subtitle.
    - Keep the primary CTA leading directly into the interactive demo (`/stage`) and secondary CTA to explore the live console (`/jeweller` / `/karigar`).
- **Simple "How It Works" / 99% vs. 1% Story Section:**
  - Visually show the 5-step everyday flow in plain words:
    1. **Issue (10 sec)** — Weigh on scale → QR GST Rule 55 slip → Bengali/Hindi/Kannada voice receipt ("Haan").
    2. **Work (99% quiet)** — Live stock & wedding deadlines on one screen.
    3. **Return (10 sec)** — Weigh piece + scrap → auto fine-gold & wastage math.
    4. **Settle & CA Ready** — 1-click weekly summary → UPI labour pay + GST ITC-04 draft (and calm 15-sec resolution for the rare 1% rework).
    5. **Work Passport (Free)** — Verified history for 5% artisan loans.
- **"Why Tola?" Competitor Clarity Section:**
  - Add a clean, scannable comparison showing why Tola fills the exact gap between **Paper/WhatsApp**, **Owner-Only Jewellery ERPs (Marg, Jwelly, Online Munim)**, and **Khatabook (₹ only)** — emphasizing: *Built for Gold · Two-Sided Shared Receipt · Free Karigar Passport.*
- **Move Deep Technical Proof Below the Fold:**
  - Keep `WasmTamperPlayground`, `ZPLP-1`, `Ed25519`, Rust/WASM/Go/ADK proof **working and prominent**, neatly framed under an *"Under the Hood: Built for Real Gold Shops & Audits"* section so technical judges love it while business mentors & shop owners aren't hit with jargon on Screen 1.

### 2. Crystal-Clear Dual-POV Live Demonstration (`/stage` — TOP PRIORITY!)
When we demo Tola to our mentor (Prash Shet) or GAVS judges, **anyone watching the screen must immediately understand BOTH perspectives at once without us having to explain which box is which**:

- **Side-by-Side Shop Owner View + Karigar Phone View (`apps/web/src/features/story/Stage.tsx` & `PhoneFrame` / `KarigarPhone.tsx`):**
  - Upgrade the split layout so **both viewpoints are unmistakably labeled and visually guided**:
    - **Left Panel — Shop Owner's Counter (Suresh · Jeweller View):**
      - Clear persistent perspective header/badge (e.g., *"SHOP OWNER VIEW · Suresh's Counter (Kannada / English)"*).
      - Clear visual active state (e.g., **"Active Now"** badge / crisp highlight border) whenever `step.focus === "console"`.
      - When it's the Karigar's turn (`focus === "phone"`), show a clear subtle status cue on the console (e.g., *"Waiting for Rafiq's confirmation on his phone →"*) so the viewer's eye naturally follows the handoff across the screen!
    - **Right Panel — Karigar's Phone (Rafiq · Free Bengali Passbook):**
      - Clear persistent perspective header above the phone frame (e.g., *"KARIGAR'S PHONE VIEW · Rafiq (Bengali · Free Forever)"*).
      - Unmistakable **"Rafiq's Turn"** active indicator/glow when `step.focus === "phone"` so the presenter & audience immediately know to look at and interact with the phone screen!
      - Show clear **English subtitle/translation captions** alongside Bengali UI/voice read-backs inside or cleanly below the phone card so non-Bengali judges/mentors instantly understand what Rafiq hears and taps.
  - **Live Sync Visibility Between Both Screens:**
    - Make the back-and-forth flow feel alive and obvious:
      - Suresh sends `40.000 g` on the left → clear visual confirmation that Rafiq's phone received the entry + voice receipt on the right.
      - Rafiq taps **হ্যাঁ (OK / Confirm)** on the right → both screens immediately reflect **"Confirmed by Both"** + the **QR GST Rule 55 Safe-Transit Pass** ready for Rafiq to carry!
  - **Responsive / Presentation Laptop Ergonomics:**
    - Ensure side-by-side Shop Owner + Karigar Phone works cleanly on standard `1280px` / `1366px` / `1440px` projector/laptop screens without awkward scrolling or cut-off phone controls. On narrower screens, provide an obvious quick-toggle pill (`Shop Owner View` ↔ `Karigar's Phone`) with a notification dot when the other screen needs action.

### 3. Reframe the 13-Step Guided Story Copy & Scenes (`apps/web/src/features/story/steps.ts` & `apps/web/src/features/console/*`)
Keep all 13 beats (`S01`–`S13`) and their exact backend actions/math working, while refreshing the `title`, `cue`, `line` (presenter script), and scene micro-copy to match our new natural flow:
- **`S01`–`S02` (Issue — Suresh's Counter):** Emphasize **10-second speed** (no typing — scale auto-reads `40.000 g` of 22K gold, 2.5% wastage) and highlight that **once confirmed, Tola instantly generates the QR GST Rule 55 Safe-Transit Slip** protecting Rafiq from police/GST checks on the road.
- **`S03` (Issue — Rafiq's Phone):** Frame Rafiq's Bengali voice read-back & tap **হ্যাঁ (OK)** as a **friendly shared digital receipt** (like Khatabook, spoken aloud in his language) — NOT "locking him down so he can't cheat."
- **`S04` (Return — Counter + Phone):** Scale reads `38.120 g` bangles + `0.500 g` scrap; Rafiq leaves a natural 5-second Bengali voice note explaining solder rework. Zero calculator work.
- **`S05` (Weekly Check — 99% Normal vs. 1% Exception):** Make this beat shine! Clearly show that **regular orders auto-clear ("99% normal days — All Clear")**, and Tola calmly highlights **only the rare 1% exception** (Order #14: `+0.380 g` above 2.5% norm) in the same week instead of a painful month-end argument.
- **`S06`–`S07` (Calm Resolution — Both Sides):** Soften "dispute" framing into calm, respectful resolution ("Rafiq shares rework note by voice" → "Both agree on `0.130 g` rework credit in 15 seconds; `0.250 g` carried to running gold balance; nothing erased").
- **`S08`–`S09` (Weekly Settlement — Both Sides):** One shared weekly statement → both tap Approve → instant **₹5,040 UPI labour payout** (clearly labelled simulated).
- **`S10`–`S11` (Work Passport — Rafiq's Phone → Co-op Bank):** Highlight why no ERP gives him this: 6+ months of normal daily khata entries become a **free, revocable Work Passport** helping him qualify for **5% PM Vishwakarma / co-op bank loans** (zero credit score, zero shop secrets exposed).
- **`S12` (CA-Ready GST Draft — Suresh's Counter):** Highlight how this saves hours every quarter: 1-click **Rule 55 challan + Form GST ITC-04 / labour invoice draft** ready for Suresh's CA.
- **`S13` (Tamper-Evident Proof):** Frame warmly as *"Why both sides and banks can trust this record without blockchain — alter 1 byte and it's caught instantly."*

### 4. Standalone Explore Pages Polish (`/jeweller/*` & `/karigar/*`)
- **Shop Owner Console (`/jeweller`, `JewellerDashboard.tsx`, `CounterOps.tsx`):**
  - Clearly feel like an effortless **Daily Online Gold Khata** (gold currently with karigars in fine g, open wedding orders, 1-click Issue/Return, instant QR Rule 55 Transit Pass, 1-click CA GST draft).
  - Add a convenient top switcher / link (e.g., *"Preview Karigar's Phone View →"* / *"Open Dual-Screen Demo (`/stage`)"*) so during a live unscripted demo we can jump smoothly between Shop Owner POV and Karigar POV anytime.
  - Keep scale fallback options (Camera OCR / Dual Manual Confirm) friendly so vendors never feel forced into buying new hardware on Day 1.
- **Karigar Passbook (`/karigar`, `KarigarPhone.tsx`, `KarigarMirror.tsx`, `PassportBuilder.tsx`):**
  - Clearly frame as **"My Gold Passbook (Free Forever)"** — simple receipts with voice playback, running gold balance, and 1-tap **"Share My Work Passport"**.
  - Include a clean link back to Shop Owner Console / Dual-Screen Demo for easy switching during presentations.

### 5. Keep Project Docs Aligned (`docs/00-overview/PITCH.md` & summaries)
- Update `docs/00-overview/PITCH.md` opening 3-minute stage script so it reflects the exact new positioning (**99% Online Gold Khata + 1% Silent Safety Net + Free Karigar Work Passport**), while keeping all 50 technical/statutory Q&A proofs intact.
- Do NOT overwrite `TOLA_FINAL_FLOW.md` (keep it as our clean team reference).

### 6. Open Creative Space — Your Own Unique Improvements
Don't stop strictly at points 1–5 if you spot smart, high-impact improvements while exploring the codebase! For example (just inspiration — decide what's actually best):
- Do a quick check on real Indian jewellery counter workflows or UX patterns (like Khatabook / UPI receipt clarity) and bring in any subtle touches that make the product feel unmistakably authentic to real vendors and karigars.
- If you see a cleaner way to visualize the live handoff between the **Shop Owner Console** and the **Karigar's Phone**, or a smarter way to showcase the **99% normal vs. 1% rare exception** reality during a live demo, go for it!
- Keep every addition **simple, purposeful, and true to the core idea** (never bloated, never breaking tests/APIs/math).

---

## PART 4 — MANDATORY VERIFICATION CHECKLIST (RUN BEFORE FINISHING)

Before declaring the revamp done, Claude MUST verify everything passes cleanly:

1. **Static & Unit Checks:**
   ```bash
   cd apps/web
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
2. **E2E / Browser Walkthrough Check:**
   - Run Playwright tests (`npm run e2e` if backend/browser are available in the environment) OR start the app and visually inspect:
     - `/` (Landing page — clear Online Gold Khata positioning above the fold, zero jargon overload, clean competitor comparison, technical proof intact below the fold)
     - `/stage` (Walk through **S01 → S13** end-to-end: verify BOTH **Shop Owner View (Left)** and **Karigar's Phone View (Right)** are crystal clear, synced, responsive, with zero console errors and zero broken actions)
     - `/jeweller` and `/karigar` (Verify smooth POV clarity and zero regressions)
3. **Zero Regressions Confirmation:**
   - Confirm no Rust / Go / Python / Android files were broken.
   - Confirm Order #14 math (`40.000 g`, `38.120 g + 0.500 g`, `2.50%`, `+380 mg`, `130 mg` credit, `250 mg` / `229 mg` fine, `₹5,040`) remains 100% exact.

---

---

## PART 5 — FULL ATTACHED REFERENCE: `TOLA_FINAL_FLOW.md`

Below is the complete contents of `TOLA_FINAL_FLOW.md` (everything we decided from real vendor feedback, step-by-step demonstration, competitor differentiation, and mentor meeting prep with Prash Shet). Use this as the single source of truth for messaging, copy, and product flow.

---

# Tola — Simple Project Guide, New Flow, Mentor Prep & Change Plan

> **Shareable team brief** · Covers everything we decided: the real on-ground vendor insight, the new simple product flow, a step-by-step live example, competitor comparison, Prash Shet's mentor meeting playbook, and the exact changes to make in the codebase & pitch.

---

## 1. What Tola Actually Is (In Plain English)

### The Real On-Ground Discovery (From Talking to Gold Vendors)
Real gold shop owners told us: **"We work with trusted karigars for years — disputes don't happen 99% of the time."**

That single insight changes how we frame Tola:
- **OLD framing (feels forced / accusatory):** *"An anti-theft dispute tracker because karigars and jewellers fight over gold."* → Vendors push back because nobody wants an app that says *"your karigar might cheat you."*
- **NEW framing (natural & undeniable):** **A fast, scale-connected Online Gold Khata (digital gold ledger) built for the 99% normal days — that quietly protects both sides on the 1% bad days and builds a free credit record for the karigar.**

### The 3 Layers of Value
1. **99% Normal Days (Daily Convenience):** Replaces paper notebooks & slips. In 10 seconds at the counter, the weighing scale automatically logs gold in/out, converts 22K gross to 999 fine gold, tracks open orders, prints the **legally required GST Rule 55 transit slip** (protects gold from police/GST checks), and prepares **Form GST ITC-04** for the CA.
2. **1% Rare Days (Silent Safety Net):** At ₹1.3–1.5 lakh per 10g of gold, even **one** 1-gram mix-up or rework misunderstanding costs ₹13,000–₹15,000 (a month's wage). Because the karigar gets an automatic voice receipt in his own language and taps "OK" on every entry (just like a Khatabook SMS receipt), any rare mismatch is resolved calmly in seconds with zero finger-pointing.
3. **Month 6+ Bonus (Free Work Passport):** Just by doing normal daily work, the karigar builds a verified work history (*"Handled 4.2 kg across 3 jewellers, 96% on-time"*). Today **79% of PM Vishwakarma artisan loan applicants drop off** for lack of proof. Tola turns daily bookkeeping into a bank-ready proof of work — **free forever for the karigar**.

---

## 2. The New End-to-End Flow (What We Are Actually Building)

```text
[1. ISSUE — 10 sec]         [2. WORK — 99% quiet]      [3. RETURN — 10 sec]
Put gold on scale       --> Shop sees live stock   --> Weigh finished piece + scrap
Scale auto-fills weight     & wedding deadlines        Auto-calculates fine gold
Print QR Rule 55 slip       on one dashboard           & wastage (zero manual math)
Karigar hears voice                                    Karigar adds 5-sec voice note
receipt & taps "Haan"                                  only if rework happened
        |                                                       |
        v                                                       v
[5. WORK PASSPORT — Month 6+]                   [4. WEEKLY SETTLE & CA EXPORT]
Karigar shares verified work                    1-click summary: gold balance + labour ₹
summary with bank / PM Vishwakarma              Both tap Approve -> UPI payment link opens
(No credit score, no shop secrets)              1-click GST ITC-04 / Rule 55 export for CA
```

---

## 3. Step-by-Step Process & Example (Both Sides)

**Characters:**
- **Suresh** = Jewellery shop owner (uses shop tablet/phone, Kannada/English)
- **Rafiq** = Karigar / goldsmith (uses his own basic Android phone or WhatsApp, Bengali/Hindi)

**The Order:** Order #14 — Plain 22K gold bangles · Agreed wastage allowance: **2.5%**

| Step | What Suresh (Jeweller) Does | What Rafiq (Karigar) Does | What Tola Does Behind the Scenes |
|---|---|---|---|
| **1. Gold Goes Out (Monday · 10 sec)** | Places raw gold on the shop's weighing scale. Tola reads **`40.000 g`** automatically (no typing). Selects **Rafiq** + **Plain Bangles (2.5%)** and taps **Send**. | Phone buzzes. Hears a clear Bengali voice message: *"Suresh gave 40 grams 22K gold for Bangles, 2.5% wastage."* Taps the big green **OK / Haan** button. | Locks the exact weight with both confirmations and instantly generates a **QR GST Rule 55 Transit Slip** (protects Rafiq on the road from police/GST checks). |
| **2. Work in Progress (Tue–Wed)** | Opens dashboard anytime to see how much gold is with each karigar and which wedding orders are due. | Makes the bangles in his workshop. Can replay his own uneditable receipt anytime — even offline. | Zero friction. Stays completely out of the way. |
| **3. Gold Comes Back (Thursday · 10 sec)** | Places finished bangles (**`38.120 g`**) + leftover scrap (**`0.500 g`**) on the scale. Taps **Receive**. | Confirms the return weight. *(Only if rework happened)* holds mic for 5 seconds: *"Solder joint cracked, had to redo it."* | Computes everything automatically in exact integer milligrams:<br>• Returned: `38.620 g`<br>• Actual loss: `1.380 g`<br>• Allowed wastage (2.5%): `1.000 g`<br>• **Difference: `+0.380 g`** |
| **4A. 99% Normal Case (Sunday)** | If loss is within 2.5%, summary shows **All Clear**: labour ₹4,800 (+ GST if applicable). Taps **Approve & Pay**. | Sees exact same summary in Bengali. Taps **Approve**. | Opens **UPI payment link** so Rafiq gets paid immediately. Saves **GST ITC-04 / Rule 55** records ready for Suresh's CA. |
| **4B. 1% Rare Exception (Order #14)** | Sees a neutral note: *"Order #14 is 0.380 g above 2.5% norm. Rafiq's voice note: solder joint cracked during rework."* Agrees to absorb `0.130 g` rework loss (`0.250 g` carried to Rafiq's running gold balance). | Sees the exact adjustment in Bengali and taps **Accept**. | Records the agreed adjustment transparently (never overwrites original entries). Releases Rafiq's **`₹5,040`** labour payment via UPI — no 1-hour month-end argument! |
| **5. Month 6+ (Work Passport)** | Keeps zero-hassle digital records and stronger karigar loyalty. *(His shop name, designs, and making rates stay private.)* | Goes to a co-op bank / PM Vishwakarma lender and taps **Share Work Passport** (7-day revocable link). | Bank verifies clean stats (*"4.2 kg handled across 3 shops, 96% on-time"*) in 1 click — unlocking a low-interest **5% artisan loan**. |

---

## 4. Competitors & How We Are Different

### Our 3 Competitor Buckets
1. **Paper Notebooks & WhatsApp (Status Quo):** Free, zero learning curve — but slow at month-end, zero GST Rule 55 / ITC-04 automation, manual fine-gold math errors, and zero proof for the karigar.
2. **Jewellery ERPs (Marg, Jwelly, Online Munim, Synergics, Tally):** Cost ₹12,000–₹75,000+/yr + yearly maintenance fees. Built **100% for the shop owner only**. Heavy desktop UI, poor mobile apps, and the karigar gets **zero access**.
3. **General Digital Ledgers (Khatabook, OkCredit):** Great for kirana shops, but only track **rupees (₹)** — they cannot handle 22K-to-999 fine gold conversion, wastage %, scrap returns, weighing scales, or GST Rule 55 challans.

### Quick Comparison Table

| What Matters on the Shop Floor | Paper / WhatsApp | Jewellery ERPs (Marg, Jwelly, Online Munim) | Khatabook / OkCredit | **Tola** |
|---|---|---|---|---|
| Built for Gold (grams, purity, wastage, scrap) | Manual | Yes | No (₹ only) | **Yes (100% auto)** |
| Reads Directly from Weighing Scale (no typing) | No | Rare / complex | No | **Yes (10 sec)** |
| Instant GST Rule 55 Transit Slip & ITC-04 | Manual | Complex desktop | No | **Yes (1 click)** |
| **Karigar Gets His Own Copy & Voice Confirm** | **No** | **No (owner-only)** | SMS only (₹) | **Yes (free forever)** |
| **Builds Bank-Ready Karigar Work Passport** | **No** | **No** | **No** | **Yes** |
| Cost to Shop | ₹0 | ₹12k–₹75k+/yr | Free / paid | **₹79–₹99/active karigar/mo** |

### The 3 Killer Reasons "Why We Are Different"
1. **Two-Sided vs. One-Sided (Our Moat):** Every ERP only gives the shop owner a login. Tola gives **both** the jeweller and the karigar the same confirmed record. ERPs won't copy this easily because their whole business is owner-only software.
2. **Built for Real Gold Workshops (Not Generic ₹ Bookkeeping):** Auto-reads weighing scales (zero typing), speaks in Bengali/Hindi/Kannada for low-literacy artisans, handles fine-gold math + regional wastage modes, and auto-creates GST Rule 55 transit passes.
3. **Built-In Viral Growth + Credit Platform:** Every karigar works for **2–4 jewellers**. Once he starts building his free Work Passport with Shop 1, he asks Shops 2 and 3 to use Tola too. Just like **Intuit Mint → Credit Karma**, everyday bookkeeping becomes a verified credit file.

> **20-Second Answer if Asked "Why won't Marg or Khatabook crush you?"**
> *"Khatabook only tracks rupees — it can't handle 22K gold purity, wastage, scales, or GST Rule 55 challans. Marg and Online Munim are ₹25,000+ owner-only ERPs where the karigar has zero visibility. Tola sits right beside Tally/Marg as a lightweight, 10-second scale-connected gold khata that both sides confirm — giving the shop instant GST compliance and giving the karigar a free Work Passport."*

---

## 5. Mentor Meeting Playbook (Prash Shet — GAVS Hackathon)

### Who Is Prash Shet?
- **Prashantha "Prash" Shet** — VP of Software Engineering (27+ yrs experience, Bengaluru).
- Formerly **Engineering Leader at Intuit** (led **Mint** — 35M+ users — and merged it into **Credit Karma** — 100M+ users).
- Jury & Mentor at **FKCCI INNO Manthan** (Karnataka's top MSME chamber) and VTU Entrepreneurship speaker.
- **Why this helps us:** He deeply understands **bookkeeping software (Intuit)** + **turning ledger data into credit profiles (Credit Karma)**!
- **His email's 2 golden rules:**
  1. **Keep tech LAST** — he intentionally put Technical Details at #6 and wants to spend most of the hour on the **customer problem & validation**.
  2. He evaluates ideas using **Edward de Bono's Six Thinking Hats** (cheat sheet below).
- **Admin reminder from his email:** Send him the **GAVS Hackathon milestones** (Dec 13 Final Prototype Lock on HackCulture, Dec 25–27 GAVS Summit & Dec 27 Grand Finale at Bangalore Palace) and confirm a weekend/evening slot (he noted he may not be available on Dec 10).

### Exact 6-Point Agenda Script (Matches His Email 1-to-1)

#### 1. 60-Second Elevator Pitch (Say this cleanly in ~45–50 seconds)
> *"In India, over 2.3 lakh jewellers hand out lakhs of rupees of gold every day to 4.5 million karigars using paper notebooks. When we spoke to real vendors on the ground, they told us something super honest: 99% of the time, they work on trust and don't fight. Their real daily pain is wasting hours tracking 40 open orders across 8 karigars, manually calculating fine gold and wastage, writing mandatory GST Rule 55 transit slips so police don't seize gold on the road, and preparing GST ITC-04 for their CA. And in the 1% of cases where even 1 gram goes off, it costs ₹14,000+ and destroys a 10-year relationship.*
>
> *Tola is a 10-second, scale-connected online gold khata. The jeweller weighs gold, Tola auto-fills the weight and prints the GST transit slip, and the karigar gets a voice receipt in his language and taps OK — just like Khatabook, built specifically for gold. For the jeweller, it's effortless daily accounting and silent dispute insurance. For the karigar, it's free forever and automatically builds a verified Work Passport to unlock 5% PM Vishwakarma bank loans."*

#### 2. The Customer-Centric View (Be Honest About Field Findings!)
- **What real vendors told us:** *"99% of the time, no dispute happens."* → **Show maturity by owning this!** Tell him we shifted from "policing disputes" to **daily gold khata + GST compliance**, with shared confirmation as a quiet safety net.
- **Jeweller's real daily life:** 30–60 open orders during wedding season, 8 karigars, converting 22K gross to 999 fine gold, fear of police/GST checkpost gold detention without a Rule 55 challan, and 5 hours of month-end tallying + CA rework.
- **Karigar's real daily life:** Works for 2–4 shops, often low-literacy/migrant (Bengali/Hindi/Kannada), uses a ₹7,000 phone with dusty hands, waits weeks for labour pay, and gets rejected by banks for zero work proof.

#### 3. Proposal & Customer Impact
- **Jeweller:** Counter entry drops to **< 10 seconds** (zero typing), instant **QR GST Rule 55 pass**, 1-click **ITC-04 for CA**, and month-end tallying drops from **hours to 5 minutes**.
- **Karigar:** Voice confirmation in mother tongue, faster **UPI labour payouts**, and a **verified Work Passport** after 6 months to access ₹1L–₹2L low-interest credit.

#### 4. Proposed Revenue Model & Honest Validation Status
- **Stream 1 (Primary — Day 1):** Jeweller pays **₹79–₹99 per active karigar/month** (~₹630–₹800/mo for an 8-karigar shop; inactive karigars = ₹0). Huge savings vs ₹12k–₹75k/yr ERPs. Estimated **~79% gross margin** (~₹16.50/karigar/mo AI + voice cost).
- **Stream 2 (Scale — Month 6+):** Co-op banks / NBFCs pay a flat **₹100–₹150 per consented Work Passport verification** (flat data fee, zero loan commission, zero credit score → fully RBI/CICRA compliant).
- **Karigar:** **Free forever.**
- **Honest Validation Split (Crucial for Prash!):**
  - *Validated:* Real vendor feedback on trust-first daily workflow; statutory GST Rule 55 & ITC-04 burden; ERP pain points from real user reviews; PM Vishwakarma 79% credit drop-off gap.
  - *Still Hypothesis (Next 7–14 days validation plan):* Exact willingness-to-pay ladder (₹79 vs ₹99 vs flat ₹999/shop), whether karigars prefer WhatsApp voice vs lightweight app in Month 1, and getting 1 Letter of Interest from a Bengaluru co-op bank.

#### 5. Market Analysis & Findings
- **India market:** ~2.36 lakh BIS-registered jewellers (~5 lakh total including unregistered) and ~4.5–6 million artisans/karigars.
- **Legal tailwind:** CGST Rule 45/55 requires delivery challans on every job-work dispatch and periodic Form GST ITC-04 filing; states like Kerala have already rolled out Gold E-Way rules (Rule 138F) and Karnataka is next.
- **Competitive whitespace:** ERPs ignore the karigar; Khatabook ignores gold physics & GST job-work. Tola owns the **two-sided gold khata** niche and coexists cleanly with Tally/Marg.

#### 6. High-Level Technical Details (Keep Short — 2 Minutes Max, Plain English)
- **Zero AI math:** AI *never* calculates grams or rupees. A deterministic core (Rust/integer milligrams — zero floating-point errors) handles 100% of gold & tax math.
- **AI's real job:** Only **voice & language** — speaks receipts in Bengali/Hindi/Kannada (Sarvam TTS/STT) and summarizes rework voice notes neutrally (Google ADK / Gemini).
- **Scale capture:** Connects to existing stamped shop scales (USB/Bluetooth) with camera OCR fallback — never replaces the shop's legal scale.
- **Tamper-evident & offline-first:** Both parties sign every record cryptographically (no blockchain needed), works offline in basement workshops, and runs on ₹7,000 Android phones (`< 2 MB` APK / PWA).

---

### Prash Shet's "Six Thinking Hats" Cheat Sheet

| Hat | Meaning | Likely Question from Prash | Our Crisp 2-Line Answer |
|---|---|---|---|
| **White** (Facts) | Pure data & what's missing | *"What proof do you have vs what are assumptions?"* | Separate clearly: GST Rule 55/ITC-04, ERP gaps, and vendor interviews are facts; ₹99 pricing and bank pull fees are our active pilot hypotheses to test with 5–10 shops. |
| **Red** (Gut) | Instinct & human emotion | *"Will traditional jewellers feel uncomfortable sharing records?"* | That's exactly why we don't pitch it as "anti-theft policing." Like Khatabook, it's a shared receipt for daily convenience — and shop designs, rates, and client names are never exposed on the Work Passport. |
| **Black** (Risks) | What could kill this? | *"What if jewellers refuse to pay or karigars don't install an app?"* | Two safeguards: (1) Karigars can start on WhatsApp/voice without installing anything; (2) Jeweller ROI is immediate from the free GST Rule 55 transit slip + CA export, plus 1 avoided 1g mix-up pays for 10+ years of Tola. |
| **Yellow** (Upside) | Why can this be huge? | *"How does this become a platform, not just a small tool?"* | Each karigar works for 2–4 jewellers (built-in viral loop). Over time, verified Work Passports unlock formal credit for millions of thin-file artisans — and the same model expands to silver, diamond *jangad*, and silk handlooms. |
| **Green** (Creative) | Smarter angles / pivots | *"Could you wedge in through CAs or associations first?"* | Yes! Running free *"GST Rule 55 Safe-Transit & Balance Check"* camps with local jeweller associations (like Avenue Road / Chickpet) and CAs gives us instant trust-led onboarding without cold sales. |
| **Blue** (Process) | Next concrete steps | *"What will you validate before the Dec 13 / Dec 27 milestones?"* | Run live 10-second counter walkthroughs with 5 local jewellers + 5 karigars to test pricing (₹79/₹99 vs flat ₹999) and WhatsApp vs app preference, and lock 1 co-op bank conversation. |
