"use client";

import { CircleCheckFill, Microphone, Pencil } from "@gravity-ui/icons";
import { AgentNote } from "@/components/tola/AgentNote";
import { HashChip } from "@/components/tola/Chips";
import { Gram } from "@/components/tola/Gram";
import { Ticks } from "@/components/tola/Ticks";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { S04_VOICE_NOTE } from "@/features/story/steps";
import { eventById } from "@/lib/story";
import { useStageLocal } from "@/stores/stage";
import { getPhoneLangOption, useStoryStore } from "@/stores/story";
import { Line, Scene, useBeat } from "./Scene";
import { ScalePanel } from "./ScalePanel";

/**
 * Thursday: S04 return intake (F-04). The voice note fills order, note and tag; the weights come from the
 * scale. "The scale wins if they disagree" (EC-4).
 */
export function ReturnScene() {
  const { state, done, cue, perform, pending } = useBeat();
  const local = useStageLocal();
  const phoneLang = useStoryStore((s) => s.phoneLang);
  const phoneLangMeta = getPhoneLangOption(phoneLang);
  const sealed = done("S04");
  const voiceIn = sealed || local.returnVoiceSent;
  const pieceMg = sealed ? 38120 : local.pieceMg;
  const scrapMg = sealed ? 500 : local.scrapMg;
  const r6 = eventById(state, "R6");
  const ready = voiceIn && pieceMg !== null && scrapMg !== null;

  return (
    <Scene
      eyebrow="Thu 15 Oct · 10-second return at the counter · Lakshmi"
      title="Order #14 comes back"
      aside={<Ticks count={sealed ? 2 : 0} />}
      testId="scene-return"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {pieceMg === null ? (
            <ScalePanel
              key="piece"
              targetMg={38120}
              requiredMg={38120}
              what="bangle pair"
              capturedMg={null}
              cue={cue("S04") && voiceIn}
              onCapture={(mg) => local.set({ pieceMg: mg })}
              testId="scale-piece"
            />
          ) : scrapMg === null ? (
            <ScalePanel
              key="scrap"
              targetMg={500}
              requiredMg={500}
              what="scrap"
              capturedMg={null}
              cue={cue("S04")}
              onCapture={(mg) => local.set({ scrapMg: mg })}
              testId="scale-scrap"
            />
          ) : (
            <VelvetCard variant="raised" padding="md">
              <p className="eyebrow mb-2">Weighed on the scale</p>
              <Line label="Finished piece" hint="Bangle pair, no stones">
                <Gram mg={pieceMg} />
              </Line>
              <Line label="Scrap returned">
                <Gram mg={scrapMg} />
              </Line>
              <Line label="Dust credit">
                <Gram mg={0} tone="muted" />
              </Line>
              <Line label="Returned in all" strong testId="return-total">
                <Gram mg={pieceMg + scrapMg} size="lg" />
              </Line>
            </VelvetCard>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {voiceIn ? (
            <>
              <VelvetCard variant="raised" padding="md">
                <p className="eyebrow flex items-center gap-2">
                  <Microphone width={13} height={13} aria-hidden="true" /> Rafiq&apos;s voice note · {phoneLangMeta.englishName}
                </p>
                <p lang={phoneLang} className="mt-3 text-[1.0625rem] leading-relaxed text-[var(--fg)]">
                  {S04_VOICE_NOTE[phoneLang]}
                </p>
                {phoneLang !== "en" && (
                  <p className="mt-2 text-sm text-[var(--ink-3)]">{S04_VOICE_NOTE.en}</p>
                )}
              </VelvetCard>
              <AgentNote agent="Intake">
                Order <b>#14</b>, note <b>“solder joint cracked, redone”</b>, tag <span className="font-mono">REWORK_SOLDER</span>. Weights are
                taken from the scale, not from the voice note.
              </AgentNote>
              {pieceMg !== null && (
                <StatusPill tone="sealed" className="self-start" data-testid="scale-matches-voice">
                  <CircleCheckFill width={12} height={12} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
                  Scale matches voice: 38.120 g
                </StatusPill>
              )}
            </>
          ) : (
            <VelvetCard
              variant="raised"
              padding="lg"
              className="flex flex-1 flex-col items-start justify-center gap-2 border-dashed"
            >
              <Microphone width={20} height={20} className="text-[var(--tola-gold-ink)]" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--fg)]">Optional rework voice note (Karigar&apos;s Phone →)</p>
              <p className="text-sm text-[var(--ink-3)]">
                On 99% of returns, just weigh and go. Here, Rafiq sends a 5-second voice note from his phone to explain solder rework.
              </p>
            </VelvetCard>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
            {sealed ? (
              <>
                <div className="flex items-center gap-2.5">
                  <StatusPill tone="sealed">SEALED</StatusPill>
                  <p className="text-sm text-[var(--fg-2)]">Return and scrap recorded, both signed.</p>
                </div>
                {r6 && <HashChip hash={r6.hash} label="R6" />}
              </>
            ) : (
              <NeoButton
                variant="gold"
                size="md"
                disabled={!ready || pending}
                onClick={() => void perform("S04")}
                className={cue("S04") && ready ? "cue" : undefined}
                data-testid="sign-return"
                iconLeft={<Pencil width={15} height={15} />}
              >
                Sign return as Lakshmi
              </NeoButton>
            )}
          </div>
        </div>
      </div>
    </Scene>
  );
}
