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

---

## 6. Exact Changes Needed in This Project (Action Plan for You & Your Friend)

> **Good news:** Our core tech (integer math, scale lock, QR Rule 55 pass, voice read-back, dual signing, Work Passport, offline sync) is **already built and matches the new flow 100%!** We do **NOT** need to rewrite the backend. We only need to **simplify the messaging, UI copy, and demo framing** so it feels like a **natural Online Gold Khata** instead of a complicated tech/policing tool.

### Priority 1 — Landing Page & UI Copy (`apps/web/`)
1. **`apps/web/src/app/(site)/page.tsx`**
   - Replace heavy tech jargon on the hero (`"stamped class II gold job-work ledger"`, `"ZPLP-1 mg lock"`, `"Ed25519 strict"`) with simple, warm, vendor-friendly language:
     - Eyebrow: **"Online Gold Khata for Jewellers & Karigars"**
     - Headline: **"Two confirmations on every gram."** *(or keep "Two signatures on every gram." with a much simpler subtitle)*
     - Subtitle: **"10-second scale entry, instant GST Rule 55 transit slip, voice receipt for your karigar — effortless daily hisab, zero month-end stress."**
   - Move deep crypto/hardware specs (`ZPLP-1`, `Ed25519`, `WASM`) lower down the page under a *"Built for Real Gold Shops (Under the Hood)"* section so vendors and business mentors aren't overwhelmed in the first 5 seconds.
2. **`apps/web/src/features/explore/JewellerDashboard.tsx` & `CounterOps.tsx`**
   - Emphasize the **99% daily khata utility** right at the top: **Active Gold Out (fine g)**, **Pending Orders / Wedding Deadlines**, **1-Click QR GST Rule 55 Slip**, and **1-Click CA Export (ITC-04)**.
   - Make sure **"Manual / Camera Scale Fallback"** feels effortless so it never looks like we are forcing expensive new hardware on Day 1.
3. **`apps/web/src/features/karigar/KarigarPhone.tsx`**
   - Frame the karigar's screen clearly as **"My Gold Passbook (Free)"** — friendly receipt confirmation ("Haan / OK"), simple voice playback, and a clean **"My Work Passport"** tab.

### Priority 2 — 3-Minute Stage Demo Flow (`apps/web/src/features/story/`)
4. **`apps/web/src/features/story/steps.ts` & `Stage.tsx`**
   - Adjust the narration copy in the guided walkthrough (`IssueScene.tsx`, `ReturnScene.tsx`, `WeekScene.tsx`, `SettleScene.tsx`, `Closing.tsx`):
     - **Step 1 (Issue):** Lead with **speed (10 sec)** + **instant GST Rule 55 transit slip** + **automatic Bengali voice receipt** (frame it like a Khatabook receipt, *not* "catching a thief").
     - **Step 2 (Return & Weekly Check):** Explicitly show that **99% of orders auto-clear with 1 tap**, and only highlight Order #14's `+0.380 g` rework note as **"How Tola handles the rare 1% exception calmly in 15 seconds."**
     - **Step 3 (Settle & Passport):** Highlight **1-click UPI pay + CA GST export** for the jeweller, and **Work Passport for 5% PM Vishwakarma loans** for the karigar.

### Priority 3 — Pitch Deck & Docs (`docs/00-overview/` & `TOLA_Pitch_Deck.pptx`)
5. **`docs/00-overview/PITCH.md` & `TOLA_Pitch_Deck.pptx`**
   - Update Slide 2 (Problem) & the opening 20 seconds of the pitch script to lead with our **real vendor validation insight**:
     - *"99% of days run on trust — the daily pain is manual fine-gold tracking, GST Rule 55 transit risk, and month-end CA rework. The 1% exception costs ₹15,000+."*
   - Add 1 crisp **Competitor Whitespace** slide/table (Paper vs. Marg/Online Munim vs. Khatabook vs. Tola).
   - Add 1 honest **Validation & Field Insights** slide showing what we learned from real vendors + what we are validating in the next 2 weeks.

### Priority 4 — What NOT to Touch (Keep As-Is!)
- Do **NOT** break `crates/tola-ledger-core`, `services/gateway-go`, `services/ai-adk`, `apps/android`, or the Order #14 math (`40.000 g` issued, `38.120 g + 0.500 g` returned, `2.50%` norm, `+380 mg` → `130 mg` credit → `250 mg` gross / `229 mg` fine, `₹5,040` UPI). That engineering depth is our **unfair advantage** once the mentor/judges are sold on the simple customer story!
