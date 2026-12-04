"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Checkbox } from "@heroui/react";
import { ArrowLeft, ArrowUpRight, Award, Check, Copy, RotateCcw } from "lucide-react";
import {
  ListGroup,
  NeoButton,
  SegmentedControl,
  StatusPill,
  TolaHallmarkSeal,
  VelvetCard,
} from "@/components/ui";
import { Gram } from "@/components/tola/Gram";
import { PassportFigures } from "@/features/console/ProofScenes";
import { formatGrams } from "@/lib/units";
import type { PassportSummary } from "@/lib/story";

interface ShareRow {
  token: string;
  url_path: string;
  recipient: { id: string; name: string; org: string };
  scope: string[];
  summary: PassportSummary;
  expires_at: string;
  revoked: boolean;
  views: number;
  karigar: { vishwakarma_id: string | null; pm_vishwakarma_digital_txns: number };
}

const EXPIRY_OPTIONS = [
  { value: "1", label: "1 day" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
] as const;

const SCOPE_ITEMS = [
  ["grams_handled", "মোট সোনা · Gold handled (180 days)"],
  ["on_time", "সময়মতো জমা · On-time return rate"],
  ["variance_vs_norm", "ঘাটতির হিসাব · Wastage vs norm"],
  ["disputes", "বিবাদ মীমাংসা · Resolved disputes"],
] as const;

/** /karigar/passport: Dark Vault Work Passport DPDP Consent Builder (ROUTE-02). */
export function PassportBuilderPage() {
  const [karigarId, setKarigarId] = useState("p-rafiq");
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [pmTxns, setPmTxns] = useState(0);
  const [days, setDays] = useState(7);
  const [scope, setScope] = useState<string[]>([
    "grams_handled",
    "on_time",
    "variance_vs_norm",
    "disputes",
  ]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const createLock = useRef(false);
  const revokeLocks = useRef<Set<string>>(new Set());

  const refresh = useCallback(
    async (kid = karigarId) => {
      const res = await fetch(`/v1/passport/karigar/${kid}/shares`);
      if (res.ok) {
        const data = await res.json();
        setShares(data.shares ?? []);
        setPmTxns(data.pm_vishwakarma_digital_txns ?? 0);
      }
    },
    [karigarId],
  );

  useEffect(() => {
    void refresh(karigarId);
  }, [karigarId, refresh]);

  const createShare = async () => {
    if (createLock.current) return;
    createLock.current = true;
    setBusy(true);
    try {
      await fetch("/v1/passport/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ karigar_id: karigarId, scope, expires_in_days: days }),
      });
      await refresh(karigarId);
    } finally {
      createLock.current = false;
      setBusy(false);
    }
  };

  const revoke = async (token: string) => {
    if (revokeLocks.current.has(token)) return;
    revokeLocks.current.add(token);
    try {
      await fetch(`/v1/passport/shares/${token}`, { method: "DELETE" });
      await refresh(karigarId);
    } finally {
      revokeLocks.current.delete(token);
    }
  };

  const toggleScope = (key: string) => {
    setScope((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  const latest = shares[0];

  return (
    <div className="safe-bottom mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <NeoButton
          href="/karigar"
          variant="ghost"
          size="sm"
          className="min-h-[44px]"
          iconLeft={<ArrowLeft size={16} strokeWidth={1.75} />}
        >
          Back to Karigar workspace
        </NeoButton>
        <StatusPill tone="gold">DPDP ACT 2023 · CICRA SAFE</StatusPill>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">WORK PASSPORT · CONSENTED CRAFT RECORD</p>
          <h1 className="t-section mt-2 text-[var(--fg)]">Share verifiable gold & wage history</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-3)]">
            No credit score computed by Tola (CICRA compliant). Select exact fields, choose expiry, and revoke
            anytime under DPDP Act 2023.
          </p>
        </div>

        <VelvetCard variant="gold" padding="sm" className="rounded-[20px]">
          <p className="eyebrow text-[var(--tola-gold-ink)]">PM VISHWAKARMA TRANCHE 2 PROOF</p>
          <p className="num mt-1.5 font-mono text-lg font-extrabold text-[var(--fg)]">
            {pmTxns} <span className="text-xs font-medium text-[var(--ink-3)]">verified digital ledger/UPI events</span>
          </p>
        </VelvetCard>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Left: DPDP Consent Builder */}
        <VelvetCard variant="default" padding="md" className="flex flex-col gap-5">
          <div>
            <label className="eyebrow block" htmlFor="pp-karigar">
              KARIGAR PROFILE
            </label>
            <select
              id="pp-karigar"
              value={karigarId}
              onChange={(e) => setKarigarId(e.target.value)}
              className="mt-2 h-11 w-full rounded-[14px] border border-[var(--hairline-strong)] bg-[var(--card-2)] px-3.5 text-base font-medium text-[var(--fg)] sm:text-sm"
            >
              <option value="p-rafiq">Rafiq Sheikh (PMV-WB-HWH-2024-018492)</option>
              <option value="p-manju">Manjunath Achar</option>
              <option value="p-subrata">Subrata Pal</option>
            </select>
          </div>

          <div>
            <p className="eyebrow">EXPIRY WINDOW</p>
            <div className="mt-2.5">
              <SegmentedControl
                ariaLabel="Passport link expiry window"
                options={EXPIRY_OPTIONS}
                value={String(days)}
                onChange={(v) => setDays(Number(v))}
                fullWidth
              />
            </div>
          </div>

          <div>
            <p className="eyebrow">FIELDS SHARED (DPDP GRANULAR SCOPE)</p>
            <ListGroup className="mt-2.5">
              {SCOPE_ITEMS.map(([key, label]) => (
                <div key={key} className="px-4 py-3">
                  <Checkbox
                    isSelected={scope.includes(key)}
                    onChange={() => toggleScope(key)}
                    variant="secondary"
                  >
                    <Checkbox.Content className="text-sm text-[var(--fg)]">
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                      {label}
                    </Checkbox.Content>
                  </Checkbox>
                </div>
              ))}
            </ListGroup>
          </div>

          <NeoButton
            size="lg"
            variant="paccha"
            fullWidth
            disabled={busy || scope.length === 0}
            onClick={() => void createShare()}
            iconLeft={<Award size={18} strokeWidth={1.75} />}
            data-testid="passport-create-btn"
          >
            <span className="inline-grid">
              <span className={busy ? "col-start-1 row-start-1 invisible" : "col-start-1 row-start-1"} aria-hidden={busy}>
                Generate {days}-day verifiable link
              </span>
              <span className={busy ? "col-start-1 row-start-1" : "col-start-1 row-start-1 invisible"} aria-hidden={!busy}>
                Signing passport…
              </span>
            </span>
          </NeoButton>
        </VelvetCard>

        {/* Right: Monumental Vault Preview + Active Share Tokens */}
        <div className="flex flex-col gap-5">
          {latest && (
            <VelvetCard variant="gold" padding="md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <TolaHallmarkSeal size={40} label="Tola Work Passport hallmark seal" />
                  <div>
                    <p className="eyebrow text-[var(--tola-gold-ink)]">CONSENTED CRAFT SUMMARY</p>
                    <p className="mt-0.5 text-sm font-bold text-[var(--fg)]">
                      Raw dual-signed totals · Zero credit score
                    </p>
                  </div>
                </div>
                <StatusPill tone="sealed">ED25519 VERIFIED</StatusPill>
              </div>

              {/* 2-Column Monumental Vault Totals */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[var(--hairline)] py-4">
                <div>
                  <p className="eyebrow">GRAMS DELIVERED (180D)</p>
                  <div className="mt-1.5">
                    <Gram mg={latest.summary.grams_handled_mg} size="lg" />
                  </div>
                </div>
                <div>
                  <p className="eyebrow">DISPUTE RESOLUTION</p>
                  <p className="num mt-1.5 font-mono text-[1.75rem] leading-none font-extrabold text-[var(--paccha-text)]">
                    {latest.summary.disputes_resolved}/{latest.summary.disputes_opened}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-3)]">
                    {latest.summary.on_time_pct_str} on-time · {latest.summary.allowance_used_pct_str} norm
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <PassportFigures s={latest.summary} />
              </div>
            </VelvetCard>
          )}

          <VelvetCard variant="default" padding="md">
            <div className="flex items-center justify-between gap-2">
              <p className="eyebrow">ACTIVE & PAST SHARE TOKENS ({shares.length})</p>
              <StatusPill tone="neutral">INSTANT 410 REVOKE</StatusPill>
            </div>
            {shares.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--ink-3)]">
                No share links created yet for this karigar.
              </p>
            ) : (
              <ListGroup className="mt-4">
                {shares.map((s) => (
                  <div key={s.token} className="flex flex-col gap-3 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="num font-mono text-xs font-bold text-[var(--fg)]">{s.token}</code>
                      <StatusPill tone={s.revoked ? "danger" : "sealed"}>
                        {s.revoked ? "REVOKED (410)" : `ACTIVE · ${s.views} VIEWS`}
                      </StatusPill>
                    </div>
                    <p className="text-[var(--ink-3)]">
                      {s.recipient.name} ({s.recipient.org}) · Gold handled:{" "}
                      <span className="num font-mono font-semibold text-[var(--fg-2)]">
                        {formatGrams(s.summary.grams_handled_mg)}
                      </span>{" "}
                      · Expires <span className="num font-mono">{s.expires_at.slice(0, 10)}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <NeoButton
                        size="sm"
                        variant="ghost"
                        iconLeft={
                          copiedToken === s.token ? (
                            <Check size={13} strokeWidth={2.25} />
                          ) : (
                            <Copy size={13} strokeWidth={1.75} />
                          )
                        }
                        onClick={() => {
                          if (typeof navigator !== "undefined" && navigator.clipboard) {
                            void navigator.clipboard.writeText(`${window.location.origin}${s.url_path}`);
                          }
                          setCopiedToken(s.token);
                          setTimeout(() => setCopiedToken(null), 1500);
                        }}
                      >
                        {copiedToken === s.token ? "Copied URL" : "Copy link"}
                      </NeoButton>
                      <NeoButton
                        href={s.url_path}
                        size="sm"
                        variant="white"
                        iconRight={<ArrowUpRight size={13} strokeWidth={2} />}
                      >
                        Open lender view
                      </NeoButton>
                      {!s.revoked && (
                        <NeoButton
                          size="sm"
                          variant="danger"
                          iconLeft={<RotateCcw size={13} strokeWidth={1.75} />}
                          onClick={() => void revoke(s.token)}
                        >
                          Revoke
                        </NeoButton>
                      )}
                    </div>
                  </div>
                ))}
              </ListGroup>
            )}
          </VelvetCard>
        </div>
      </div>
    </div>
  );
}
