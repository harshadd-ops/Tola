import type { PersonaId } from "@/stores/session";
import type { StepId } from "@/lib/story";

export type StoryStepId = StepId;

export type Chapter = "issue" | "return" | "check" | "settle" | "proof";

export interface StoryStepDef {
  id: StoryStepId;
  index: number;
  chapter: Chapter;
  day: "Mon" | "Thu" | "Sat" | "Sun";
  timeLabel: string;
  clock: string;
  persona: PersonaId;
  /** Which surface the audience should look at. */
  focus: "console" | "phone";
  title: string;
  /** What to click, shown on stage (DEMO_SPEC §10 "Exact clicks"). */
  cue: string;
  /** The presenter's line for this beat (DEMO_SPEC §10). */
  line: string;
  /** Move on by itself once this beat is done: only when the next beat continues on the same surface. */
  autoNext?: boolean;
}

export const CHAPTERS: ReadonlyArray<{ id: Chapter; day: string; label: string }> = [
  { id: "issue", day: "Mon 12 Oct", label: "Issue" },
  { id: "return", day: "Thu 15 Oct", label: "Return" },
  { id: "check", day: "Sat 17 Oct", label: "Weekly check" },
  { id: "settle", day: "Sun 18 Oct", label: "Settle" },
  { id: "proof", day: "Sun 18 Oct", label: "Passport & proof" },
];

