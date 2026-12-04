"use client";

import { Button, Dropdown, Kbd, Label, Tooltip } from "@heroui/react";
import { ArrowLeft, ArrowRight, ArrowRotateLeft, CircleInfo, Ellipsis, TextAlignLeft } from "@gravity-ui/icons";
import { m } from "motion/react";
import { NeoButton, StatusPill } from "@/components/ui";
import { spring } from "@/lib/springs";
import { useStoryStore } from "@/stores/story";
import { CHAPTERS, STORY_STEPS, getStepByIndex } from "./steps";
import { useStoryNav, useStoryState } from "./useStory";

/**
 * The story rail (DESIGN §14.2, DEMO_SPEC §6): a dark frosted NeoPOP command dock at the bottom of /stage.
 * Back · progress grouped by day · Next. Next performs the current beat if it has not happened yet.
 */
export function StoryRail() {
  const stepIndex = useStoryStore((s) => s.stepIndex);
  const showLine = useStoryStore((s) => s.showLine);
  const toggleLine = useStoryStore((s) => s.toggleLine);
  const setShowRealVsMocked = useStoryStore((s) => s.setShowRealVsMocked);
  const setShowClosing = useStoryStore((s) => s.setShowClosing);
  const { data: state } = useStoryState();
  const nav = useStoryNav();
  const ready = useStoryStore((s) => s.ready);
  const step = getStepByIndex(stepIndex);
  const last = stepIndex === STORY_STEPS.length - 1;

  return (
    <div
      className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 sm:px-4"
      data-testid="story-rail"
      data-ready={ready ? "true" : "false"}
    >
      <div className="velvet-glass pointer-events-auto flex w-full max-w-[1220px] flex-col gap-2.5 rounded-[24px] border border-[var(--hairline-strong)] px-3 py-2.5 shadow-[var(--shadow-surface)] sm:px-4">
        {showLine && (
          <div className="flex items-start gap-2.5 border-b border-[var(--hairline)] px-1 pb-2" data-testid="presenter-line">
            <StatusPill tone="gold" className="mt-0.5 shrink-0">
              SAY
            </StatusPill>
            <p className="text-[13px] leading-snug text-[var(--fg-2)]">{step.line}</p>
          </div>
        )}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Tooltip delay={300} isDisabled={stepIndex === 0}>
            <button
              type="button"
              aria-label="Back"
              disabled={stepIndex === 0}
              data-disabled={stepIndex === 0 ? "true" : undefined}
              onClick={() => void nav.back()}
              data-testid="rail-back"
              className="inline-flex size-11 shrink-0 items-center justify-center border border-[var(--pop-border)] bg-[var(--card-2)] text-[var(--fg)] transition-colors hover:border-[var(--tola-gold-border)] hover:text-[var(--tola-gold-ink)] disabled:opacity-40 sm:size-10"
            >
              <ArrowLeft width={16} height={16} aria-hidden="true" />
            </button>
            <Tooltip.Content>
              Back <Kbd>←</Kbd>
            </Tooltip.Content>
          </Tooltip>

          <nav aria-label="Story progress" className="hidden min-w-0 flex-1 items-center gap-3 sm:flex">
            <ol className="flex flex-1 items-center gap-2.5">
              {CHAPTERS.map((ch) => {
                const steps = STORY_STEPS.filter((s) => s.chapter === ch.id);
                const active = step.chapter === ch.id;
                return (
                  <li key={ch.id} className={`relative flex min-w-0 flex-col justify-end ${active ? "flex-[1.6]" : "flex-1"}`}>
                    <span
                      className={`pointer-events-none absolute top-0 right-0 left-0 truncate font-mono text-[10px] font-semibold tracking-[0.12em] uppercase ${
                        active ? "text-[var(--tola-gold-ink)]" : "text-[var(--ink-3)]"
                      }`}
                    >
                      {ch.label}
                    </span>
                    <span className="flex gap-1">
                      {steps.map((s) => {
                        const isDone = !!state?.done.includes(s.id);
                        const isHere = s.index === stepIndex;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => void nav.goTo(s.index)}
                            aria-label={`${s.id}: ${s.title}`}
                            aria-current={isHere ? "step" : undefined}
                            data-testid={`rail-step-${s.id}`}
                            className="group relative min-h-[44px] flex-1 cursor-pointer"
                          >
                            <span
                              className={`absolute inset-x-0 bottom-2 h-1.5 overflow-clip bg-[var(--hairline-strong)] transition-transform group-hover:scale-y-[1.33] ${
                                isHere ? "ring-1 ring-[var(--tola-gold-border)]" : ""
                              }`}
                            >
                              <m.span
                                className={`absolute inset-y-0 left-0 w-full ${
                                  isDone ? "bg-[var(--paccha-text)]" : "bg-[var(--tola-gold-ink)]"
                                }`}
                                style={{ transformOrigin: "left" }}
                                initial={false}
                                animate={{ scaleX: isDone ? 1 : isHere ? 0.4 : 0 }}
                                transition={spring.default}
                              />
                            </span>
                          </button>
                        );
                      })}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="flex min-w-0 flex-1 flex-col sm:hidden lg:flex lg:w-[270px] lg:flex-none">
            <span className="num truncate font-mono text-[11px] font-semibold text-[var(--tola-gold-ink)]" data-testid="rail-step-id">
              {step.id} · {step.day} {step.timeLabel}
            </span>
            <span className="truncate text-[13px] font-semibold text-[var(--fg)]" data-testid="rail-step-title">
              {step.title}
            </span>
          </div>

          <Dropdown>
            <Button
              isIconOnly
              variant="ghost"
              aria-label="More story controls"
              data-testid="rail-more"
              className="size-11 min-w-11 rounded-none border border-[var(--hairline-strong)] bg-[var(--card-2)] text-[var(--fg)] sm:size-10 sm:min-w-10"
            >
              <Ellipsis aria-hidden="true" />
            </Button>
            <Dropdown.Popover placement="top end">
              <Dropdown.Menu
                aria-label="Story controls"
                onAction={(key) => {
                  if (key === "replay") void nav.replay();
                  if (key === "reset") void nav.resetWeek();
                  if (key === "line") toggleLine();
                  if (key === "real") setShowRealVsMocked(true);
                }}
              >
                <Dropdown.Item id="replay" textValue="Replay this beat">
                  <ArrowRotateLeft />
                  <Label>Replay this beat</Label>
                  <Kbd slot="keyboard">R</Kbd>
                </Dropdown.Item>
                <Dropdown.Item id="reset" textValue="Reset the week">
                  <ArrowRotateLeft />
                  <Label>Reset the week</Label>
                  <Kbd slot="keyboard">⇧R</Kbd>
                </Dropdown.Item>
                <Dropdown.Item id="line" textValue="Presenter line">
                  <TextAlignLeft />
                  <Label>{showLine ? "Hide" : "Show"} presenter line</Label>
                  <Kbd slot="keyboard">N</Kbd>
                </Dropdown.Item>
                <Dropdown.Item id="real" textValue="What is real, what is simulated">
                  <CircleInfo />
                  <Label>What is real, what is simulated</Label>
                  <Kbd slot="keyboard">?</Kbd>
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>

          <NeoButton
            variant="gold"
            size="sm"
            onClick={() => void nav.next().then(() => last && setShowClosing(true))}
            disabled={!ready}
            data-testid="rail-next"
            iconRight={<ArrowRight width={14} height={14} />}
          >
            {last ? "Finish" : "Next"}
          </NeoButton>
        </div>
      </div>
    </div>
  );
}
