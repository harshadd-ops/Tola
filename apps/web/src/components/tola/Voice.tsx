"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, RotateCcw, Volume2 } from "lucide-react";
import { NeoButton, VelvetCard } from "@/components/ui";
import { storyApi } from "@/lib/story";

type Phase = "idle" | "playing" | "done";

function Wave({ active, tone = "gold" }: { active: boolean; tone?: "gold" | "paccha" | "ink" }) {
  const colorClass =
    tone === "ink"
      ? "text-current"
      : tone === "paccha"
        ? "text-[var(--paccha-text)]"
        : "text-[var(--tola-gold-ink)]";
  return (
    <span className={`inline-flex h-5 items-center gap-[3px] ${colorClass}`} aria-hidden="true">
      {[0.45, 0.9, 0.6, 1, 0.52, 0.82, 0.42].map((h, i) => (
        <span
          key={i}
          className={active ? "wave-bar" : "w-[3px] rounded-sm bg-current opacity-35"}
          data-paused={active ? undefined : "true"}
          style={{ height: `${h * 20}px`, animationDelay: `${i * 90}ms` }}
        />
      ))}
    </span>
  );
}

import type { PhoneLang } from "@/stores/story";

const READBACK_LABELS: Record<
  PhoneLang,
  { listen: string; listening: string; replay: string; bcp47: string; voiceLabel: string }
> = {
  hi: {
    listen: "सुनें",
    listening: "बोल रहा है",
    replay: "फिर से",
    bcp47: "hi-IN",
    voiceLabel: "Hindi voice read-back",
  },
  en: {
    listen: "Listen",
    listening: "Listening…",
    replay: "Replay",
    bcp47: "en-IN",
    voiceLabel: "English voice read-back",
  },
  kn: {
    listen: "ಕೇಳಿ",
    listening: "ಹೇಳುತ್ತಿದೆ",
    replay: "ಮತ್ತೆ",
    bcp47: "kn-IN",
    voiceLabel: "Kannada voice read-back",
  },
};

/**
 * Plays speech in the active phone language (or cached clip if available) while lighting up words
 * in sync so captions always carry the meaning (DEMO_SPEC §9).
 */
function usePlayback(
  audioFile: string,
  text: string,
  lang: PhoneLang,
  words: number,
  audioReady: boolean,
  onEnded?: () => void,
) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [spoken, setSpoken] = useState(0);
  const [captionsOnly, setCaptionsOnly] = useState(false);
  const [usingSynth, setUsingSynth] = useState(false);
  const timer = useRef<number | null>(null);
  const fallbackTimer = useRef<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (timer.current) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
    if (fallbackTimer.current) {
      window.clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
    audio.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancellation errors
      }
    }
  }, []);
  useEffect(() => stop, [stop]);

  // Reset cleanly when language changes while idle/done/playing
  useEffect(() => {
    stop();
    setPhase("idle");
    setSpoken(0);
    setUsingSynth(false);
  }, [lang, text, stop]);

  const finish = useCallback(() => {
    stop();
    setSpoken(words);
    setPhase("done");
    onEnded?.();
  }, [onEnded, stop, words]);

  const runCaptions = useCallback(
    (msPerWord: number) => {
      let i = 0;
      timer.current = window.setInterval(() => {
        i += 1;
        setSpoken(i);
        if (i >= words) finish();
      }, msPerWord);
    },
    [finish, words],
  );

  const playWithSpeechSynth = useCallback(() => {
    let spoke = false;
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance !== "undefined"
    ) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = READBACK_LABELS[lang].bcp47;
        utter.rate = 0.96;
        window.speechSynthesis.speak(utter);
        spoke = true;
      } catch {
        spoke = false;
      }
    }
    setUsingSynth(spoke);
    setCaptionsOnly(!spoke);
    runCaptions(260);
  }, [lang, runCaptions, text]);

  const play = useCallback(() => {
    stop();
    setSpoken(0);
    setPhase("playing");
    if (!audioReady || !audioFile) {
      playWithSpeechSynth();
      return;
    }
    let started = false;
    let fellBack = false;
    const fallBack = () => {
      if (started || fellBack) return;
      fellBack = true;
      audio.current?.pause();
      playWithSpeechSynth();
    };
    const el = new Audio(storyApi.audioUrl(audioFile));
    audio.current = el;
    el.onplaying = () => {
      started = true;
      if (fallbackTimer.current) {
        window.clearTimeout(fallbackTimer.current);
        fallbackTimer.current = null;
      }
      setUsingSynth(false);
      setCaptionsOnly(false);
      const ms = Number.isFinite(el.duration) && el.duration > 0 ? (el.duration * 1000) / words : 260;
      runCaptions(ms);
    };
    el.onended = finish;
    el.onerror = fallBack;
    el.play().catch(fallBack);
    fallbackTimer.current = window.setTimeout(fallBack, 900);
  }, [audioFile, audioReady, finish, playWithSpeechSynth, runCaptions, stop, words]);

  return { phase, spoken, captionsOnly, usingSynth, play };
}

