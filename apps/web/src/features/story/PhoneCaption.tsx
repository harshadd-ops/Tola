import type { StepId } from "@/lib/story";
import type { StoryStepDef } from "./steps";

/** What Rafiq hears / taps, in English, for judges who do not read Bengali. Copy only: never a number source. */
const PHONE_CAPTION: Record<StepId, string> = {
  S01: "Nothing has reached Rafiq yet. Suresh is still weighing at the counter.",
  S02: "Suresh signs, and 40.000 g lands on Rafiq's phone with a spoken receipt.",
  S03: "Rafiq hears: “Suresh gave 40 grams of 22K gold for bangles, 2.5% wastage.” He taps হ্যাঁ (Yes, OK).",
  S04: "Rafiq's 5-second voice note: “Order 14 is back. The solder joint cracked, so I redid it.”",
  S05: "Rafiq's week is quiet: normal orders are all clear. Only Order 14 is highlighted.",
  S06: "Rafiq says: “The solder joint cracked, I redid it.” He just talks; Tola writes it down.",
  S07: "Rafiq hears Suresh's offer: 0.130 g rework credit, 0.250 g stays on his balance. He taps হ্যাঁ.",
  S08: "Rafiq sees the same weekly statement as Suresh and taps Approve.",
  S09: "Rafiq's ₹5,040 labour payment is on its way by UPI (simulated).",
  S10: "Rafiq shares his free Work Passport with the co-op bank for 7 days.",
  S11: "The bank sees Rafiq's verified numbers. No shop secrets, no credit score.",
  S12: "Rafiq's phone rests. This one is for Suresh's CA.",
  S13: "Rafiq's copy matches Suresh's, byte for byte.",
};

export function PhoneCaption({ step }: { step: StoryStepDef }) {
  return (
    <p
      data-testid="stage-phone-caption"
      className="mt-3 max-w-[390px] border-l-2 border-[var(--tola-gold-border)] pl-3 text-[12.5px] leading-relaxed text-[var(--fg-2)]"
    >
      <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-3)] uppercase">
        In English ·{" "}
      </span>
      {PHONE_CAPTION[step.id]}
    </p>
  );
}
