"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Checkbox, Chip } from "@heroui/react";
import { ArrowLeft, ArrowRotateLeft, ArrowUpRightFromSquare, CircleCheckFill, Copy, Medal } from "@gravity-ui/icons";
import { LinkButton } from "@/components/tola/LinkButton";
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

/** /karigar/passport: Real Work Passport share builder & PM Vishwakarma Tranche 2 digital proof (ROUTE-02). */
export function PassportBuilderPage() {
  const [karigarId, setKarigarId] = useState("p-rafiq");
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [pmTxns, setPmTxns] = useState(0);
  const [days, setDays] = useState(7);
  const [scope, setScope] = useState<string[]>(["grams_handled", "on_time", "variance_vs_norm", "disputes"]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (kid = karigarId) => {
    const res = await fetch(`/v1/passport/karigar/${kid}/shares`);
    if (res.ok) {
      const data = await res.json();
      setShares(data.shares ?? []);
      setPmTxns(data.pm_vishwakarma_digital_txns ?? 0);
    }
  }, [karigarId]);

  useEffect(() => {
    void refresh(karigarId);
  }, [karigarId, refresh]);

  const createShare = async () => {
    setBusy(true);
    try {
      await fetch("/v1/passport/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ karigar_id: karigarId, scope, expires_in_days: days }),
      });
      await refresh(karigarId);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (token: string) => {
    await fetch(`/v1/passport/shares/${token}`, { method: "DELETE" });
    await refresh(karigarId);
  };

  const toggleScope = (key: string) => {
    setScope((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  const latest = shares[0];

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
      <LinkButton href="/karigar" variant="ghost" size="sm" className="-ml-3 mb-4">
        <ArrowLeft />
        Back to Karigar workspace
      </LinkButton>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="t-label">Work Passport · Consented Credit File</p>
          <h1 className="t-section mt-2">Share verifiable gold & wage history</h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--ink-3)]">
            No credit score computed by Tola (CICRA compliant). Select exact fields, choose expiry, and revoke anytime under DPDP Act 2023.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--hairline-strong)] bg-[var(--card)] px-4 py-3 text-xs">
          <p className="font-semibold text-[var(--ink)]">PM Vishwakarma Tranche 2 Proof</p>
          <p className="mt-0.5 font-mono text-[var(--indigo-700)]">{pmTxns} verified digital ledger/UPI events</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col gap-4 rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
          <div>
            <label className="t-label block" htmlFor="pp-karigar">Karigar profile</label>
            <select
              id="pp-karigar"
              value={karigarId}
              onChange={(e) => setKarigarId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              <option value="p-rafiq">Rafiq Sheikh (PMV-WB-HWH-2024-018492)</option>
              <option value="p-manju">Manjunath Achar</option>
              <option value="p-subrata">Subrata Pal</option>
            </select>
          </div>

          <div>
            <p className="t-label">Expiry window</p>
            <div className="mt-2 flex gap-2">
              {[1, 7, 30].map((d) => (
                <Button key={d} size="sm" variant={days === d ? "primary" : "outline"} onPress={() => setDays(d)}>
                  {d} {d === 1 ? "day" : "days"}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <p className="t-label">Fields shared (DPDP granular scope)</p>
            <div className="mt-2 flex flex-col gap-2">
              {([
                ["grams_handled", "মোট সোনা · Gold handled (180 days)"],
                ["on_time", "সময়মতো জমা · On-time return rate"],
                ["variance_vs_norm", "ঘাটতির হিসাব · Wastage vs norm"],
                ["disputes", "বিবাদ মীমাংসা · Resolved disputes"],
              ] as const).map(([key, label]) => (
                <Checkbox key={key} isSelected={scope.includes(key)} onChange={() => toggleScope(key)} variant="secondary">
                  <Checkbox.Content className="text-sm text-[var(--ink)]">
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    {label}
                  </Checkbox.Content>
                </Checkbox>
              ))}
            </div>
          </div>

          <Button size="lg" isDisabled={busy || scope.length === 0} onPress={() => void createShare()} data-testid="passport-create-btn">
            <Medal />
            {busy ? "Signing passport…" : `Generate ${days}-day verifiable link`}
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          {latest && <PassportFigures s={latest.summary} />}

          <div className="rounded-[20px] border border-[var(--hairline-strong)] bg-[var(--card)] p-5">
            <p className="t-label">Active & past share tokens ({shares.length})</p>
            {shares.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--ink-3)]">No share links created yet for this karigar.</p>
            ) : (
              <div className="mt-3 flex flex-col gap-3">
                {shares.map((s) => (
                  <div key={s.token} className="rounded-2xl border border-[var(--hairline)] bg-[var(--bg-2)] p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[var(--ink)]">{s.token}</span>
                      <Chip size="sm" variant="soft" color={s.revoked ? "danger" : "success"}>
                        {!s.revoked && <CircleCheckFill width={12} height={12} />}
                        <Chip.Label>{s.revoked ? "Revoked (410)" : `Active · ${s.views} views`}</Chip.Label>
                      </Chip>
                    </div>
                    <p className="mt-1 text-[var(--ink-3)]">
                      {s.recipient.name} ({s.recipient.org}) · Gold handled: {formatGrams(s.summary.grams_handled_mg)} · Expires {s.expires_at.slice(0, 10)}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() => {
                          if (typeof navigator !== "undefined" && navigator.clipboard) {
                            void navigator.clipboard.writeText(`${window.location.origin}${s.url_path}`);
                          }
                          setCopiedToken(s.token);
                          setTimeout(() => setCopiedToken(null), 1500);
                        }}
                      >
                        <Copy width={12} height={12} />
                        {copiedToken === s.token ? "Copied URL" : "Copy link"}
                      </Button>
                      <LinkButton href={s.url_path} size="sm" variant="outline">
                        Open lender view
                        <ArrowUpRightFromSquare width={12} height={12} />
                      </LinkButton>
                      {!s.revoked && (
                        <Button size="sm" variant="ghost" onPress={() => void revoke(s.token)}>
                          <ArrowRotateLeft width={12} height={12} />
                          Revoke
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
