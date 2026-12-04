import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { EASE_IO, lerp, rise, useSpringIn } from "../anim";
import { Broll, Scrim } from "../components/Broll";
import { LiveShot } from "../components/LiveShot";
import layout from "../live-layout.json";
import { BENG, C, DEVA, FONT, MONO, SERIF, SHADOW_LG, SHADOW_MD } from "../theme";
import { cue, scene, type SceneProps } from "../timeline";
import lines from "../vo-lines.json";
import { Caption, Kicker, Note, Sub, Title } from "../ui";

const spokenText = (id: string) => lines.find((l) => l.id === id)?.spoken ?? "";

/** Scene 1: Editorial Title Card ("Gold is Light" Counter Alabaster + 24K Light Arc + Tola Emblem). */
export const TitleCard: React.FC<SceneProps> = () => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 28, paddingBottom: 24 }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        padding: "20px 38px",
        borderRadius: 28,
        background: "#ffffff",
        boxShadow: SHADOW_MD,
        ...rise(useSpringIn(4), 28, 8),
      }}
    >
      <Img src={staticFile("brand/logo.png")} style={{ height: 84, width: 84, objectFit: "contain" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: SERIF, fontSize: 52, fontWeight: 700, color: C.ink, lineHeight: 1 }}>Tola</span>
        <span style={{ fontFamily: `${DEVA}, ${BENG}`, fontSize: 24, fontWeight: 600, color: C.brand, lineHeight: 1.35 }}>
          तोला · তোলা · WEIGH. HEAR. SIGN.
        </span>
      </div>
    </div>
    <Title lines={["Two signatures on *every* *gram.*"]} size={92} align="center" delay={14} font={SERIF} />
    <Sub delay={26} align="center" size={32} width={1280}>
      Scale-locked integer milligrams · Sarvam Indic voice · Dual Ed25519 · Google ADK
    </Sub>
    <div
      style={{
        marginTop: 8,
        padding: "10px 26px",
        borderRadius: 999,
        background: C.tint,
        border: `1px solid ${C.goldLight}`,
        fontFamily: MONO,
        fontSize: 21,
        fontWeight: 500,
        color: C.brand,
        ...rise(useSpringIn(34), 18, 4),
      }}
    >
      Tech4Bharat · GAVS Hackathon 2026 · Theme 2: Jeweltech (PS 2.2 · TRL-6)
    </div>
  </AbsoluteFill>
);

/** Scene 2: Documentary Problem Scene (19-Lux Workshop Bench + Paper Parchi vs ₹5,188 Dispute). */
export const Problem: React.FC<SceneProps> = ({ duration, lead }) => {
  const f = useCurrentFrame();
  const atKarigar = lead + cue("problem", "million");
  const atDispute = lead + cue("problem", "three");
  const statIn = useSpringIn(atDispute);
  return (
    <AbsoluteFill>
      <Broll src="problem" rate={0.85} dur={duration} push={[1.02, 1.10]} />
      <Scrim side="bottom" strength={0.86} />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 84,
          display: "flex",
          gap: 22,
          ...rise(useSpringIn(atKarigar), 24, 6),
        }}
      >
        {[
          ["4.5M+", "Goldsmith karigars across India"],
          ["₹4–5 Lakh", "22K gold held on paper parchis"],
          ["0 Proof", "Mutable owner-only ERPs"],
        ].map(([big, sub]) => (
          <div
            key={big}
            style={{
              padding: "18px 28px",
              borderRadius: 20,
              background: "rgba(11,12,15,0.78)",
              border: "1px solid rgba(242,193,78,0.35)",
              backdropFilter: "blur(10px)",
            }}
          >
            <div style={{ fontFamily: MONO, fontSize: 40, fontWeight: 700, color: C.goldLight }}>{big}</div>
            <div style={{ fontFamily: FONT, fontSize: 21, color: "rgba(255,255,255,0.85)", marginTop: 4 }}>{sub}</div>
          </div>
        ))}
      </div>

      {f >= atDispute - 6 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            top: 280,
            maxWidth: 610,
            padding: "22px 28px",
            borderRadius: 22,
            background: "rgba(180,35,24,0.92)",
            border: "1px solid rgba(255,255,255,0.28)",
            ...rise(statIn, 24, 6),
          }}
        >
          <div style={{ fontFamily: MONO, fontSize: 34, fontWeight: 700, color: "#fff", lineHeight: 1.25 }}>
            0.380 g dispute = ₹5,188 lost
            <br />
            (100% of weekly wage)
          </div>
          <div style={{ fontFamily: FONT, fontSize: 20, color: "rgba(255,255,255,0.92)", marginTop: 10, lineHeight: 1.35 }}>
            Official IBJA Dec 2026 bullion rate: ₹1,27,695 / 10g fine
          </div>
        </div>
      )}

      <Caption kicker="THE WORKSHOP TRUST GAP" delay={8} size={58} font={SERIF}>
        Lakhs of 22K gold issued on unilateral paper slips
      </Caption>
    </AbsoluteFill>
  );
};

