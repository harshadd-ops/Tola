# Tola: Final Pitch, Demo and Q&A (fact-checked)

> Refines `TOLA_FINAL_REPOSITIONING_BRIEF.md` (14 Dec 2026) after checking its claims against public sources and the code.
> **Rule for stage:** say only numbers in the "Verified" column below. Anything marked *unverified* stays out until someone finds the primary source.
> **Not on stage, ever:** black money, two registers, tax hiding, "we don't work offline", "small shops sell unhallmarked 70% gold".

---

## 1. Fact check of the brief

| Claim in the brief | Status | What to say instead |
|---|---|---|
| ~2.37 lakh BIS-registered jewellers | **Verified** (DD India, Nov 2026) | "about 2.3 lakh BIS-registered jewellers" |
| Organised chains ~37–39% of value; independents ~61–63% | **Verified** (Deloitte, CareEdge-sourced reports) | "about two-thirds of the market is independent shops" |
| 7 BIS grades incl. 9K (375) added July 2025 | **Verified** (multiple reports of BIS Amendment No. 2) | Same |
| Shops with turnover up to ₹40 lakh are outside mandatory hallmarking | **Verified** (BIS jewellers page) | Same |
| Mandatory hallmarking in **392** districts (S.O. 4345(E), Aug 2026) | **Outdated**: a Fourth Amendment (Nov 2026) reportedly took it to **398** | "around 400 districts" |
| IBJA 22K = **₹11,521.40/g on 14 Dec 2026** | **Unverified** (no source found for that date) | Latest found: IBJA PM 7 Dec 2026, 916 = ₹1,18,114 / 10 g (**₹11,811/g**). Say "about ₹11,800 a gram". Re-check the morning of the finale. |
| 95,901 goldsmiths registered under PM Vishwakarma | **Unverified** | "30 lakh artisans registered under PM Vishwakarma" (verified) |
| White Gold revenue ₹503.71 Cr FY25 → ₹1,350 Cr FY26 | **Unverified** (only a ₹500 Cr *target* found) | Don't quote White Gold revenue. If asked: "a Bengaluru gold-buying chain with 150+ branches". |
| Online Munim / Marg cost ₹10,000–31,000 a year | **Partly wrong**: Online Munim is a one-time licence plus ~₹3,500/yr maintenance; resellers list ₹10k–22k/yr | "jewellery software costs ₹6,000–25,000 a year, and gives the karigar nothing" |
| Karigar wage ~₹10,000/month (Zaveri Bazaar) | **Unverified this run** | Use your own field number: "a karigar we met earns about ₹[X] a month" |
| MCX closed 25 Dec; 26–27 Dec is a weekend | **Plausible** (25 Dec is Christmas; 26–27 Dec 2026 are Sat–Sun) | Only use if a judge asks about live prices |
| "45–60 lakh karigars" | **Unverified** | Drop it |

---

## 2. The 30-second hook (trust first, his words)

> "Every independent jeweller we met does the same thing every day: he weighs the gold, writes a parchi for the karigar, and keeps the hisaab in his notebook: how much gold is with whom, at what tunch, and how much ghat was agreed. That's two-thirds of India's gold jewellery market: independent shops, not Tanishq or Kalyan, which already run their own ERPs. **Tola keeps his habit and adds proof.** He snaps the parchi he already wrote, or types the weight from his scale. Tola keeps the photo, works out the pure gold at any purity, and reads the entry back to the karigar in his own language before both of them confirm."

## 3. The next 30 seconds (differentiator and money)

> "Three things a ₹2,000 printer can't do. **One:** each karigar's balance in pure gold, at any purity: 24K bullion, 22K 916, 18K, 9K, or a customer's 78% old gold. **Two:** the original parchi photo stays with every entry, so a doubt is settled by opening it. **Three:** the karigar hears the entry in Bengali or Hindi and confirms it, so both sides hold the same record. For GST shops, Tola drafts the Rule 55 transit challan; for small shops under the GST limit, a job-work delivery memo. Shops pay a small monthly fee; the karigar never pays."

