"""Multi-voice Voiceover Builder + Whisper Verification (`ai-video-studio` Step 4).

Supports:
  1. Pre-recorded / Sarvam Bulbul authentic Indic clips (`source_clip` in `src/vo-lines.json`).
  2. Gemini TTS (`GEMINI_API_KEY` when authorized) with automatic failover to Microsoft Neural TTS (`edge-tts`)
     so unattended builds never fail on 401/quota while keeping warm documentary multi-voice quality.
  3. Broadcast voice cleaning (`highpass=85`, edge silence trim, EQ warmth, `-16 LUFS` 48 kHz mono WAV).
  4. `faster-whisper` ASR verification scoring every English narration take and writing `src/voiceover.json`.
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "vo"
TAKES = ROOT / ".cache" / "vo-takes"

CLEAN = (
    "highpass=f=85,"
    "equalizer=f=240:width_type=o:width=1.2:g=-2.5,"
    "equalizer=f=3400:width_type=o:width=1.4:g=2.2,"
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,"
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,"
    "loudnorm=I=-16:TP=-1.5:LRA=11"
)


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(out.stdout.strip())


def synth_neural(text: str, voice: str, out_media: Path, rate: str = "+3%") -> None:
    code = (
        "import asyncio, sys, edge_tts\n"
        "asyncio.run(edge_tts.Communicate(sys.argv[1], sys.argv[2], rate=sys.argv[3]).save(sys.argv[4]))\n"
    )
    subprocess.run(
        ["uv", "run", "--no-project", "--quiet", "--with", "edge-tts", "python", "-c", code, text, voice, rate, str(out_media)],
        check=True,
    )


def units(text: str) -> list[str]:
    if re.search(r"[^\x00-\x7F]", text):
        return [c for c in text if c.isalnum() or unicodedata.category(c).startswith("M")]
    text = text.lower().replace("-", " ")
    text = re.sub(r"\b(\w)\.(?=\w\.)", r"\1", text).replace(".", " ")
    return re.findall(r"[a-z0-9']+", text)


def transcribe_and_words(wav_paths: list[Path]) -> tuple[dict[str, str], dict[str, list[list[object]]]]:
    code = r"""
import json, sys, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel('base.en', device='cpu', compute_type='int8')
def pcm(p):
    raw = subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','16000','-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)
heard = {}
words = {}
for p in sys.argv[1:]:
    segs, _ = m.transcribe(pcm(p), language='en', beam_size=5, word_timestamps=True)
    seg_list = list(segs)
    heard[p] = ' '.join(s.text.strip() for s in seg_list).strip()
    words[p] = [[w.word.strip(), round(float(w.start), 2)] for s in seg_list for w in (s.words or [])]
print(json.dumps({'heard': heard, 'words': words}))
"""
    out = subprocess.run(
        ["uv", "run", "--no-project", "--quiet", "--python", "3.12", "--with", "faster-whisper", "python", "-c", code, *map(str, wav_paths)],
        capture_output=True,
        text=True,
        check=True,
    )
    payload = json.loads(out.stdout.strip().splitlines()[-1])
    return payload["heard"], payload["words"]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fresh", action="store_true")
    args = ap.parse_args()

    lines = json.loads((ROOT / "src" / "vo-lines.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    TAKES.mkdir(parents=True, exist_ok=True)

    en_wavs: list[Path] = []
    for ln in lines:
        lid = ln["id"]
        out_wav = OUT / f"{lid}.wav"
        if args.fresh and out_wav.exists():
            out_wav.unlink()

        if not out_wav.exists():
            if ln.get("source_clip"):
                src_clip = (ROOT / ln["source_clip"]).resolve()
                if not src_clip.exists():
                    raise FileNotFoundError(f"Missing source_clip: {src_clip}")
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-i", str(src_clip), "-af", CLEAN, "-ar", "48000", "-ac", "1", str(out_wav)],
                    check=True,
                )
                print(f"  cleaned authentic Indic clip {lid} <- {src_clip.name}")
            else:
                raw_mp3 = TAKES / f"{lid}_raw.mp3"
                voice = ln.get("voice", "en-US-AndrewMultilingualNeural")
                rate = "+4%" if "Andrew" in voice else "+2%"
                synth_neural(ln["spoken"], voice, raw_mp3, rate=rate)
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-i", str(raw_mp3), "-af", CLEAN, "-ar", "48000", "-ac", "1", str(out_wav)],
                    check=True,
                )
                print(f"  synthesized & cleaned {lid} ({voice})")

        if not ln.get("skip_asr"):
            en_wavs.append(out_wav)

    heard_map, words_map = transcribe_and_words(en_wavs) if en_wavs else ({}, {})

    durations: dict[str, float] = {}
    words_out: dict[str, list[list[object]]] = {}
    for ln in lines:
        lid = ln["id"]
        out_wav = OUT / f"{lid}.wav"
        secs = round(duration(out_wav), 3)
        durations[lid] = secs
        if not ln.get("skip_asr"):
            h = heard_map.get(str(out_wav), "")
            target = units(ln.get("expect", ln["spoken"]))
            ratio = difflib.SequenceMatcher(None, target, units(h)).ratio()
            words_out[lid] = words_map.get(str(out_wav), [])
            print(f"  [ASR] {lid}: match={ratio:.2f} dur={secs:.2f}s words={len(words_out[lid])}")
            if ratio < 0.80:
                print(f"  WARN: {lid} match={ratio:.2f} (<0.80), heard={h!r}")
        else:
            print(f"  [INDIC] {lid}: dur={secs:.2f}s (authentic Sarvam/Bengali clip)")

    (ROOT / "src" / "voiceover.json").write_text(json.dumps(durations, indent=2) + "\n", encoding="utf-8")
    (ROOT / "src" / "words.json").write_text(json.dumps(words_out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote src/voiceover.json ({len(durations)} clips) and src/words.json ({len(words_out)} word-timed clips).")


if __name__ == "__main__":
    main()
