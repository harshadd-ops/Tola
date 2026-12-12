"use client";

import { ArrowUpRightFromSquare, Clock, Pencil, QrCode, TriangleExclamationFill } from "@gravity-ui/icons";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { HashChip } from "@/components/tola/Chips";
import { Gram } from "@/components/tola/Gram";
import { Ticks } from "@/components/tola/Ticks";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { eventById, order14 } from "@/lib/story";
import { useStageLocal } from "@/stores/stage";
import { useScaleStore } from "@/stores/scale";
import { getPhoneLangOption, useStoryStore } from "@/stores/story";
import { Line, Scene, useBeat } from "./Scene";
import { ScalePanel } from "./ScalePanel";

/** Monday: S01 scale capture, S02 Suresh signs the issue, S03 Rafiq confirms via voice receipt + Rule 55 pass ready. */
export function IssueScene() {
  const { state, done, cue, perform, pending } = useBeat();
  const local = useStageLocal();
  const phoneLang = useStoryStore((s) => s.phoneLang);
  const phoneLangMeta = getPhoneLangOption(phoneLang);
  const order = order14(state);
  const r5 = eventById(state, "R5");
  const sigs = (r5 ? Number(r5.jeweller_signed) + Number(r5.karigar_signed) : 0) as 0 | 1 | 2;
  const typedWeight = useScaleStore((s) => s.source === "manual");
  const capturedMg = done("S01") ? (state?.scale_readings["SR-S01"] ?? 40000) : null;
  const computedAllowedMg = capturedMg !== null ? Math.floor((capturedMg * (order?.norm_bp ?? 250)) / 10000) : null;

  return (
    <Scene
      eyebrow="Mon 12 Oct · 10-second counter issue"
      title="Issue gold for Order #14"
      aside={<Ticks count={sigs} waitingFor={sigs === 1 ? "Rafiq" : undefined} />}
      testId="scene-issue"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        <ScalePanel
          targetMg={40000}
          requiredMg={40000}
          what="40 g bar"
          capturedMg={capturedMg}
          cue={cue("S01")}
          onCapture={() => void perform("S01")}
        />

        <VelvetCard variant="raised" padding="md" className="flex flex-col" data-testid="issue-card">
          <div className="flex items-center gap-3 border-b border-[var(--hairline)] pb-4">
            <PersonaAvatar archetype="karigar" name="Rafiq Sheikh" size="sm" haloState={done("S03") ? "signed" : "idle"} />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--fg)]">
                Rafiq Sheikh
                {phoneLang !== "en" && (
                  <span lang={phoneLang} className="font-normal text-[var(--ink-3)]">
                    {" "}· {phoneLangMeta.karigarName}
                  </span>
                )}
              </p>
              <p className="text-xs text-[var(--ink-3)]">
                Karigar · receives {phoneLangMeta.englishName} voice receipt &amp; free passbook copy
              </p>
            </div>
          </div>

          <div className="mt-2">
            <Line label="Order #14" hint={order?.title ?? "Bangle pair, plain"}>
              <StatusPill tone="gold">916 (22K) declared</StatusPill>
            </Line>
            <Line label="Gross issued" hint={typedWeight ? "Typed by Suresh · Rafiq confirms on his phone" : "Auto-filled from your scale — zero typing"}>
              {capturedMg !== null ? <Gram mg={capturedMg} fine={916} /> : <span className="text-sm text-[var(--ink-3)]">Waiting for scale</span>}
            </Line>
            <Line label="Agreed wastage" hint="Plain work, 2.50% of gross, saved on both sides" strong>
              {computedAllowedMg !== null ? (
                <Gram mg={computedAllowedMg} />
              ) : (
                <span className="text-sm text-[var(--ink-3)]">Calculated after scale (2.50%)</span>
              )}
            </Line>
          </div>

          {local.issueRejectedReason && sigs === 1 && (
            <div
              className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--card-2)] p-3.5 text-xs text-[var(--orange-sunshine)]"
              data-testid="issue-rejected-banner"
            >
              <TriangleExclamationFill width={14} height={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Rafiq flagged a mismatch on his phone</p>
                <p className="mt-0.5 text-[var(--fg-2)]">{local.issueRejectedReason}. Re-weigh or replay read-back before signing.</p>
              </div>
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
            {sigs === 0 ? (
              <NeoButton
                variant="gold"
                size="md"
                disabled={!done("S01") || pending}
                onClick={() => void perform("S02")}
                className={cue("S02") ? "cue" : undefined}
                data-testid="sign-issue"
                iconLeft={<Pencil width={15} height={15} />}
              >
                Sign as Suresh
              </NeoButton>
            ) : sigs === 1 ? (
              <StatusPill
                tone={local.issueRejectedReason ? "danger" : "live"}
                multiline
                data-testid="issue-waiting"
                className="rounded-[10px] text-left leading-snug tracking-[0.06em]"
              >
                <Clock width={13} height={13} className="mr-1.5 inline-block shrink-0 align-[-2px]" aria-hidden="true" />
                {local.issueRejectedReason
                  ? "Rejected by Rafiq · awaiting re-check"
                  : "Voice receipt sent to Rafiq's phone → waiting for হ্যাঁ"}
              </StatusPill>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5" data-testid="issue-sealed">
                <StatusPill tone="sealed">CONFIRMED BY BOTH</StatusPill>
                <p className="text-sm font-medium text-[var(--fg-2)]">
                  Saved in both books. Ready for transit.
                </p>
              </div>
            )}
            {r5 && sigs === 2 && <HashChip hash={r5.hash} label="R5" />}
          </div>
        </VelvetCard>
      </div>

      {/* Instant QR GST Rule 55 Safe-Transit Pass ready the moment both confirm */}
      {sigs === 2 && (
        <VelvetCard
          variant="gold"
          padding="sm"
          className="mt-5 flex flex-wrap items-center justify-between gap-4"
          data-testid="issue-transit-pass-ready"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--card)] text-[var(--tola-gold-ink)]">
              <QrCode width={18} height={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[11px] font-bold tracking-[0.1em] text-[var(--tola-gold-ink)] uppercase">
                  INSTANT QR GST RULE 55 TRANSIT SLIP READY
                </p>
                <StatusPill tone="sealed">OFFLINE VERIFIABLE</StatusPill>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--fg-2)]">
                Challan <span className="num font-mono font-semibold text-[var(--fg)]">R55-0014-SHETTY</span> (40.000 g 22K) is saved on Rafiq&apos;s phone — protects gold in transit from police or GST checkpost detentions.
              </p>
            </div>
          </div>
          <NeoButton
            href="/transit/TP-SHETTY-ORD14-DEMO"
            variant="white"
            size="sm"
            iconRight={<ArrowUpRightFromSquare width={13} height={13} />}
          >
            Inspect Rule 55 QR
          </NeoButton>
        </VelvetCard>
      )}
    </Scene>
  );
}
