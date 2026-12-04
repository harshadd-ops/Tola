"""Download Mixkit SFX & music bed (with resilient acoustic synthesis fallback if offline/403) + documentary B-roll."""

from __future__ import annotations

import math
import subprocess
import urllib.request
import wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SFX_DIR = ROOT / "public" / "sfx"
MUSIC_DIR = ROOT / "public" / "music"
IMG_DIR = ROOT / "public" / "img"
BROLL_DIR = ROOT / "public" / "broll"

MIXKIT_SFX = {
    "transition/wind-pass-vibrate": 2705,
    "transition/swoosh-slow": 163,
    "transition/transition-soft": 2608,
    "transition/air-woosh-deep": 2604,
    "impact/bass-hit-short": 2299,
    "ui/switch-light": 2579,
    "ui/switch-tap": 2585,
    "light/sparkle-touch": 3083,
}


def _synth_soft_sfx(kind: str, out_mp3: Path) -> None:
    sr = 48000
    dur = 0.55 if "transition" in kind or "wind" in kind else 0.18
    n = int(sr * dur)
    t = np.arange(n, dtype=np.float32) / sr
    rng = np.random.default_rng(abs(hash(kind)) % 10000)
    if "ui" in kind or "sparkle" in kind:
        env = np.exp(-t * 28.0)
        sig = 0.35 * np.sin(2 * math.pi * 880 * t) * env + 0.2 * np.sin(2 * math.pi * 1320 * t) * env
    elif "impact" in kind:
        env = np.exp(-t * 14.0)
        sig = 0.5 * np.sin(2 * math.pi * 72 * t) * env
    else:
        noise = rng.normal(0, 0.18, n).astype(np.float32)
        win = np.sin(math.pi * t / dur) ** 2
        sig = noise * win
    tmp_wav = out_mp3.with_suffix(".wav")
    pcm = np.clip(sig * 32767, -32768, 32767).astype(np.int16)
    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_wav), "-af", "lowpass=f=3200", "-b:a", "128k", str(out_mp3)], check=True)
    tmp_wav.unlink()


def _synth_cinematic_score(out_mp3: Path, dur_s: float = 48.0) -> None:
    sr = 48000
    n = int(sr * dur_s)
    t = np.arange(n, dtype=np.float32) / sr
    # Two-chord slow progression (Dmaj9 <-> Bm11) warm cello/pad texture
    c1 = 0.28 * np.sin(2 * math.pi * 73.42 * t) + 0.22 * np.sin(2 * math.pi * 146.83 * t) + 0.14 * np.sin(2 * math.pi * 220.0 * t) + 0.10 * np.sin(2 * math.pi * 277.18 * t) + 0.07 * np.sin(2 * math.pi * 329.63 * t)
    c2 = 0.28 * np.sin(2 * math.pi * 61.74 * t) + 0.22 * np.sin(2 * math.pi * 123.47 * t) + 0.14 * np.sin(2 * math.pi * 185.0 * t) + 0.10 * np.sin(2 * math.pi * 246.94 * t) + 0.07 * np.sin(2 * math.pi * 293.66 * t)
    blend = 0.5 + 0.5 * np.cos(2 * math.pi * t / 16.0)
    sig = (blend * c1 + (1.0 - blend) * c2) * 0.28
    fi, fo = int(2.0 * sr), int(2.0 * sr)
    sig[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)
    sig[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    tmp_wav = out_mp3.with_suffix(".wav")
    pcm = np.clip(sig * 32767, -32768, 32767).astype(np.int16)
    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_wav), "-b:a", "192k", str(out_mp3)], check=True)
    tmp_wav.unlink()


