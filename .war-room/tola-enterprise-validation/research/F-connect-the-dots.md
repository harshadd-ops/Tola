# Phase 3 — Connect the Dots: Patrick Jane [Blue] vs. Sherlock Holmes [Red]

> Co-chaired by **Patrick Jane [Blue]** (Cold-Reading Human Motives & Incentives) and **Sherlock Holmes [Red]** (Forensic Abductive Logic & Primary-Document Audit), with **Thiel, Andreessen, Karp, Jensen, Munger, Taleb, Harvey, Saul, Sharma, Kant, Graham, Naval**, and **Supreme Pantheon (Krishna, Chanakya, Mahadev, Athena, Thoth)**.

---

## 1. The Real Underlying Truth (Why Tola Succeeds or Fails in a Real Bazaar)
- **Jane [Blue]:** A jeweller does not resist software because he hates computers—he resists software that **slows down his counter during wedding rush (`> 20 seconds`)** or **exposes his cash/informal *bahi khata* to a tax inspector**. Meanwhile, the karigar does not fear technology—he fears **retaliation** (`"If I tap 'Na' on Suresh's slip in front of him, will he stop giving me work next week?"`).
- **Holmes [Red]:** Forensic inspection of `implementation/demo/` proves the current prototype assumes the *happy-path demo*:
  1. Explore routes (`/jeweller/issue`, `/jeweller/returns`, `/jeweller/reconcile`, `/karigar/passport`) literally `redirect("/stage?step=...")` (`ExplorePages` / `page.tsx`), meaning **there is zero non-scripted operational counter flow**.
  2. Routers (`disputes.py` L66, L113; `settlements.py` L123, L138–154) ignore incoming order/settlement inputs and **hardcode Order #14 / ₹5,040 / "GST-registered in this story"**.
  3. Real-world jewellery math (**Tunch assay variance on return**, **Stone/Lac net weight deduction**, **Kharchi cash advances**, **Nyara/Bhuka dust recovery pool**) is either half-stubbed in `models.py` (`stone_mg`, `return_dust_mg`) or completely absent!

## 2. The 80% Trap (What Shallow Hackathon Teams Do — And Why We Reject It)
> **The 80% Trap:** Building a single-scripted "Order #14 happy-path demo" with an LLM prompt wrapper, calling it "Enterprise-Ready & Agentic", and assuming:
> 1. Every karigar is GST-registered at 5% (false for >90% of artisans below ₹20L!),
> 2. Gold goes out at `916` and comes back at exact `916` without *tunch* or *stone/lac* deduction,
> 3. Settlements never include *kharchi* cash advances or *nyara* dust recovery,
> 4. Single-shot JSON templates count as "autonomous agents", and
> 5. Ed25519 signatures alone are court-admissible without a **Bharatiya Sakshya Adhiniyam (BSA) 2023 Section 63** certificate!

## 3. Seven Non-Obvious Dots Nobody Else Will Connect

| # | Connection | Jane's Motive Test (Why People Act) | Holmes's Forensic Proof (Primary Evidence) |
|---|---|---|---|
| **D1** | **Unregistered Karigar GST Trap (`Sec 9(4)` vs `SAC 9988`)** | A karigar earning ₹15k/month sees "₹240 GST" and either panics about tax notices or asks why ₹240 isn't his wage; a CA rejects the draft because unregistered karigars don't trigger RCM! | CGST Sec 9(4) RCM applies *only* to notified classes (e.g. real estate), NOT standard job-work [S1]. `gst_draft.py` L94 & `settle.py` L87 currently hardcode `karigar_gst_registered=True`! |
| **D2** | **PM Vishwakarma Tranche 2 Digital-Txn Bridge** | Karigars ignore Work Passports if they don't immediately unlock cheaper credit; **PM Vishwakarma Tranche 2 (₹2L at 5%) explicitly requires digital transaction proof**! | Official PM Vishwakarma guidelines mandate digital transaction adoption for Tranche 2 (up to ₹2L, 30 months) + ₹1/txn incentive (max 100/mo) [S16]. `KarigarProfile.vishwakarma_id` (`models.py` L54) is currently dead/unused! |
| **D3** | **Tunch Assay Drop & Stone/Lac Deduction Fraud Vector** | A dishonest party doesn't steal 1 gram on the scale in front of you—they add 300 mg of lower-touch KDM solder or leave 400 mg of lac/wax in a hollow bangle! | `reconcile.py` L90 computes `issued_mg - returned_mg` ignoring `returned_fineness` (*tunch*), and `ReturnScene.tsx` has zero input for `stone_mg` or `returned_fineness`, even though `Order.stone_mg` exists in `models.py`! |
| **D4** | **Kharchi Advance + Income Tax Sec 194C / MSMED 43B(h)** | No karigar in Bowbazar or Zaveri Bazaar waits until Sunday without mid-week *kharchi* cash; no enterprise jeweller settles wages without deducting *kharchi* and checking TDS! | Field reports confirm *kharchi* (cash advance) + *mazdoori* netting is universal [S25][S26]; Income Tax Sec 194C TDS applies > ₹30k single / ₹1L annual + in-kind gold retention gross-up [S15]. |
| **D5** | **BSA 2023 Sec 63 Schedule Certificate (Court Admissibility)** | A jeweller or karigar won't trust a "cryptographic ledger" in a civil/police dispute unless their local advocate can submit it in court without getting thrown out as hearsay. | Effective 1 July 2024, **BSA Sec 63** replaced IEA Sec 65B and mandates a structured 2-part certificate citing **device details + SHA-256 hash** [S9][S10]. Tola computes SHA-256 + Ed25519 already, so auto-generating the BSA Sec 63 PDF/JSON certificate costs ~0 effort and closes the legal loop! |
| **D6** | **Google ADK `LoopAgent` + `tool_confirmation` on Disputes** | Single-shot LLM templates don't resolve a real dispute—an investigator checks past orders, asks the missing clarification question in Bengali, simulates options in `ledger-core`, and stops at a human sign-off! | Google ADK Python natively provides `LoopAgent` + `tool_context.request_confirmation()` [S17]. Currently `lyzr_client.py` + `templates.py` do 1-shot text generation with zero tool calls! |
| **D7** | **Legal Metrology `1 mg` Class II Balance + Cert Expiry** | Inspectors seize scales with expired annual stamps; if Tola records a weight from an expired/unverified scale, the entire ledger becomes legally radioactive! | State Legal Metrology rules require **Class I/II balances (1 mg readability)** with **annual verification stamps** [S4][S5]. `ScaleDevice` (`E-18`) is missing from `models.py`! |

## 4. Landmines Identified Before Writing Code
1. **Fake "Interactive" Explore Routes:** Any judge or real vendor clicking `/jeweller/issue` or `/jeweller/returns` expecting to weigh a custom order (`#16` for Manjunath) gets bounced back to `/stage`!
2. **Silent `"Na"` Button:** If a karigar taps `"না, ভুল আছে · Na"` and nothing hits the server or alerts the jeweller, the core "two-sided veto" promise fails under live inspection.
3. **DPDP Notice & Withdrawal Absence:** Rules 3 & 5–16 enforce granular multilingual notice & 1-tap withdrawal (`13 May 2027` deadline [S3]); having no `ConsentRecord` table or UI control violates our own `PRIVACY.md` / `COMPLIANCE.md` promise.
