"use client";

import { Modal } from "@heroui/react";
import { ArrowRight, ArrowRotateLeft, Xmark } from "@gravity-ui/icons";
import { TolaMark } from "@/components/tola/TolaMark";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { useStoryStore } from "@/stores/story";
import { useStoryNav } from "./useStory";

/** The last line of the pitch (DEMO_SPEC §10, 2:55–3:00). */
export function Closing() {
  const open = useStoryStore((s) => s.showClosing);
  const setOpen = useStoryStore((s) => s.setShowClosing);
  const nav = useStoryNav();
  return (
    <Modal.Backdrop isOpen={open} onOpenChange={setOpen}>
      <Modal.Container size="lg" placement="center">
        <Modal.Dialog
          className="rounded-[24px] border border-[var(--gold-hairline)] bg-[var(--card)] text-center text-[var(--fg)]"
          data-testid="closing"
        >
          <Modal.Body className="flex flex-col items-center gap-5 px-6 py-10">
            <div className="flex flex-col items-center gap-3">
              <TolaMark size={44} />
              <StatusPill tone="sealed">13 OF 13 BEATS SEALED</StatusPill>
            </div>
            <Modal.Heading className="t-section max-w-md text-[var(--fg)]">
              Effortless daily gold khata for the shop. A free credit file for the karigar.
            </Modal.Heading>
            <p className="max-w-md text-sm leading-relaxed text-[var(--fg-2)]">
              Built for the 99% normal days (10-sec scale entries, QR GST Rule 55 transit slips, 5-min settlement) with a calm 15-second safety net on the rare 1% exception.
            </p>
            <VelvetCard variant="raised" padding="sm" className="w-full max-w-md">
              <p className="num font-mono text-xs leading-relaxed text-[var(--fg-2)]">
                40.000 g out · 38.620 g back · +0.380 g rework checked · 0.130 g credited · ₹5,040 paid · Work Passport shared.
              </p>
            </VelvetCard>
            <p className="text-2xl font-bold text-[var(--tola-gold-ink)]" style={{ fontFamily: "var(--font-display)" }}>
              Tola
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <NeoButton
                href="/jeweller"
                variant="gold"
                size="md"
                iconRight={<ArrowRight width={15} height={15} />}
              >
                Open live counter
              </NeoButton>
              <NeoButton
                variant="white"
                size="md"
                iconLeft={<ArrowRotateLeft width={15} height={15} />}
                onClick={() => {
                  setOpen(false);
                  void nav.resetWeek();
                }}
              >
                Play the week again
              </NeoButton>
              <NeoButton
                variant="ghost"
                size="sm"
                iconLeft={<Xmark width={14} height={14} />}
                onClick={() => setOpen(false)}
                data-testid="closing-dismiss"
              >
                Dismiss
              </NeoButton>
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
