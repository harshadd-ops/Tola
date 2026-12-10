"use client";

import { CircleCheckFill, Clock, Pencil, QrCode } from "@gravity-ui/icons";
import { QRCodeSVG } from "qrcode.react";
import { AgentNote } from "@/components/tola/AgentNote";
import { PersonaAvatar } from "@/components/tola/Avatars";
import { HashChip, SimChip } from "@/components/tola/Chips";
import { Gram } from "@/components/tola/Gram";
import { Ticks } from "@/components/tola/Ticks";
import { NeoButton, StatusPill, VelvetCard } from "@/components/ui";
import { eventById } from "@/lib/story";
import { formatInr } from "@/lib/units";
import { Line, RevealAnchor, Scene, useBeat } from "./Scene";

function Approver({ initials, name, approved }: { initials: string; name: string; approved: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <PersonaAvatar
        archetype={initials === "SS" ? "saraf" : "karigar"}
        name={name}
        size="sm"
        haloState={approved ? "signed" : "idle"}
      />
      <div>
        <p className="text-sm font-semibold text-[var(--fg)]">{name}</p>
        <p className={`flex items-center gap-1 text-xs font-medium ${approved ? "text-[var(--paccha-text)]" : "text-[var(--ink-3)]"}`}>
          {approved ? <CircleCheckFill width={12} height={12} aria-hidden="true" /> : <Clock width={12} height={12} aria-hidden="true" />}
          {approved ? "Approved" : "Not yet"}
        </p>
      </div>
    </div>
  );
}

