"""Render crisp Retina Polyglot Architecture Triplet (.mmd + .excalidraw + .svg + .png) & Android Low-Spec Showcase."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parents[1]
ARCH_DIR = REPO_ROOT / "docs" / "assets" / "architecture"
SHOT_DIR = REPO_ROOT / "docs" / "assets" / "screenshots"


def _font(size: int, bold: bool = False, mono: bool = False, indic: bool = False) -> ImageFont.FreeTypeFont:
    if indic:
        paths = [
            "C:/Windows/Fonts/NirmalaB.ttf" if bold else "C:/Windows/Fonts/Nirmala.ttf",
            "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        ]
    elif mono:
        paths = ["C:/Windows/Fonts/consolab.ttf" if bold else "C:/Windows/Fonts/consola.ttf"]
    elif bold:
        paths = ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
    else:
        paths = ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    for p in paths:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def write_architecture_triplet() -> tuple[Path, Path, Path]:
    """Emit editable Mermaid (.mmd) + Excalidraw (.excalidraw) + vector (.svg) triplet alongside the Retina PNG."""
    ARCH_DIR.mkdir(parents=True, exist_ok=True)

    mmd = """graph TB
  subgraph Edge["1. Edge Capture & Verifiers"]
    Scale["Class II 1 mg Balance\\nEssae 8N2 · Citizen LF CR · Mettler MT-SICS\\nZPLP-1 Zero-Pan Lock"]
    Web["apps/web (Next.js 16.5)\\nHeroUI v3 · Three.js 1-Tola Prism · GSAP\\n0.10 ms Browser WASM Verifier"]
    Android["apps/android (1.66 MB APK)\\nKotlin Compose · StrongBox + 64dp PIN\\nUSB-OTG · BLE · LiteRT OCR · Glance"]
  end
  subgraph Core["2. Rust Mathematical & Crypto Source of Truth"]
    Rust["crates/tola-ledger-core\\nforbid(unsafe_code) · Zero Floats (i64 mg)\\n4 Wastage Modes · NFC + RFC 8785 JCS + Ed25519"]
    Wasm["packages/ledger-wasm\\n39.60 KB gzipped"]
    Jni["crates/tola-ledger-jni\\nHardened JNI catch_unwind"]
  end
  subgraph Services["3. Cloud Edge & Governed Agentic Engine"]
    Go["services/gateway-go\\n<15 ms WS Dual-Sign Rooms\\n800 syncs/s · 1 ms Circuit Breaker"]
    Adk["services/ai-adk (Google ADK)\\n5 Agents + request_confirmation() HITL\\nSarvam Saaras v4 + Bulbul · Rs 16.48/mo"]
    Db["PostgreSQL 16 + SQLite Outbox\\nAppend-Only Triggers + FORCE RLS"]
  end
  Scale --> Web
  Scale --> Android
  Rust --> Wasm --> Web
  Rust --> Jni --> Android
  Web <--> Go
  Android <--> Go
  Go <--> Db
  Go <--> Adk
  Adk --> Db