export function ReadbackPlayer({
  text,
  en,
  audioFile,
  audioReady,
  audioLabel = "Cached audio",
  lang = "hi",
  onEnded,
  cue = false,
}: {
  text: string;
  en: string;
  audioFile: string;
  /** False while the seed only has placeholder clips: captions/speech synthesis carry the meaning. */
  audioReady: boolean;
  /** Where the clip came from, said plainly (see `audioSourceLabel`). */
  audioLabel?: string;
  lang?: PhoneLang;
  onEnded?: () => void;
  cue?: boolean;
}) {
  const displayText = lang === "en" ? en : text;
  const words = displayText.split(" ");
  const { phase, spoken, captionsOnly, usingSynth, play } = usePlayback(
    audioFile,
    displayText,
    lang,
    words.length,
    audioReady,
    onEnded,
  );
  const isIdle = phase === "idle";
  const isPlaying = phase === "playing";
  const lbl = READBACK_LABELS[lang];

  return (
    <VelvetCard
      variant="raised"
      padding="sm"
      className="rounded-[14px] border-[var(--gold-hairline)]"
      data-testid="readback"
    >
      <div className="flex items-center justify-between gap-3">
        <NeoButton
          size="sm"
          variant={isIdle ? "gold" : "ghost"}
          onClick={play}
          className={cue && isIdle ? "cue" : ""}
          iconLeft={
            isIdle ? (
              <Volume2 size={15} strokeWidth={1.75} />
            ) : (
              <RotateCcw size={14} strokeWidth={1.75} />
            )
          }
          data-testid="readback-play"
        >
          <span className="inline-grid text-left">
            <span
              className={`col-start-1 row-start-1 inline-flex items-center ${isIdle ? "visible" : "invisible"}`}
              aria-hidden={!isIdle || undefined}
            >
              <span lang={lang}>{lbl.listen}</span>
              {lang !== "en" && <span className="ml-1 font-normal opacity-80">· Listen</span>}
            </span>
            <span
              className={`col-start-1 row-start-1 inline-flex items-center ${isPlaying ? "visible" : "invisible"}`}
              aria-hidden={!isPlaying || undefined}
            >
              <span lang={lang}>{lbl.listening}</span>
              {lang !== "en" && <span className="ml-1 font-normal opacity-80">· Listening…</span>}
            </span>
            <span
              className={`col-start-1 row-start-1 inline-flex items-center ${phase === "done" ? "visible" : "invisible"}`}
              aria-hidden={phase !== "done" || undefined}
            >
              <span lang={lang}>{lbl.replay}</span>
              {lang !== "en" && <span className="ml-1 font-normal opacity-80">· Replay</span>}
            </span>
          </span>
        </NeoButton>
        <Wave active={isPlaying} tone={isPlaying ? "paccha" : "gold"} />
      </div>
      <p lang={lang} className="mt-3 text-[0.9375rem] leading-relaxed font-medium text-[var(--fg)]">
        {words.map((w, i) => (
          <span
            key={i}
            className={
              i < spoken || isIdle
                ? "text-[var(--fg)] transition-colors duration-150"
                : "text-[var(--ink-3)] opacity-55 transition-colors duration-150"
            }
          >
            {w}{" "}
          </span>
        ))}
      </p>
      {lang !== "en" && (
        <p className="mt-2 text-xs leading-relaxed text-[var(--ink-3)]">{en}</p>
      )}
      <p className="mt-2.5 font-mono text-[10px] tracking-[0.08em] text-[var(--tola-gold-ink)] uppercase">
        {usingSynth
          ? `${lbl.voiceLabel} · live captions`
          : captionsOnly || !audioReady
            ? `${lbl.voiceLabel} · captions shown`
            : audioLabel}
      </p>
    </VelvetCard>
  );
}

/** Plain-language label for seed/audio/SOURCE, shown under every read-back. */
export function audioSourceLabel(source: string | undefined): string {
  if (source === "sarvam-bulbul") return "Sarvam Bulbul · voice read-back";
  if (source === "gemini-tts") return "Synthetic voice · cached audio";
  return "Voice read-back · captions";
}

/**
 * The karigar's mic. On stage the seeded clip plays when the presenter taps (DEMO_SPEC §3.1 S06);
 * the transcript comes from Saaras (cached).
 */
export function VoiceNoteButton({
  label,
  audioFile,
  audioReady,
  seconds = 2.2,
  onSent,
  cue = false,
  testId,
  disabled = false,
}: {
  label: string;
  audioFile: string;
  audioReady: boolean;
  seconds?: number;
  onSent: () => void;
  cue?: boolean;
  testId?: string;
  disabled?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const busyRef = useRef(false);
  const t = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(
    () => () => {
      if (t.current) window.clearTimeout(t.current);
      audioRef.current?.pause();
      busyRef.current = false;
    },
    [],
  );

  const start = () => {
    if (busyRef.current || recording || disabled) return;
    busyRef.current = true;
    setRecording(true);
    let sent = false;
    const send = () => {
      if (sent) return;
      sent = true;
      if (t.current) {
        window.clearTimeout(t.current);
        t.current = null;
      }
      busyRef.current = false;
      setRecording(false);
      onSent();
    };
    t.current = window.setTimeout(send, seconds * 1000);
    if (audioReady) {
      const el = new Audio(storyApi.audioUrl(audioFile));
      audioRef.current = el;
      el.onplaying = () => {
        if (t.current) {
          window.clearTimeout(t.current);
          t.current = null;
        }
      };
      el.onended = send;
      el.onerror = send;
      el.play().catch(send);
    }
  };

  return (
    <NeoButton
      fullWidth
      size="lg"
      variant={recording ? "paccha" : "gold"}
      onClick={start}
      disabled={disabled}
      className={`min-h-[56px] text-sm ${cue && !recording ? "cue" : ""}`}
      iconLeft={recording ? <Wave active tone="ink" /> : <Mic size={18} strokeWidth={1.75} />}
      data-testid={testId}
    >
      <span className="inline-grid text-center">
        <span className={`col-start-1 row-start-1 ${recording ? "invisible" : "visible"}`} aria-hidden={recording || undefined}>
          {label}
        </span>
        <span className={`col-start-1 row-start-1 ${recording ? "visible" : "invisible"}`} aria-hidden={!recording || undefined}>
          Listening…
        </span>
      </span>
    </NeoButton>
  );
}
