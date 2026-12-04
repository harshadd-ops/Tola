export const metadata = {
  title: "Terms of Use & Statutory Scope · Tola",
  description: "Operational terms, Legal Metrology scope, and CGST Rule 55 draft boundaries for Tola.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl tracking-tight text-[var(--ink)]">
        Terms of Use &amp; Statutory Scope
      </h1>
      <p className="mt-2 text-sm text-[var(--ink-3)]">
        Draft pilot terms for Tech4Bharat · GAVS 2026 &amp; Avenue Road / Chickpet pilot cohort
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--ink-2)]">
        <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6">
          <h2 className="font-semibold text-[var(--ink)]">1. Ledger record, not metal or money custody</h2>
          <p className="mt-2">
            Tola records dual-signed weight, fineness, wastage-norm, and labour settlement events between a jeweller
            and a karigar. Tola never holds gold or funds; UPI links open the payer&apos;s own NPCI-certified UPI app
            within <code>OC-185B</code> transaction limits.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6">
          <h2 className="font-semibold text-[var(--ink)]">2. Legal Metrology &amp; purity boundaries</h2>
          <p className="mt-2">
            Commercial job-work weights must originate from the workshop&apos;s stamped Legal Metrology Class II
            balance via read-only serial/BLE/OCR capture (Seventh Schedule Heading A Para 5(3)(vi)(b)). Tola does not
            certify gold purity from photographs; assayed fineness (<em>tunch</em>) is recorded from fire-assay or XRF
            slips co-signed by both parties.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6">
          <h2 className="font-semibold text-[var(--ink)]">3. Statutory drafts &amp; non-credit-bureau status</h2>
          <p className="mt-2">
            CGST Section 143 / Rule 55 challans, quarterly Form ITC-04 exports, and Section 194C / MSMED 43B(h)
            schedules are generated as drafts for review and filing by the taxpayer&apos;s Chartered Accountant. Work
            Passports present raw dual-signed work history without computing a credit score under CICRA, 2005.
          </p>
        </section>
      </div>
    </div>
  );
}
