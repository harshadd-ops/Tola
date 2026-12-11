import { create } from "zustand";
import { STORY_STEPS, getStepByIndex } from "@/features/story/steps";

export type PhoneLang = "hi" | "en" | "kn";

export interface PhoneLangOption {
  code: PhoneLang;
  nativeLabel: string;
  shortLabel: string;
  englishName: string;
  bcp47: string;
  karigarName: string;
}

export const PHONE_LANG_OPTIONS: readonly PhoneLangOption[] = [
  {
    code: "hi",
    nativeLabel: "हिंदी",
    shortLabel: "हिंदी",
    englishName: "Hindi",
    bcp47: "hi-IN",
    karigarName: "रफ़ीक़ शेख",
  },
  {
    code: "en",
    nativeLabel: "English",
    shortLabel: "EN",
    englishName: "English",
    bcp47: "en-IN",
    karigarName: "Rafiq Sheikh",
  },
  {
    code: "kn",
    nativeLabel: "ಕನ್ನಡ",
    shortLabel: "ಕನ್ನಡ",
    englishName: "Kannada",
    bcp47: "kn-IN",
    karigarName: "ರಫೀಕ್ ಶೇಖ್",
  },
] as const;

export function getPhoneLangOption(lang: PhoneLang): PhoneLangOption {
  return PHONE_LANG_OPTIONS.find((o) => o.code === lang) ?? PHONE_LANG_OPTIONS[0]!;
}

/**
 * The stage pointer: which beat of the week the presenter is on.
 * What has actually happened lives on the server (`GET /v1/demo/state`); this store only says
 * where we are looking. Persisted so a crashed tab reloads onto the same beat (DEMO_SPEC §9).
 */
const STORAGE_KEY = "tola-stage-step";
const PHONE_LANG_STORAGE_KEY = "tola-phone-lang";

export interface StoryStore {
  stepIndex: number;
  phoneLang: PhoneLang;
  setPhoneLang: (lang: PhoneLang) => void;
  showLine: boolean;
  showRealVsMocked: boolean;
  showClosing: boolean;
  setShowClosing: (open: boolean) => void;
  /** The server has been lined up with the beat on screen (initial sync done). */
  ready: boolean;
  /** A jump or Next is in flight; auto-advance waits. */
  busy: boolean;
  setReady: (ready: boolean) => void;
  setBusy: (busy: boolean) => void;
  setStepIndex: (index: number) => void;
  next: () => void;
  prev: () => void;
  toggleLine: () => void;
  setShowRealVsMocked: (open: boolean) => void;
  hydrate: () => void;
}

function persist(stepIndex: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(stepIndex));
  } catch {
    // storage can be blocked; the stage still works
  }
}

function persistPhoneLang(lang: PhoneLang) {
  try {
    window.localStorage.setItem(PHONE_LANG_STORAGE_KEY, lang);
  } catch {
    // storage can be blocked; the stage still works
  }
}

function isPhoneLang(raw: string | null): raw is PhoneLang {
  return raw === "hi" || raw === "en" || raw === "kn";
}

export const useStoryStore = create<StoryStore>((set, get) => ({
  stepIndex: 0,
  phoneLang: "hi",
  setPhoneLang: (phoneLang) => {
    persistPhoneLang(phoneLang);
    set({ phoneLang });
  },
  showLine: false,
  showRealVsMocked: false,
  showClosing: false,
  setShowClosing: (showClosing) => set({ showClosing }),
  ready: false,
  busy: false,
  setReady: (ready) => set({ ready }),
  setBusy: (busy) => set({ busy }),
  setStepIndex: (index) => {
    const step = getStepByIndex(index);
    persist(step.index);
    set({ stepIndex: step.index });
  },
  next: () => get().setStepIndex(Math.min(STORY_STEPS.length - 1, get().stepIndex + 1)),
  prev: () => get().setStepIndex(Math.max(0, get().stepIndex - 1)),
  toggleLine: () => set({ showLine: !get().showLine }),
  setShowRealVsMocked: (showRealVsMocked) => set({ showRealVsMocked }),
  hydrate: () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null && /^\d+$/.test(raw)) set({ stepIndex: getStepByIndex(Number(raw)).index });
      const storedLang = window.localStorage.getItem(PHONE_LANG_STORAGE_KEY);
      if (isPhoneLang(storedLang)) set({ phoneLang: storedLang });
    } catch {
      // ignore
    }
  },
}));
