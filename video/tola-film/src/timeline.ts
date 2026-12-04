import { FPS } from "./theme";
import lines from "./vo-lines.json";
import voiceover from "./voiceover.json";
import words from "./words.json";

export type VoId = keyof typeof voiceover;

/**
 * Single measured timeline table driving picture, multi-voice dialogue, music ducking, SFX, and QA stills.
 * Scene lengths derive strictly from ffprobe-measured VO clips in src/voiceover.json.
 */
const SCENES: { id: string; vo?: VoId; dialog?: VoId[]; hold?: number; lead?: number; tail: number }[] = [
  { id: "title", hold: 3.6, tail: 0 },
  { id: "problem", vo: "problem", lead: 0.6, tail: 1.1 },
  { id: "counter", vo: "counter", lead: 0.6, tail: 1.2 },
  { id: "cosign", dialog: ["cosign_intro", "rafiq_readback_bn", "cosign_seal"], lead: 0.6, tail: 1.3 },
  { id: "reconcile", dialog: ["reconcile_en", "rafiq_dispute_bn", "suresh_en"], lead: 0.6, tail: 1.3 },
  { id: "passport", vo: "passport", lead: 0.6, tail: 1.2 },
  { id: "polyglot", vo: "polyglot", lead: 0.6, tail: 1.2 },
  { id: "outro", vo: "outro", lead: 0.8, tail: 2.6 },
];

export type SceneId = (typeof SCENES)[number]["id"];

export const VO_LEAD = 18;
export const TRANSITION = 16;
const TURN_GAP = 12;

export const TIMELINE = (() => {
  let cursor = 0;
  return SCENES.map(({ id, vo, dialog, hold, lead, tail }) => {
    const clips = dialog ?? (vo ? [vo] : []);
    const leadF = clips.length ? (lead ? Math.round(lead * FPS) : VO_LEAD) : 0;
    const start = cursor;
    let t = leadF;
    const turns = clips.map((v) => {
      const len = Math.ceil(voiceover[v] * FPS);
      const turn = { vo: v, from: t, to: t + len };
      t += len + TURN_GAP;
      return turn;
    });
    const voFrames = turns.length ? turns[turns.length - 1].to - leadF : 0;
    const duration = clips.length
      ? leadF + voFrames + Math.ceil(tail * FPS) + TRANSITION
      : Math.ceil((hold ?? 0) * FPS) + TRANSITION;
    cursor += duration - TRANSITION;
    return {
      id,
      vo: vo ?? clips[0],
      turns,
      duration,
      start,
      lead: leadF,
      voStart: start + leadF,
      voEnd: start + leadF + voFrames,
    };
  });
})();

export const TOTAL_FRAMES = TIMELINE.reduce((s, x) => s + x.duration, 0) - TRANSITION * (TIMELINE.length - 1);
export const scene = (id: SceneId) => TIMELINE.find((s) => s.id === id)!;

const SPOKEN = Object.fromEntries(lines.map((l) => [l.id, l.spoken])) as Record<string, string>;
const WORDS = words as unknown as Record<string, [string, number][]>;

/**
 * Frames from the start of a VO clip to where `fragment` is spoken.
 * Uses Whisper word timestamps (src/words.json) when matched; falls back cleanly to character-position ratio.
 */
export const cue = (vo: VoId, fragment: string, n = 0): number => {
  const list = WORDS[vo];
  if (list?.length) {
    const cleanFrag = fragment.toLowerCase().replace(/[^a-z0-9]/g, "");
    const hits = list.filter(([w]) => w.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(cleanFrag));
    if (hits[n]) return Math.round(hits[n][1] * FPS);
  }
  const text = SPOKEN[vo] ?? "";
  let i = -1;
  for (let k = 0; k <= n; k++) i = text.toLowerCase().indexOf(fragment.toLowerCase(), i + 1);
  if (i < 0) throw new Error(`cue: "${fragment}"#${n} not found in VO "${vo}"`);
  return Math.round((i / Math.max(1, text.length)) * voiceover[vo] * FPS);
};

export type SceneProps = { duration: number; lead: number };