/** Scene 3: Real Jeweller Counter Console — ZPLP-1 Zero-Pan Lock + Instant QR CGST Rule 55 Pass. */
export const Counter: React.FC<SceneProps> = ({ lead }) => {
  const atScale = lead + cue("counter", "stamped");
  const atQr = lead + cue("counter", "Rule");
  const scaleBox = layout.counter.boxes.scale;
  const transitBox = layout.counter.boxes.transit;

  return (
    <AbsoluteFill style={{ padding: "44px 76px", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Kicker delay={4}>JEWELLER COUNTER · ZPLP-1 ZERO-PAN LOCK & SAFE-TRANSIT QR</Kicker>
        <div style={{ fontFamily: MONO, fontSize: 22, color: C.brand, fontWeight: 600 }}>
          Legal Metrology Para 5(3)(vi)(b) Read-Only RS-232 / USB
        </div>
      </div>
      <div style={{ alignSelf: "center", ...rise(useSpringIn(8), 40, 8) }}>
        <LiveShot
          src="counter"
          width={1540}
          cam={[
            { f: 0, x: 960, y: 520, z: 1.0 },
            { f: atScale, x: 675, y: 490, z: 1.38 },
            { f: atQr - 8, x: 675, y: 490, z: 1.38 },
            { f: atQr + 24, x: 1240, y: 760, z: 1.46 },
          ]}
          boxes={[
            { ...scaleBox, from: atScale - 4, to: atQr - 4, color: C.ok },
            { ...transitBox, from: atQr, color: C.accent },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Scene 4: Multi-Voice Co-Sign Scene — Live /stage S03 + Authentic Sarvam Bulbul Bengali Read-Back + Dual Ed25519. */
export const CoSign: React.FC<SceneProps> = () => {
  const f = useCurrentFrame();
  const turns = scene("cosign").turns;
  const bnTurn = turns[1]!;
  const sealTurn = turns[2]!;
  const bnLine = spokenText("rafiq_readback_bn");
  const bnProgress = Math.floor(
    interpolate(f, [bnTurn.from, bnTurn.to - 6], [0, bnLine.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );
  const sealed = f >= sealTurn.from + cue("cosign_seal", "sealing");

  return (
    <AbsoluteFill style={{ padding: "40px 64px", flexDirection: "row", gap: 34, alignItems: "center" }}>
      <div style={{ flex: "0 0 1120px", ...rise(useSpringIn(6), 34, 8) }}>
        <LiveShot
          src="cosign"
          width={1120}
          cam={[
            { f: 0, x: 960, y: 520, z: 1.0 },
            { f: bnTurn.from, x: 1290, y: 460, z: 1.35 },
            { f: sealTurn.from, x: 1120, y: 470, z: 1.18 },
          ]}
          boxes={[
            { ...layout.cosign.boxes.phone, from: bnTurn.from - 4, color: C.brand },
            { ...layout.cosign.boxes.order, from: sealTurn.from, color: C.ok },
          ]}
        />
      </div>

      <div
        style={{
          flex: 1,
          height: 860,
          borderRadius: 28,
          background: C.obsidian,
          padding: "34px 32px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: SHADOW_LG,
          border: `1px solid rgba(242,193,78,0.32)`,
        }}
      >
        <div>
          <div style={{ fontFamily: MONO, fontSize: 19, color: C.goldLight, letterSpacing: 1.5 }}>
            LIVE VOICE READ-BACK · SARVAM BULBUL (bn-IN)
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 700, color: "#fff", marginTop: 10, lineHeight: 1.2 }}>
            Order #14 · 40.000 g 22K
          </div>
          <div style={{ fontFamily: MONO, fontSize: 22, color: "rgba(255,255,255,0.72)", marginTop: 6 }}>
            36,640 mg fine · 2.50% norm (1,000 mg)
          </div>
        </div>

        <div
          style={{
            padding: "24px 26px",
            borderRadius: 22,
            background: "rgba(255,255,255,0.06)",
            border: f >= bnTurn.from && f <= bnTurn.to ? `2px solid ${C.goldLight}` : "1px solid rgba(255,255,255,0.14)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                background: f >= bnTurn.from && f <= bnTurn.to ? "#4ade80" : C.goldLight,
              }}
            />
            <span style={{ fontFamily: MONO, fontSize: 18, color: C.goldLight }}>
              {f >= bnTurn.from && f <= bnTurn.to ? "SPEAKING BENGALI READ-BACK..." : "BENGALI READ-BACK TRANSCRIPT"}
            </span>
          </div>
          <div style={{ fontFamily: BENG, fontSize: 29, lineHeight: 1.48, color: "#ffffff", paddingTop: 4 }}>
            {bnLine.slice(0, bnProgress)}
            <span style={{ opacity: 0.25 }}>{bnLine.slice(bnProgress)}</span>
          </div>
          <div style={{ fontFamily: FONT, fontSize: 19, color: "rgba(255,255,255,0.72)", marginTop: 14, lineHeight: 1.4 }}>
            “Order 14. 40.000 grams of 22K gold received. Wastage limit 2.5%, that is 1 gram.”
          </div>
        </div>

        <div
          style={{
            padding: "20px 24px",
            borderRadius: 20,
            background: sealed ? "rgba(21,115,71,0.28)" : "rgba(255,255,255,0.05)",
            border: `2px solid ${sealed ? "#4ade80" : "rgba(255,255,255,0.15)"}`,
          }}
        >
          <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: sealed ? "#4ade80" : "#fff" }}>
            {sealed ? "✓✓ R5 DUAL-SIGNED (Ed25519)" : "64dp Rouge-Proof Haan / Na Gate"}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 17, color: "rgba(255,255,255,0.78)", marginTop: 6 }}>
            {sealed ? "Suresh + Rafiq hardware keys locked · SHA-256 chained" : "40% fingerprint failure solved with 64dp StrongBox PIN"}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Scene 5: Multi-Voice Reconciliation & Google ADK LoopAgent Forensic Mediation + Bengali Dispute Note. */
export const Reconcile: React.FC<SceneProps> = () => {
  const f = useCurrentFrame();
  const turns = scene("reconcile").turns;
  const enTurn = turns[0]!;
  const bnTurn = turns[1]!;
  const sureshTurn = turns[2]!;
  const atAdk = enTurn.from + cue("reconcile_en", "Google");
  const bnIn = useSpringIn(bnTurn.from - 4);
  const sureshIn = useSpringIn(sureshTurn.from - 4);
  const bnDispute = spokenText("rafiq_dispute_bn");
  const sureshLine = spokenText("suresh_en");

  return (
    <AbsoluteFill style={{ padding: "40px 64px", flexDirection: "row", gap: 34, alignItems: "center" }}>
      <div style={{ flex: "0 0 1120px", ...rise(useSpringIn(6), 34, 8) }}>
        <LiveShot
          src="reconcile"
          width={1120}
          cam={[
            { f: 0, x: 780, y: 340, z: 1.15 },
            { f: atAdk, x: 760, y: 690, z: 1.32 },
            { f: sureshTurn.from, x: 920, y: 540, z: 1.05 },
          ]}
          boxes={[
            { ...layout.reconcile.boxes.flag, from: 12, to: atAdk, color: C.flag },
            { ...layout.reconcile.boxes.adk, from: atAdk, color: C.accent },
          ]}
        />
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
        <Kicker delay={4}>GOOGLE ADK LOOPAGENT · ZERO AI MATH</Kicker>
        <div style={{ padding: "22px 26px", borderRadius: 22, background: C.surface, boxShadow: SHADOW_MD, border: `1px solid ${C.border}` }}>
          <div style={{ fontFamily: MONO, fontSize: 19, fontWeight: 600, color: C.flag }}>
            RUST LEDGER-CORE VARIANCE FLAG
          </div>
          <div style={{ fontFamily: MONO, fontSize: 38, fontWeight: 700, color: C.ink, marginTop: 6 }}>
            +0.380 g over 2.50% norm
          </div>
          <div style={{ fontFamily: FONT, fontSize: 20, color: C.muted, marginTop: 4 }}>
            180/180 multilingual & prompt-injection evals PASS
          </div>
        </div>

        {f >= bnTurn.from - 6 && (
          <div
            style={{
              padding: "22px 26px",
              borderRadius: 22,
              background: C.obsidian,
              color: "#fff",
              border: `2px solid ${C.goldLight}`,
              ...rise(bnIn, 20, 6),
            }}
          >
            <div style={{ fontFamily: MONO, fontSize: 17, color: C.goldLight }}>
              RAFIQ · SAARAS v4 VOICE DISPUTE (bn-IN)
            </div>
            <div style={{ fontFamily: BENG, fontSize: 25, lineHeight: 1.45, marginTop: 8 }}>{bnDispute}</div>
            <div style={{ fontFamily: FONT, fontSize: 18, color: "rgba(255,255,255,0.76)", marginTop: 8 }}>
              “The solder joint cracked; I had to redo the whole joint.”
            </div>
          </div>
        )}

        {f >= sureshTurn.from - 6 && (
          <div
            style={{
              padding: "20px 26px",
              borderRadius: 22,
              background: "#eefaf4",
              border: `2px solid ${C.ok}`,
              ...rise(sureshIn, 20, 6),
            }}
          >
            <div style={{ fontFamily: MONO, fontSize: 17, fontWeight: 700, color: C.ok }}>
              SURESH SHETTY · HITL CO-SIGN PROPOSAL
            </div>
            <div style={{ fontFamily: FONT, fontSize: 21, fontWeight: 600, color: C.ink, marginTop: 6, lineHeight: 1.35 }}>
              “{sureshLine}”
            </div>
            <div style={{ fontFamily: MONO, fontSize: 17, color: C.muted, marginTop: 6 }}>
              130 mg rework accepted · pauses MSMED Sec 43B(h) 15-day clock
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Scene 6: Consented Tier-A Work Passport & 0.10 ms Client-Side Rust WASM Verifier. */
export const Passport: React.FC<SceneProps> = ({ lead }) => {
  const f = useCurrentFrame();
  const atWasm = lead + cue("passport", "milliseconds");
  const showLedger = f >= atWasm - 6;

  return (
    <AbsoluteFill style={{ padding: "44px 76px", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Kicker delay={4}>
          {showLedger ? "39.6 KB RUST WEBASSEMBLY · 0.10 MS TAMPER VERIFIER" : "CONSENTED TIER-A WORK PASSPORT · 5% PM VISHWAKARMA CREDIT"}
        </Kicker>
        <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 600, color: C.ok }}>
          0 Credit Score (CICRA Safe) · Instant HTTP 410 Revocation
        </div>
      </div>
      <div style={{ alignSelf: "center", ...rise(useSpringIn(8), 36, 8) }}>
        {!showLedger ? (
          <LiveShot
            src="passport"
            width={1520}
            cam={[
              { f: 0, x: 960, y: 520, z: 1.0 },
              { f: lead + 40, x: 950, y: 520, z: 1.28 },
            ]}
            boxes={[{ ...layout.passport.boxes.verify, from: lead + 24, color: C.brand }]}
          />
        ) : (
          <LiveShot
            src="ledger"
            width={1520}
            cam={[
              { f: atWasm - 6, x: 960, y: 380, z: 1.18 },
              { f: atWasm + 45, x: 960, y: 460, z: 1.02 },
            ]}
          />
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Scene 7: TRL-6 Polyglot Benchmarks, 1.66 MB Low-Spec Android APK & 79.1% Gross Margin Economics. */
export const Polyglot: React.FC<SceneProps> = ({ lead }) => {
  const f = useCurrentFrame();
  const atApk = lead + cue("polyglot", "Android");
  const showAndroid = f >= atApk - 8;

  const cards = [
    ["51,000+", "Rust proptest fuzz runs · 0 floats"],
    ["800 / sec", "Go sync gateway · <15 ms WS rooms"],
    ["1.66 MB", "R8 Kotlin APK + Glance widget"],
    ["79.1% GM", "₹99/karigar SaaS · ₹16.48 AI COGS"],
  ];

  return (
    <AbsoluteFill style={{ padding: "42px 72px", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Kicker delay={4}>TRL-6 UNIFIED POLYGLOT ARCHITECTURE & 100-PILOT ECONOMICS</Kicker>
        <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 600, color: C.accent }}>
          Rust + Go + Google ADK + Kotlin + Next.js 16.5
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20 }}>
        {cards.map(([val, sub], idx) => (
          <div
            key={val}
            style={{
              padding: "20px 24px",
              borderRadius: 20,
              background: C.surface,
              boxShadow: SHADOW_MD,
              border: `1px solid ${C.border}`,
              ...rise(useSpringIn(8 + idx * 5), 22, 6),
            }}
          >
            <div style={{ fontFamily: MONO, fontSize: 40, fontWeight: 700, color: idx === 3 ? C.ok : C.brand }}>{val}</div>
            <div style={{ fontFamily: FONT, fontSize: 20, color: C.muted, marginTop: 4 }}>{sub}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          flex: 1,
          borderRadius: 26,
          overflow: "hidden",
          boxShadow: SHADOW_LG,
          border: `1px solid ${C.border}`,
          background: showAndroid ? C.obsidian : C.surface,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Img
          src={staticFile(showAndroid ? "live/android.png" : "live/architecture.png")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            transform: `scale(${lerp(f, [0, 360], [1.0, 1.03], EASE_IO)})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Scene 8: Hallmark Obsidian End Card with Attribution Disclosure & Smooth Fade to Black. */
export const Outro: React.FC<SceneProps> = ({ duration, lead }) => {
  const f = useCurrentFrame();
  const out = lerp(f, [duration - 34, duration - 3], [0, 1]);
  return (
    <AbsoluteFill style={{ background: C.obsidian, alignItems: "center", justifyContent: "center", gap: 28, paddingBottom: 48 }}>
      <div
        style={{
          padding: "20px 36px",
          borderRadius: 26,
          background: "#ffffff",
          boxShadow: SHADOW_MD,
          display: "flex",
          alignItems: "center",
          gap: 18,
          ...rise(useSpringIn(4), 22, 6),
        }}
      >
        <Img src={staticFile("brand/logo.png")} style={{ height: 74, width: 74, objectFit: "contain" }} />
        <span style={{ fontFamily: SERIF, fontSize: 52, fontWeight: 700, color: C.ink }}>Tola</span>
      </div>
      <Title lines={["Two signatures on *every* *gram.*"]} size={88} align="center" delay={lead - 6} color="#ffffff" font={SERIF} />
      <Sub delay={lead + 10} color="rgba(255,255,255,0.82)" align="center" size={34}>
        Weigh. Hear. Sign. · Free for karigars forever · Ready for 100 Bengaluru & cluster pilots
      </Sub>
      <Note dark delay={lead + 20}>
        Real live Next.js + Rust WASM + Google ADK + Sarvam Bulbul captures · Synthetic demo identities · Mixkit SFX
      </Note>
      <AbsoluteFill style={{ background: "#000", opacity: out }} />
    </AbsoluteFill>
  );
};