/** Sunday: S08 one statement, two approvals (F-07); S09 UPI intent, simulated. Gold is settled in grams. */
export function SettleScene() {
  const { state, cue, perform, pending } = useBeat();
  const stl = state?.settlement;
  const pay = state?.payment;
  const sum = stl?.summary;
  const r11 = eventById(state, "R11");
  const sigs = ((stl ? Number(stl.jeweller_approved) + Number(stl.karigar_approved) : 0) as 0 | 1 | 2);

  if (!stl || !sum) {
    return (
      <Scene eyebrow="Sun 18 Oct · 5-minute weekly settlement" title="Week 42 statement for Rafiq" testId="scene-settle">
        <VelvetCard
          variant="raised"
          padding="lg"
          className="flex flex-wrap items-center justify-between gap-4 border-dashed"
        >
          <p className="max-w-md text-sm text-[var(--fg-2)]">
            Instead of 5 hours of month-end tallying, Tola drafts one identical statement for both Suresh and Rafiq — gold carried in grams, labour paid in rupees via UPI.
          </p>
          <NeoButton
            variant="gold"
            size="md"
            onClick={() => void perform("S08")}
            disabled={pending}
            className={cue("S08") ? "cue" : undefined}
            data-testid="draft-settlement"
          >
            Draft the statement
          </NeoButton>
        </VelvetCard>
      </Scene>
    );
  }

  return (
    <Scene
      eyebrow="Sun 18 Oct · Settlement"
      title="Week 42 statement for Rafiq"
      aside={<Ticks count={sigs} waitingFor={sigs === 1 ? (stl.jeweller_approved ? "Rafiq" : "Suresh") : undefined} />}
      testId="scene-settle"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)]">
        <VelvetCard variant="raised" padding="md" data-testid="statement">
          <p className="eyebrow mb-2">Gold, in grams</p>
          <Line label="With Rafiq before this week" hint="Order #09, open, due 24 Oct">
            <Gram mg={sum.opening_gold_with_karigar_mg} size="sm" />
          </Line>
          <Line label="Issued, order #14">
            <Gram mg={sum.issued_mg} size="sm" />
          </Line>
          <Line label="Returned: piece + scrap">
            <Gram mg={-(sum.returned_net_gold_mg + sum.scrap_mg)} signed size="sm" />
          </Line>
          <Line label="Agreed wastage (2.50%)">
            <Gram mg={-sum.allowed_wastage_mg} signed size="sm" />
          </Line>
          <Line label="Rework allowance, agreed Saturday">
            <Gram mg={-sum.approved_adjustment_mg} signed size="sm" />
          </Line>
          <Line
            label="Carried on Rafiq's account"
            hint="Settled in grams. Never netted against rupees."
            testId="settlement-carried"
          >
            <Gram mg={sum.carried_shortfall_mg} fine={916} />
          </Line>
          <Line label="Gold with Rafiq now" strong>
            <Gram mg={sum.closing_gold_with_karigar_mg} />
          </Line>

          <p className="eyebrow mt-6 mb-2">Labour, in rupees</p>
          <Line label="Labour, order #14">
            <span className="t-metric text-sm text-[var(--fg)]">{formatInr(sum.labour_paise)}</span>
          </Line>
          <Line label="GST 5% on job work" hint="Rafiq is GST-registered in this story">
            <span className="t-metric text-sm text-[var(--fg)]">{formatInr(sum.gst_paise)}</span>
          </Line>
          <Line label="Payable to Rafiq" strong testId="settlement-payable">
            <span className="t-metric text-[1.75rem] font-bold text-[var(--tola-gold-ink)]">{formatInr(sum.payable_paise)}</span>
          </Line>
        </VelvetCard>

        <div className="flex flex-col gap-4">
          <AgentNote agent="Settle">{stl.narrative}</AgentNote>

          <VelvetCard variant="raised" padding="md">
            <p className="eyebrow">Approvals</p>
            <div className="mt-4 flex flex-wrap justify-between gap-4">
              <Approver initials="SS" name="Suresh Shetty" approved={stl.jeweller_approved} />
              <Approver initials="RS" name="Rafiq Sheikh" approved={stl.karigar_approved} />
            </div>
            {!stl.jeweller_approved && (
              <NeoButton
                variant="paccha"
                size="md"
                fullWidth
                className={`mt-5 ${cue("S08") ? "cue" : ""}`}
                onClick={() => void perform("S08", "jeweller")}
                disabled={pending}
                data-testid="approve-jeweller"
                iconLeft={<Pencil width={15} height={15} />}
              >
                Approve as Suresh
              </NeoButton>
            )}
            {stl.jeweller_approved && !stl.karigar_approved && (
              <p className="mt-4 text-sm text-[var(--fg-2)]">Rafiq approves on his phone. Payment opens only after both.</p>
            )}
            {stl.sealed && r11 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3.5">
                <StatusPill tone="sealed">SEALED</StatusPill>
                <HashChip hash={r11.hash} label="R11" />
              </div>
            )}
          </VelvetCard>

          {stl.sealed && pay === null && (
            <NeoButton
              variant="gold"
              size="md"
              fullWidth
              onClick={() => void perform("S09")}
              disabled={pending}
              className={cue("S09") ? "cue" : undefined}
              data-testid="open-upi"
              iconLeft={<QrCode width={16} height={16} />}
            >
              Pay {formatInr(sum.payable_paise)} by UPI
            </NeoButton>
          )}
          {pay && <UpiCard uri={pay.upi_uri} amountPaise={pay.amount_paise} />}
          <RevealAnchor when={`${sigs}-${!!pay}`} />
        </div>
      </div>
    </Scene>
  );
}

function UpiCard({ uri, amountPaise }: { uri: string; amountPaise: number }) {
  return (
    <VelvetCard variant="gold" padding="md" data-testid="upi-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">UPI Voucher · Intent</p>
        <SimChip testId="upi-simulated">Simulated, no money moves</SimChip>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-5 sm:flex-nowrap">
        <div className="shrink-0 rounded-[16px] border-2 border-[var(--pop-border)] bg-white p-3">
          <QRCodeSVG value={uri} size={116} level="M" title={`UPI QR for ${formatInr(amountPaise)}, simulated`} />
        </div>
        <div className="min-w-0">
          <p className="t-metric text-[1.75rem] font-bold text-[var(--fg)]">{formatInr(amountPaise)}</p>
          <StatusPill tone="sealed" className="mt-2">
            <CircleCheckFill width={11} height={11} className="mr-1 inline-block align-[-1px]" aria-hidden="true" />
            Marked paid (simulated)
          </StatusPill>
          <p className="mt-2.5 font-mono text-[10px] leading-snug break-all text-[var(--ink-3)]">{uri}</p>
        </div>
      </div>
    </VelvetCard>
  );
}
