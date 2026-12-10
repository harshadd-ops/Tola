"use client";

import { useEffect } from "react";
import { useSessionStore } from "@/stores/session";

/** Applies the saved theme, persona, and pinned/cookie locale on the client without clobbering user choice. */
export function Boot() {
  const hydrate = useSessionStore((s) => s.hydrateFromStorage);
  const locale = useSessionStore((s) => s.locale);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  return null;
}