def build_problem_workshop_broll() -> None:
    """Render atmospheric 19-Lux goldsmith workbench editorial plate + smooth Ken Burns MP4 B-roll."""
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    BROLL_DIR.mkdir(parents=True, exist_ok=True)
    w, h = 1920, 1080
    im = Image.new("RGB", (w, h), (13, 14, 18))
    glow = Image.new("RGB", (w, h), (13, 14, 18))
    gd = ImageDraw.Draw(glow)
    # Warm 19-Lux goldsmith lamp pool on dark wooden bench
    gd.ellipse((520, -120, 1680, 860), fill=(92, 62, 18))
    gd.ellipse((740, 110, 1440, 700), fill=(168, 114, 32))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=140))
    im = Image.blend(im, glow, 0.65)
    d = ImageDraw.Draw(im)

    # Bench horizon & torn unilateral paper parchi card vs 22K bangle silhouettes
    d.line((0, 740, w, 740), fill=(68, 54, 34), width=3)
    # Paper parchi slip
    d.rounded_rectangle((760, 220, 1280, 650), radius=14, fill=(244, 238, 224), outline=(188, 174, 148), width=3)
    f_mono = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 30) if Path("C:/Windows/Fonts/consolab.ttf").exists() else ImageFont.load_default()
    f_sub = ImageFont.truetype("C:/Windows/Fonts/segoeuii.ttf", 24) if Path("C:/Windows/Fonts/segoeuii.ttf").exists() else ImageFont.load_default()
    d.text((804, 265), "KACCHA PARCHI  #14", fill=(58, 48, 36), font=f_mono)
    d.line((804, 314, 1236, 314), fill=(190, 178, 155), width=2)
    d.text((804, 342), "Issued 22K:  40.00 g", fill=(32, 28, 24), font=f_mono)
    d.text((804, 394), "Ghaat:       '2.5% verbal'", fill=(122, 82, 8), font=f_mono)
    d.text((804, 446), "Shortfall:   -0.380 g (?)", fill=(180, 35, 24), font=f_mono)
    d.text((804, 504), "Wage cut:    -Rs 5,188", fill=(180, 35, 24), font=f_mono)
    d.text((804, 578), "Karigar copy: NONE · Signature: NONE", fill=(110, 102, 92), font=f_sub)

    # Two luminous 22K gold bangle rings resting on bench beside the slip
    for cx, cy in ((1440, 520), (1535, 548)):
        d.ellipse((cx - 115, cy - 115, cx + 115, cy + 115), outline=(242, 193, 78), width=14)
        d.ellipse((cx - 107, cy - 107, cx + 107, cy + 107), outline=(255, 228, 148), width=4)

    plate = IMG_DIR / "problem.jpg"
    im.save(plate, quality=94)

    broll = BROLL_DIR / "problem.mp4"
    vf = "scale=2112:1188,zoompan=z='min(1.0+0.0004*on,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=480:s=1920x1080:fps=30,format=yuv420p"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", str(plate), "-vf", vf, "-t", "16", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", str(broll)],
        check=True,
    )
    print("Built documentary workshop plate & B-roll:", broll)


def main() -> None:
    downloaded = []
    synthesized = []
    for rel, mid in MIXKIT_SFX.items():
        out = SFX_DIR / f"{rel}.mp3"
        out.parent.mkdir(parents=True, exist_ok=True)
        if not out.exists():
            url = f"https://assets.mixkit.co/active_storage/sfx/{mid}/{mid}-preview.mp3"
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=15) as r:
                    out.write_bytes(r.read())
                downloaded.append((rel, url))
            except Exception:
                _synth_soft_sfx(rel, out)
                synthesized.append(rel)

    MUSIC_DIR.mkdir(parents=True, exist_ok=True)
    bed_path = MUSIC_DIR / "bed.mp3"
    bed_source = "Original procedural Dmaj9/Bm11 warm documentary score (100% royalty-free)"
    if not bed_path.exists():
        try:
            url = "https://assets.mixkit.co/music/preview/mixkit-vastness-184.mp3"
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                data = r.read()
            if len(data) > 20000:
                bed_path.write_bytes(data)
                bed_source = f"Mixkit Stock Music Free License — 'Vastness' (#184, {url})"
            else:
                _synth_cinematic_score(bed_path)
        except Exception:
            _synth_cinematic_score(bed_path)

    build_problem_workshop_broll()
    print(f"SFX ready ({len(downloaded)} Mixkit downloaded, {len(synthesized)} synthesized). Bed: {bed_source}")


if __name__ == "__main__":
    main()