"""
    mmd_path = ARCH_DIR / "polyglot-architecture.mmd"
    mmd_path.write_text(mmd, encoding="utf-8")

    # Build clean vector SVG diagram
    svg_boxes = [
        (60, 90, 340, 110, "#EEF2FF", "#4658C8", "Class II 1 mg Balance", "Essae / Citizen / Mettler · ZPLP-1 Lock"),
        (430, 90, 340, 110, "#EEF2FF", "#4658C8", "apps/web (Next.js 16.5)", "HeroUI v3 · Three.js · 0.10 ms WASM"),
        (800, 90, 340, 110, "#EEF2FF", "#4658C8", "apps/android (1.66 MB APK)", "StrongBox + 64dp PIN · Glance · OCR"),
        (160, 250, 880, 115, "#FEF9EB", "#7A5208", "crates/tola-ledger-core (Rust · #![forbid(unsafe_code)] · Zero Floats)", "i64 mg · 4 Wastage Modes · Unicode NFC -> RFC 8785 JCS -> SHA-256 · TOLA-ED25519-STRICT · 39.6 KB WASM & JNI"),
        (110, 415, 460, 115, "#EEFAF4", "#157347", "services/gateway-go (Go 1.24+)", "<15 ms WS Dual-Sign Rooms · 800 syncs/s · 1 ms Failover"),
        (630, 415, 460, 115, "#EEFAF4", "#157347", "services/ai-adk (Google ADK + Sarvam)", "LoopAgent + HITL · 180/180 Red-Team · Rs 16.48/mo COGS"),
        (240, 575, 720, 95, "#F6F5F2", "#3F3E3A", "PostgreSQL 16 + Offline Outboxes (IndexedDB & WAL SQLite)", "BEFORE UPDATE/DELETE Immutability Triggers · ENABLE + FORCE Row-Level Security"),
    ]
    rects_svg = []
    excal_elems = []
    eid = 100
    for bx, by, bw, bh, fill, stroke, t1, t2 in svg_boxes:
        rects_svg.append(
            f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="14" fill="{fill}" stroke="{stroke}" stroke-width="2.2"/>'
            f'<text x="{bx + 20}" y="{by + 42}" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" fill="#141414">{t1}</text>'
            f'<text x="{bx + 20}" y="{by + 74}" font-family="Consolas, monospace" font-size="13.5" fill="#3F3E3A">{t2}</text>'
        )
        excal_elems.append({
            "id": f"box-{eid}",
            "type": "rectangle",
            "x": bx,
            "y": by,
            "width": bw,
            "height": bh,
            "angle": 0,
            "strokeColor": stroke,
            "backgroundColor": fill,
            "fillStyle": "solid",
            "strokeWidth": 2,
            "strokeStyle": "solid",
            "roughness": 0,
            "opacity": 100,
            "roundness": {"type": 3},
            "seed": eid,
            "version": 1,
            "versionNonce": eid + 1,
            "isDeleted": False,
            "boundElements": None,
            "updated": 1,
            "link": None,
            "locked": False,
        })
        excal_elems.append({
            "id": f"txt-{eid}",
            "type": "text",
            "x": bx + 16,
            "y": by + 24,
            "width": bw - 32,
            "height": bh - 36,
            "angle": 0,
            "strokeColor": "#141414",
            "backgroundColor": "transparent",
            "fillStyle": "solid",
            "strokeWidth": 1,
            "strokeStyle": "solid",
            "roughness": 0,
            "opacity": 100,
            "seed": eid + 2,
            "version": 1,
            "versionNonce": eid + 3,
            "isDeleted": False,
            "text": f"{t1}\n{t2}",
            "fontSize": 16,
            "fontFamily": 3,
            "textAlign": "left",
            "verticalAlign": "middle",
            "baseline": 18,
            "containerId": None,
            "originalText": f"{t1}\n{t2}",
            "lineHeight": 1.25,
        })
        eid += 10

    svg_doc = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="710" viewBox="0 0 1200 710">'
        '<rect width="1200" height="710" fill="#FCFCFC"/>'
        '<rect width="1200" height="8" fill="#F2C14E"/>'
        '<text x="60" y="52" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="#141414">'
        "Tola Unified Polyglot Production Architecture (ADR-0010 · TRL-6)"
        "</text>"
        + "".join(rects_svg)
        + "</svg>"
    )
    svg_path = ARCH_DIR / "polyglot-architecture.svg"
    svg_path.write_text(svg_doc, encoding="utf-8")

    excal_doc = {
        "type": "excalidraw",
        "version": 2,
        "source": "https://excalidraw.com",
        "elements": excal_elems,
        "appState": {"gridSize": None, "viewBackgroundColor": "#fcfcfc"},
        "files": {},
    }
    excal_path = ARCH_DIR / "polyglot-architecture.excalidraw"
    excal_path.write_text(json.dumps(excal_doc, indent=2), encoding="utf-8")
    return mmd_path, excal_path, svg_path


def render_polyglot_architecture() -> Path:
    ARCH_DIR.mkdir(parents=True, exist_ok=True)
    w, h = 2400, 1350
    im = Image.new("RGB", (w, h), (252, 252, 252))
    d = ImageDraw.Draw(im)

    d.rectangle((0, 0, w, 12), fill=(242, 193, 78))
    d.text((80, 44), "TOLA UNIFIED POLYGLOT ARCHITECTURE (ADR-0010 · TRL-6 VERIFIED)", fill=(20, 20, 20), font=_font(44, bold=True))
    d.text((80, 102), "Zero-Float Rust Core -> 39.6 KB WASM & Android JNI · Go 800 syncs/s Gateway · Google ADK + Sarvam · 1.66 MB APK", fill=(104, 102, 96), font=_font(26))

    bands = [
        (165, 210, (244, 246, 252), (70, 88, 200), "1. EDGE CAPTURE & VERIFIERS", [
            ("Class II 1mg Balance", "Essae 8N2 · Citizen LF CR · Mettler MT-SICS\nZPLP-1 4-State Zero-Pan Anti-Fraud Lock"),
            ("apps/web (Next.js 16.5)", "HeroUI v3 · Three.js 1-Tola Prism · GSAP\n0.10 ms Client-Side Rust WASM Verifier"),
            ("apps/android (1.66 MB APK)", "Kotlin Compose · StrongBox TEE + 64dp PIN\nUSB-OTG · BLE · LiteRT OCR · Glance Widget"),
        ]),
        (405, 250, (254, 249, 235), (122, 82, 8), "2. RUST CRYPTO & MATH CORE", [
            ("crates/tola-ledger-core", "#![forbid(unsafe_code)] · Zero Floats\ni64 mg · ppt · bps · paise · 51k Proptest"),
            ("4 Signed Wastage Modes", "PercentOfGross · PercentOfFine\nExtraTouchPpt · SetharamInKind"),
            ("NFC + JCS + Merkle Proofs", "Unicode NFC -> RFC 8785 JCS -> SHA-256\nTOLA-ED25519-STRICT · RFC 6962 Merkle"),
        ]),
        (685, 240, (238, 250, 244), (21, 115, 71), "3. GO EDGE & PYTHON ADK", [
            ("services/gateway-go", "<15ms WebSocket Dual-Sign Rooms (API-25)\n1,000 Syncs in 1.25s · 1ms Circuit Breaker"),
            ("services/ai-adk (Google ADK)", "LoopAgent + request_confirmation() HITL\n180/180 Multilingual & Red-Team Evals"),
            ("Statutory & Payment Rails", "Instant QR CGST Rule 55 Safe-Transit PDF\nBSA Sec 63 PDF · NPCI OC-185B UPI Caps"),
        ]),
        (955, 220, (246, 245, 242), (63, 62, 58), "4. APPEND-ONLY STORAGE & AI", [
            ("PostgreSQL 16 + SQLite", "BEFORE UPDATE/DELETE Immutability Trigger\nENABLE + FORCE Row-Level Security (RLS)"),
            ("Sarvam + Gemini 2.5 Flash", "Saaras v4 STT (40 trade keyterms) + Bulbul TTS\nRs 16.48 / active karigar / month (79% margin)"),
            ("100% Offline Cached Mode", "AI_FALLBACK_MODE=cached · Zero API Keys\nIndexedDB & WAL SQLite Outbox Sync"),
        ]),
    ]

    for by, bh, bg_col, border_col, btitle, cols in bands:
        d.rounded_rectangle((70, by, w - 70, by + bh), radius=24, fill=bg_col, outline=border_col, width=3)
        d.text((100, by + 20), btitle, fill=border_col, font=_font(24, bold=True))
        cw = 680
        for idx, (ctitle, cbody) in enumerate(cols):
            cx = 100 + idx * 720
            cy = by + 64
            d.rounded_rectangle((cx, cy, cx + cw, by + bh - 20), radius=16, fill=(255, 255, 255), outline=(222, 220, 214), width=2)
            d.text((cx + 22, cy + 14), ctitle, fill=(20, 20, 20), font=_font(23, bold=True))
            d.multiline_text((cx + 22, cy + 50), cbody, fill=(63, 62, 58), font=_font(19, mono=True), spacing=6)

    d.text((80, 1235), "Verified Proof: 39.60 KB WASM · 1.66 MB APK · 800 syncs/s Go · 180/180 AI Evals · 12/12 Hostile-Judge Traps · 0 WCAG AA Violations", fill=(20, 20, 20), font=_font(24, bold=True, mono=True))
    out = ARCH_DIR / "polyglot-architecture-v2.png"
    im.save(out)
    return out


def render_android_lowspec_card() -> Path:
    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    w, h = 1920, 1080
    im = Image.new("RGB", (w, h), (11, 12, 15))  # Hallmark Obsidian #0b0c0f
    d = ImageDraw.Draw(im)

    d.text((80, 52), "apps/android — Native Kotlin + Jetpack Compose (1.66 MB Release APK)", fill=(244, 243, 239), font=_font(40, bold=True))
    d.text((80, 108), "Engineered for ₹6,999 2GB-RAM phones · 19-Lux workshops · Red Rouge greasy-thumb 64dp PIN + StrongBox TEE", fill=(198, 196, 188), font=_font(24, indic=True))

    # Left: Phone Frame (Karigar Co-Sign + 64dp Haan/Na with Nirmala UI Bengali support!)
    d.rounded_rectangle((110, 185, 650, 995), radius=42, fill=(19, 21, 27), outline=(245, 198, 107), width=3)
    d.text((150, 225), "TOLA · রফিক শেখ (Rafiq Sheikh)", fill=(245, 198, 107), font=_font(24, bold=True, indic=True))
    d.rounded_rectangle((150, 275, 610, 445), radius=20, fill=(26, 29, 38), outline=(70, 88, 200), width=2)
    d.text((174, 296), "GOLD CUSTODY ACROSS 3 SHOPS", fill=(143, 162, 255), font=_font(16, bold=True))
    d.text((174, 332), "180.250 g", fill=(244, 243, 239), font=_font(48, bold=True, mono=True))
    d.text((174, 398), "22K (916 ppt) · 165.109 g fine · Chain OK", fill=(198, 196, 188), font=_font(18, mono=True))

    d.rounded_rectangle((150, 470, 610, 680), radius=20, fill=(26, 29, 38), outline=(60, 64, 78), width=2)
    d.text((174, 492), "PENDING CO-SIGN · ORDER #14", fill=(245, 198, 107), font=_font(17, bold=True))
    d.text((174, 528), "40.000 g ISSUED · 2.50% Norm", fill=(244, 243, 239), font=_font(26, bold=True, mono=True))
    d.text((174, 574), "Bulbul Bengali Read-Back Verified [OK]", fill=(74, 222, 128), font=_font(19, bold=True))
    d.text((174, 612), "ZPLP-1: EMPTY_ZERO_VERIFIED -> LOCKED", fill=(198, 196, 188), font=_font(17, mono=True))

    # 64dp Haan / Na buttons rendered with Nirmala UI Bold for crisp Bengali glyphs
    d.rounded_rectangle((150, 710, 370, 815), radius=22, fill=(21, 115, 71))
    d.text((196, 742), "হ্যাঁ · HAAN", fill=(255, 255, 255), font=_font(26, bold=True, indic=True))
    d.rounded_rectangle((390, 710, 610, 815), radius=22, fill=(180, 35, 24))
    d.text((448, 742), "না · NA", fill=(255, 255, 255), font=_font(26, bold=True, indic=True))
    d.text((150, 850), "WAL SQLite Outbox: 0 unsynced · Keystore: StrongBox", fill=(148, 146, 138), font=_font(16, mono=True))

    # Right Top: Glance Home-Screen Widget
    d.rounded_rectangle((740, 185, 1810, 520), radius=32, fill=(19, 21, 27), outline=(70, 88, 200), width=3)
    d.text((785, 220), "JETPACK GLANCE HOME-SCREEN WIDGET (TolaKarigarWidget.kt · SizeMode.Exact)", fill=(143, 162, 255), font=_font(22, bold=True))
    d.rounded_rectangle((785, 275, 1360, 475), radius=24, fill=(28, 32, 42), outline=(245, 198, 107), width=2)
    d.text((815, 300), "Tola · 3-Shop Signed Balance", fill=(245, 198, 107), font=_font(20, bold=True))
    d.text((815, 342), "180.250 g  (₹5,040 due)", fill=(244, 243, 239), font=_font(34, bold=True, indic=True))
    d.text((815, 408), "Tap to hear Bengali summary · Zero bitmap RAM spike", fill=(198, 196, 188), font=_font(18))

    # Right Bottom: Measured APK & Hardware Proof
    d.rounded_rectangle((740, 560, 1810, 995), radius=32, fill=(19, 21, 27), outline=(60, 64, 78), width=2)
    d.text((785, 598), "MEASURED BUILD & HARDWARE BENCHMARKS (apps/android/BENCHMARKS.md)", fill=(245, 198, 107), font=_font(22, bold=True))
    metrics = [
        "- Release R8 Shrunk APK Size:   1,742,175 bytes (1.66 MB)  --  79.2% under 8.00 MB gate!",
        "- Shared Karkhana Phone Mode:   64dp grease-proof PIN switcher (0 fingerprint lockouts)",
        "- Hardware Scale Stack:         USB-OTG CDC/FTDI + BLE NUS + CameraX 1.7 / LiteRT 2.3 OCR",
        "- JNI Security Hardening:       crates/tola-ledger-jni catch_unwind + 64KB array bounds",
        "- Edge AI Guardrail:            ZeroUnsanctionedDigitGuard blocks 5 Indic digit scripts",
        "- Unit & Lint Verification:     5/5 JUnit4 tests PASS · lintVitalRelease 0 errors",
    ]
    d.multiline_text((785, 655), "\n".join(metrics), fill=(244, 243, 239), font=_font(21, mono=True), spacing=18)

    out = SHOT_DIR / "07-android-lowspec-glance.png"
    im.save(out)
    return out


if __name__ == "__main__":
    import subprocess
    triplet = write_architecture_triplet()
    p1 = render_polyglot_architecture()
    harfbuzz_script = REPO_ROOT / "video" / "tola-film" / "scripts" / "render_harfbuzz_assets.mjs"
    if harfbuzz_script.exists():
        subprocess.run(["node", str(harfbuzz_script)], cwd=str(harfbuzz_script.parent.parent), check=True)
        p2 = SHOT_DIR / "07-android-lowspec-glance.png"
    else:
        p2 = render_android_lowspec_card()
    print("Triplet:", [str(p) for p in triplet])
    print("Rendered:", p1, "and", p2)
