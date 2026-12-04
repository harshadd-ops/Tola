export const metadata = {
  title: "Privacy Notice (DPDP Act 2023) · Tola",
  description: "Spoken and written Digital Personal Data Protection Act 2023 notice for Tola jewellers and karigars.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl tracking-tight text-[var(--ink)]">
        Privacy Notice (DPDP Act, 2023)
      </h1>
      <p className="mt-2 text-sm text-[var(--ink-3)]">
        Draft operational notice for Tola pilot workshops and karigars · Effective December 2026
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--ink-2)]">
        <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6">
          <h2 className="font-semibold text-[var(--ink)]">1. Plain-language &amp; spoken consent</h2>
          <p className="mt-2">
            Before recording voice confirmations or sharing a Work Passport, Tola plays an itemised notice in the
            user&apos;s chosen language (English, Bengali, Hindi, Kannada, Marathi, or Tamil) and records a signed{" "}
            <code>ConsentRecord</code> (<code>E-15</code>) with the SHA-256 digest of the notice heard.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6">
          <h2 className="font-semibold text-[var(--ink)]">2. Data collected &amp; minimization</h2>
          <p className="mt-2">
            Tola stores shop-karigar job-work orders, integer milligram scale readings, cryptographic public keys,
            dual-signed ledger hashes, and optional 90-day dispute voice notes. Private signing keys stay inside the
            device&apos;s hardware keystore or browser storage and never leave the device. Names and phone numbers are
            redacted in logs and pseudonymized before any cloud AI call.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6">
          <h2 className="font-semibold text-[var(--ink)]">3. Karigar ownership &amp; instant revocation</h2>
          <p className="mt-2">
            Every karigar accesses his own signed ledger free forever. A Work Passport link (<code>E-14</code>) is
            generated only on explicit karigar action, expires automatically (default 7 days), carries zero credit
            score, and returns HTTP <code>410 Gone</code> immediately when revoked from the Karigar screen.
          </p>
        </section>
      </div>
    </div>
  );
}