**Pricing to say:** "₹299 a month for a shop with up to 3 karigars, ₹99 for each extra karigar; free for karigars." *(From the brief; this is a hypothesis to test in the field, so present it as a starting price.)*

---

## 4. Three-minute demo (what is actually built)

| Time | Beat | On screen | Notes |
|---|---|---|---|
| 0:00–0:25 | Customer and stakes | `/stage`, both phones | Hook from §2. Say "the scale here is simulated". |
| 0:25–0:55 | Zero-homework entry | `/jeweller/issue`: **Type weight**, or the purity dropdown (999 → 9K → 78% touch) | Show a non-916 purity once, then go back to 916 for Order #14. |
| 0:55–1:15 | Parchi photo as proof | Jeweller console → **Import Parchi / CSV**, upload a neat printed-digit parchi | Point at the photo and its SHA-256 next to the draft. If OCR is off, the row is empty for typing: never fake data. |
| 1:15–1:45 | Karigar confirms | `/stage` S03: Rafiq hears the Bengali read-back, taps হ্যাঁ, the Rule 55 slip appears | Fixed Order #14 numbers. |
| 1:45–2:30 | The rare variance | `/stage` S04–S07: 38.120 + 0.500 g back, +0.380 g flagged, 0.130 g rework split, 0.250 g carried | "Maths is code; AI only translates the note." |
| 2:30–3:00 | Settle and close | S08–S09: both approve, ₹5,040 UPI (simulated) | Close: "Tola: two signatures on every gram." |

---

## 5. Q&A answers (only verified facts)

1. **"Why not a ₹2,000 printer?"** It prints a slip. It can't keep each karigar's pure-gold balance across purities, find last month's parchi, or read the entry to a Bengali karigar for him to confirm.
2. **"Small shops, 70–80% gold?"** Fully supported and lawful: customer old-gold remakes, job-work in progress, and shops under ₹40 lakh turnover are outside mandatory hallmarking. Tola tracks any purity from 1 to 1000 ppt, and flags the hallmark tolerance only for the 7 BIS grades.
3. **"Shops guard their books. Why trust Tola?"** Each shop's data is isolated, nothing is sent anywhere automatically, and the owner chooses what to export and when, for example a period statement for his CA.
4. **"Why not keep everything only on the phone?"** The problem statement says each karigar must have full access to his own account, so both sides need the same copy. A lost or burnt phone also can't wipe the record.
5. **"How do you stop AI from changing numbers?"** It can't: every gram and rupee is integer maths in the ledger core. AI reads parchis (as a draft the jeweller confirms), speaks the read-back, and translates notes.
6. **"What if a shop uploads a fake balance?"** An imported parchi or Excel row is a draft with no ledger weight until the karigar hears it and confirms it.
7. **"Live gold prices?"** We use the daily IBJA benchmark with its date shown; a live exchange feed needs a paid licence, and isn't needed for job work.

---

## 6. What changed in the product (14 Dec 2026)

- Pure gold now **floors** everywhere (Python and web matched Rust and the test vectors; they used to round up by 1 mg in some cases).
- **Every legal purity:** a purity dropdown with 999 bullion, all 7 BIS grades (995, 958, 916, 833, 750, 585, 375) and 80/78/70% touch; any custom ppt can be typed.
- Settlement PDF label fixed (it showed **999 as 22K**); mixed-purity settlements now add pure gold order by order.
- Hallmark tolerance warning only fires for the 7 BIS grades (not for 999 bullion or old-gold touch).
- Dashboards show each karigar's **pure-gold balance across purities** (summed per order by the API).
- Shop GSTIN is optional: non-GST shops get a **job-work delivery memo** instead of a Rule 55 challan, and Tola no longer fills in a demo GSTIN for a real shop that has none.
- Parchi import keeps the **original photo** (EXIF and GPS removed) under its SHA-256 and shows it beside the draft; with OCR unavailable it returns an **empty row to type**, never a made-up "Rafiq 40.000 22K".
- The parchi reader understands every BIS grade and "78% touch" style old gold.

**Not done from the brief (and why):** live gold-rate snapshot table (no verified rate source wired yet), Excel `.xlsx` import, clerk-override alert, offline work (team decision).