export const STORY_STEPS: readonly StoryStepDef[] = [
  {
    autoNext: true, id: "S01", index: 0, chapter: "issue", day: "Mon", timeLabel: "10:02",
    clock: "2026-10-12T10:02:00+05:30", persona: "p-suresh", focus: "console",
    title: "10-sec scale capture (zero typing)",
    cue: "Shop Owner (Left): Place the 40g gold bar, wait for Stable, then Capture.",
    line: "99% of days start with simple counter speed: put gold on your existing balance and Tola fills 40.000 g automatically — zero manual typing.",
  },
  {
    autoNext: true, id: "S02", index: 1, chapter: "issue", day: "Mon", timeLabel: "10:02",
    clock: "2026-10-12T10:02:30+05:30", persona: "p-suresh", focus: "console",
    title: "Suresh sends 40.000 g + Rule 55 slip",
    cue: "Shop Owner (Left): Tap Sign as Suresh to send the receipt to Rafiq's phone.",
    line: "Suresh picks Order #14 (plain 22K bangles, 2.5% wastage) and taps Send. One tap logs fine gold and sends a friendly receipt to Rafiq's phone.",
  },
  {
    id: "S03", index: 2, chapter: "issue", day: "Mon", timeLabel: "10:03",
    clock: "2026-10-12T10:03:00+05:30", persona: "p-rafiq", focus: "phone",
    title: "Rafiq hears voice receipt & taps Haan",
    cue: "Karigar's Phone (Right): Play the Bengali voice receipt, then tap হ্যাঁ · Haan.",
    line: "Just like a Khatabook SMS spoken aloud: Rafiq hears 40.000 g in Bengali and taps Haan. Instant QR GST Rule 55 transit slip is ready to protect him on the road.",
  },
  {
    id: "S04", index: 3, chapter: "return", day: "Thu", timeLabel: "16:10",
    clock: "2026-10-15T16:10:00+05:30", persona: "p-lakshmi", focus: "console",
    title: "Return weighed + 5-sec rework voice note",
    cue: "Phone (Right) → Counter (Left): Send Rafiq's voice note, weigh piece & scrap, then Sign return.",
    line: "Thursday return takes 10 seconds on the scale: 38.120 g bangles + 0.500 g scrap. Rafiq adds a 5-second voice note because a solder joint cracked — scale math stays 100% automatic.",
  },
  {
    autoNext: true, id: "S05", index: 4, chapter: "check", day: "Sat", timeLabel: "18:00",
    clock: "2026-10-17T18:00:00+05:30", persona: "p-suresh", focus: "console",
    title: "Weekly check: 99% clear, 1% caught early",
    cue: "Shop Owner (Left): Tap Run the week to auto-check all orders.",
    line: "Regular orders (#12 & #13) auto-clear in one click — that's the 99% normal day. Only the rare 1% exception (#14: +0.380 g ≈ ₹5,188) surfaces calmly the same week.",
  },
  {
    autoNext: true, id: "S06", index: 5, chapter: "check", day: "Sat", timeLabel: "18:20",
    clock: "2026-10-17T18:20:00+05:30", persona: "p-rafiq", focus: "phone",
    title: "Rafiq shares rework context by voice",
    cue: "Karigar's Phone (Right): Tap the mic so Rafiq explains the solder rework.",
    line: "No blaming and no overwritten books: Rafiq replies in Bengali by voice explaining the cracked solder joint. Both see the exact same calm thread.",
  },
  {
    id: "S07", index: 6, chapter: "check", day: "Sat", timeLabel: "19:05",
    clock: "2026-10-17T19:05:00+05:30", persona: "p-suresh", focus: "console",
    title: "Calm 15-sec split: 0.130 g rework credit",
    cue: "Counter (Left) → Phone (Right): Propose 0.130 g as Suresh, then tap হ্যাঁ on Rafiq's phone.",
    line: "Instead of a 1-hour month-end argument, Suresh absorbs 0.130 g rework loss and 0.250 g carries cleanly to Rafiq's gold balance. Both tap OK.",
  },
  {
    autoNext: true, id: "S08", index: 7, chapter: "settle", day: "Sun", timeLabel: "11:00",
    clock: "2026-10-18T11:00:00+05:30", persona: "p-suresh", focus: "console",
    title: "5-minute weekly settle: both tap Approve",
    cue: "Counter (Left) → Phone (Right): Draft & Approve as Suresh, then Approve on Rafiq's phone.",
    line: "Sunday settlement takes minutes, not hours: gold balance in grams and labour pay in rupees appear identically on both screens.",
  },
  {
    id: "S09", index: 8, chapter: "settle", day: "Sun", timeLabel: "11:02",
    clock: "2026-10-18T11:02:00+05:30", persona: "p-suresh", focus: "console",
    title: "Instant ₹5,040 labour pay by UPI",
    cue: "Shop Owner (Left): Tap Pay ₹5,040.00 by UPI (simulated in this demo).",
    line: "Once both approve, a ready UPI link opens so Rafiq gets paid immediately instead of waiting weeks. Simulated here — no real money moves.",
  },
  {
    autoNext: true, id: "S10", index: 9, chapter: "proof", day: "Sun", timeLabel: "11:10",
    clock: "2026-10-18T11:10:00+05:30", persona: "p-rafiq", focus: "phone",
    title: "Free bonus: Rafiq shares his Work Passport",
    cue: "Karigar's Phone (Right): Tap Share and confirm sharing with Meera for 7 days.",
    line: "Here is what no ERP gives him: everyday normal khata entries automatically build Rafiq's free Work Passport — 194 g handled, 93% on time — ready for 5% PM Vishwakarma loans.",
  },
  {
    id: "S11", index: 10, chapter: "proof", day: "Sun", timeLabel: "11:12",
    clock: "2026-10-18T11:12:00+05:30", persona: "p-meera", focus: "console",
    title: "Co-op bank verifies proof in 1 click",
    cue: "Co-op Bank View (Left): Tap Verify signature.",
    line: "Meera at the co-op bank verifies raw work throughput in one click — zero credit score computed, zero shop designs or rates exposed, and Rafiq can revoke access anytime.",
  },
  {
    id: "S12", index: 11, chapter: "proof", day: "Sun", timeLabel: "11:15",
    clock: "2026-10-18T11:15:00+05:30", persona: "p-suresh", focus: "console",
    title: "1-click GST Rule 55 & ITC-04 draft for CA",
    cue: "Shop Owner (Left): Tap Open the draft to inspect the CA-ready PDF.",
    line: "Every week's entries export straight into Rule 55 delivery challans and Form GST ITC-04 drafts for Suresh's CA — saving hours of manual bookkeeping.",
  },
  {
    id: "S13", index: 12, chapter: "proof", day: "Sun", timeLabel: "11:16",
    clock: "2026-10-18T11:16:00+05:30", persona: "p-suresh", focus: "console",
    title: "Under the hood: why both sides trust it",
    cue: "Shop Owner (Left): Tap Verify the chain, then Tamper to test 1-byte tamper detection.",
    line: "Simple gold khata on the surface, tamper-evident underneath: change even 1 milligram in the database and verification catches it immediately — no blockchain needed.",
  },
] as const;

