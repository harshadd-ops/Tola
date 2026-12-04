import { Audio } from "@remotion/media";
import { interpolate, Sequence, staticFile } from "remotion";
import { cue, scene, TIMELINE, TOTAL_FRAMES, type SceneId, type VoId } from "./timeline";

// Voice sits ~10.6 dB above the ducked documentary pad.
const BED = 0.34;
const DUCK = 0.10;
const RAMP = 8;
const OUTPUT_AUDIO_OFFSET_F = 2;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Sfx = {
  scene: SceneId;
  f: number | { vo: VoId; word: string; nth?: number };
  src: string;
  volume: number;
  len?: number;
  note: string;
};

const SFX: Sfx[] = [
  { scene: "title", f: 14, src: "transition/wind-pass-vibrate", volume: 0.20, len: 100, note: "warm prism reveal" },
  { scene: "problem", f: { vo: "problem", word: "dispute" }, src: "impact/bass-hit-short", volume: 0.24, note: "380mg dispute impact" },
  { scene: "counter", f: { vo: "counter", word: "locks" }, src: "ui/switch-light", volume: 0.24, note: "ZPLP-1 scale lock click" },
  { scene: "counter", f: { vo: "counter", word: "Rule" }, src: "light/sparkle-touch", volume: 0.20, note: "QR Rule 55 pass minted" },
  { scene: "cosign", f: { vo: "cosign_seal", word: "sealing" }, src: "ui/switch-tap", volume: 0.25, note: "Dual Ed25519 signature seal" },
  { scene: "reconcile", f: { vo: "reconcile_en", word: "flags" }, src: "ui/switch-light", volume: 0.22, note: "+380mg variance flag" },
  { scene: "passport", f: { vo: "passport", word: "Passport" }, src: "light/sparkle-touch", volume: 0.22, note: "Tier-A Work Passport verified" },
  { scene: "outro", f: 6, src: "transition/air-woosh-deep", volume: 0.22, len: 80, note: "outro emblem lift" },
];

const TRANSITION_SWOOSH = ["transition/swoosh-slow", "transition/transition-soft"];

const duck = (f: number) => {
  let open = 1;
  for (const s of TIMELINE) {
    if (s.turns.length) {
      open = Math.min(open, interpolate(f, [s.voStart - RAMP, s.voStart, s.voEnd, s.voEnd + RAMP], [1, 0, 0, 1], clamp));
    }
  }
  return DUCK + (BED - DUCK) * open;
};

const BEDS = [{ src: "music/bed.mp3", from: 0, to: TOTAL_FRAMES, gain: 1, fadeIn: 30, fadeOut: 60 }];

const at = (frame: number) => Math.max(0, Math.round(frame - OUTPUT_AUDIO_OFFSET_F));

const sfxFrame = (s: Sfx) => {
  const sc = scene(s.scene);
  const ref = s.f;
  if (typeof ref === "number") return sc.start + ref;
  const turn = sc.turns.find((t) => t.vo === ref.vo) ?? sc.turns[0];
  const turnStart = turn ? sc.start + turn.from : sc.voStart;
  return turnStart + cue(ref.vo, ref.word, ref.nth ?? 0);
};

export const Soundtrack: React.FC<{ bgm: boolean }> = ({ bgm }) => (
  <>
    {TIMELINE.flatMap((s) =>
      s.turns.map((t) => (
        <Sequence key={`vo-${t.vo}`} from={s.start + t.from} durationInFrames={t.to - t.from + 15} layout="none" name={`VO ${t.vo}`}>
          <Audio src={staticFile(`vo/${t.vo}.wav`)} />
        </Sequence>
      )),
    )}
    {SFX.map((s, i) => (
      <Sequence key={i} from={at(sfxFrame(s))} durationInFrames={s.len ?? 45} layout="none" name={s.note}>
        <Audio src={staticFile(`sfx/${s.src}.mp3`)} volume={s.volume} />
      </Sequence>
    ))}
    {TIMELINE.slice(1).map((s, i) => (
      <Sequence key={`cut-${s.id}`} from={at(s.start - 8)} durationInFrames={40} layout="none" name={`cut into ${s.id}`}>
        <Audio src={staticFile(`sfx/${TRANSITION_SWOOSH[i % 2]}.mp3`)} volume={0.09} />
      </Sequence>
    ))}
    {bgm &&
      BEDS.map((b) => (
        <Sequence key={b.src} from={b.from} durationInFrames={b.to - b.from} layout="none" name={b.src}>
          <Audio
            src={staticFile(b.src)}
            loop
            volume={(f) =>
              b.gain *
              duck(b.from + f) *
              interpolate(f, [0, b.fadeIn, b.to - b.from - b.fadeOut, b.to - b.from], [0, 1, 1, 0], clamp)
            }
          />
        </Sequence>
      ))}
  </>
);