export const S01_JITTER_MG: readonly number[] = [
  40130, 39960, 40020, 39990, 40000, 40000, 40000,
] as const;

export const S03_READBACK = {
  lang: "bn" as const,
  text: "অর্ডার চোদ্দো। চল্লিশ দশমিক শূন্য শূন্য শূন্য গ্রাম সোনা, বাইশ ক্যারেট, জমা হলো। ঘাটতির সীমা দুই দশমিক পাঁচ শতাংশ, মানে এক গ্রাম।",
  en: "Order 14. 40.000 grams of gold, 22 carat, received. Wastage limit 2.5 percent, that is 1 gram.",
  audio: "S03_readback_bn.mp3",
};

export const S04_VOICE_NOTE = {
  lang: "bn" as const,
  transcript:
    "চোদ্দো নম্বর অর্ডার জমা দিলাম। বালা আটত্রিশ দশমিক এক দুই শূন্য গ্রাম, স্ক্র্যাপ শূন্য দশমিক পাঁচ। ঝালাইয়ের জোড় ফেটে গেছিল, আবার করেছি।",
  en: "Handing in order number 14. Bangles 38.120 grams, scrap 0.5. The solder joint cracked, I redid it.",
  audio: "S04_return_note_bn.webm",
};

export const S06_FLAG_READBACK = {
  text: "অর্ডার চোদ্দো: ঠিক করা আড়াই শতাংশের চেয়ে শূন্য দশমিক তিন আট শূন্য গ্রাম বেশি ঘাটতি।",
  en: "Order 14: 0.380 g more wastage than the agreed 2.5%.",
};

export const S06_VOICE_NOTE = {
  lang: "bn" as const,
  transcript:
    "ঝালাইয়ের জোড় ফেটে গেছিল, পুরো জোড় আবার করতে হয়েছে। ওতে সোনা গেছে, আমি পুরোটা দেব না।",
  en: "The solder joint cracked, I had to redo the whole joint. Gold went in that, I won't pay all of it.",
  audio: "S06_dispute_bn.webm",
};

export const S07_PROPOSAL = {
  text: "সুরেশ প্রস্তাব দিয়েছেন: শূন্য দশমিক এক তিন শূন্য গ্রাম মেরামতের ঘাটতি হিসেবে মানা হবে। বাকি শূন্য দশমিক দুই পাঁচ শূন্য গ্রাম আপনার খাতায় থাকবে।",
  en: "Suresh proposes: 0.130 g accepted as rework wastage. The remaining 0.250 g stays on your account.",
};

export function getStepByIndex(index: number): StoryStepDef {
  const clamped = Math.max(0, Math.min(STORY_STEPS.length - 1, index));
  return STORY_STEPS[clamped] ?? STORY_STEPS[0]!;
}

export function getStepById(id: string): StoryStepDef {
  return STORY_STEPS.find((s) => s.id === id) ?? STORY_STEPS[0]!;
}

/** DEMO_SPEC §6: 1–9, 0 (=S10), - (=S11), = (=S12), \ (=S13). */
export function mapKeyToStepIndex(key: string): number | null {
  const map: Record<string, number> = {
    "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "8": 7, "9": 8,
    "0": 9, "-": 10, "=": 11, "\\": 12,
  };
  return key in map ? map[key]! : null;
}
