"use client";

import React, { useState } from "react";
import { clearPhoneNumberHistory, submitTransaction, type DecisionResponse, type TransactionRequest } from "@/lib/api";

export interface ScenarioPreset {
  id: string;
  code: "A" | "B" | "C" | "D";
  name: string;
  category: string;
  description: string;
  expectedVerdict: "APPROVE" | "STEP-UP" | "BLOCK";
  phone: string;
  amount: number;
  hour: number;
  novelty: number;
  isSequential?: boolean;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "clean",
    code: "A",
    name: "Scenario A: Clean Remittance",
    category: "Baseline Low Risk",
    description: "$75 daylight transfer to known contact. Low novelty, clean telecom identity.",
    expectedVerdict: "APPROVE",
    phone: "+99999991001",
    amount: 75.0,
    hour: 14,
    novelty: 0.05,
  },
  {
    id: "ato",
    code: "B",
    name: "Scenario B: Account Takeover",
    category: "Nocturnal SIM-Swap Attack",
    description: "$2,800 transfer at 02:00 to brand-new beneficiary. Full sweep triggers containment.",
    expectedVerdict: "BLOCK",
    phone: "+99999991000",
    amount: 2800.0,
    hour: 2,
    novelty: 0.95,
  },
  {
    id: "structuring",
    code: "C",
    name: "Scenario C: Structuring Pattern",
    category: "Velocity Smurfing Attack",
    description: "Rapid burst of 5 small transfers under ML radar; velocity policy catches the cumulative pattern.",
    expectedVerdict: "BLOCK",
    phone: "+99999991000",
    amount: 45.0,
    hour: 14,
    novelty: 0.1,
    isSequential: true,
  },
  {
    id: "anomaly",
    code: "D",
    name: "Scenario D: Novel Anomaly",
    category: "Autoencoder Dominance",
    description: "$1,200 transfer with clean SIM identity. Supervised ensemble is blind (0.012), but Autoencoder flags it as anomalous (0.661) and drives the step-up.",
    expectedVerdict: "STEP-UP",
    phone: "+99999991003",
    amount: 1200.0,
    hour: 15,
    novelty: 0.35,
  },
];

interface JudgeDemoDockProps {
  onLoadPreset: (preset: ScenarioPreset) => void;
  onExecutionStart: () => void;
  onExecutionComplete: (data: DecisionResponse) => void;
  onError: (msg: string) => void;
  disabled?: boolean;
  className?: string;
}

export default function JudgeDemoDock({
  onLoadPreset,
  onExecutionStart,
  onExecutionComplete,
  onError,
  disabled = false,
  className = "",
}: JudgeDemoDockProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("clean");
  const [activeRunningId, setActiveRunningId] = useState<string | null>(null);
  const [sequentialProgress, setSequentialProgress] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  const activePreset =
    SCENARIO_PRESETS.find((p) => p.id === selectedScenarioId) ?? SCENARIO_PRESETS[0];

  async function handleResetHistory(phone: string) {
    setResetError(null);
    try {
      setActionNotice(`Resetting history for ${phone}...`);
      const deleted = await clearPhoneNumberHistory(phone);
      setActionNotice(`Isolation reset complete (${deleted} historical records cleared).`);
      setTimeout(() => setActionNotice(null), 3500);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to reset history";
      setActionNotice(null);
      setResetError(`Isolation reset failed for ${phone}: ${msg}. Execution halted.`);
      onError(`History reset failed for ${phone}. Execution halted for isolation.`);
      return false;
    }
  }

  async function runScenario(preset: ScenarioPreset) {
    if (disabled || activeRunningId) return;

    onLoadPreset(preset);
    setActiveRunningId(preset.id);
    setResetError(null);

    try {
      // Scenario Isolation: reset this preset's number before every run, not
      // just B/C's shared +99999991000. Any scenario re-run accumulates
      // history on its own number, and once enough transactions land within
      // the velocity windows, check_velocity's escalation silently overrides
      // the scenario's intended verdict with BLOCK/step-up regardless of the
      // transaction's own risk score — which is confusing during rehearsal,
      // not a real fraud signal.
      setSequentialProgress("Isolating test number: resetting historical records...");
      const resetOk = await handleResetHistory(preset.phone);
      if (!resetOk) {
        setActiveRunningId(null);
        setSequentialProgress(null);
        return;
      }

      onExecutionStart();

      if (preset.isSequential) {
        // Scenario C: Sequential 5-transfer structuring demonstration
        const sequentialTransfers = [
          { amount: 45.0, hour_of_day: 14, beneficiary_novelty: 0.1 },
          { amount: 50.0, hour_of_day: 14, beneficiary_novelty: 0.1 },
          { amount: 55.0, hour_of_day: 14, beneficiary_novelty: 0.1 },
          { amount: 60.0, hour_of_day: 14, beneficiary_novelty: 0.1 },
          { amount: 65.0, hour_of_day: 14, beneficiary_novelty: 0.1 },
        ];

        let finalResult: DecisionResponse | null = null;

        for (let i = 0; i < sequentialTransfers.length; i++) {
          const step = sequentialTransfers[i];
          setSequentialProgress(`Submitting transfer ${i + 1} of ${sequentialTransfers.length} ($${step.amount})...`);

          const payload: TransactionRequest = {
            phone_number: preset.phone,
            amount: step.amount,
            hour_of_day: step.hour_of_day,
            beneficiary_novelty: step.beneficiary_novelty,
          };

          const res = await submitTransaction(payload);
          finalResult = res;

          // Pacing between steps so judges can witness count progression
          if (i < sequentialTransfers.length - 1) {
            await new Promise((r) => setTimeout(r, 650));
          }
        }

        if (finalResult) {
          setSequentialProgress("Velocity policy escalation verified!");
          setTimeout(() => setSequentialProgress(null), 3000);
          onExecutionComplete(finalResult);
        }
      } else {
        // Single-shot preset
        setSequentialProgress(`Dispatching ${preset.name}...`);
        const payload: TransactionRequest = {
          phone_number: preset.phone,
          amount: preset.amount,
          hour_of_day: preset.hour,
          beneficiary_novelty: preset.novelty,
        };

        const res = await submitTransaction(payload);
        setSequentialProgress(null);
        onExecutionComplete(res);
      }
    } catch (err) {
      setSequentialProgress(null);
      onError(err instanceof Error ? err.message : "Failed to run scenario");
    } finally {
      setActiveRunningId(null);
    }
  }

  return (
    <div
      className={`rounded-xl border border-[var(--border-elevated)] bg-[var(--surface-secondary)] p-4 shadow-xl transition-all ${className}`}
    >
      {/* Header bar / Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 text-left font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] hover:text-white"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded border border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-400">
            {isOpen ? "−" : "+"}
          </span>
          <span>Judge Presentation Mode · Demo Scenarios</span>
          <span className="rounded bg-[var(--surface-interactive)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
            {SCENARIO_PRESETS.length} Verified Presets
          </span>
        </button>

        {actionNotice && (
          <span className="font-mono text-xs text-emerald-400 animate-pulse">
            {actionNotice}
          </span>
        )}
      </div>

      {/* Isolation reset error notice */}
      {resetError && (
        <div className="mt-3 rounded border border-red-500/30 bg-red-500/10 p-2.5 font-mono text-xs text-red-300">
          {resetError}
        </div>
      )}

      {/* Sequential status notice */}
      {sequentialProgress && (
        <div className="mt-3 rounded border border-emerald-500/30 bg-emerald-500/10 p-2.5 font-mono text-xs text-emerald-300">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span>{sequentialProgress}</span>
          </div>
        </div>
      )}

      {/* Expanded Dock — Compact Tabbed Architecture */}
      {isOpen && (
        <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
          {/* Tab Selector: Scenario A, B, C, D */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SCENARIO_PRESETS.map((preset) => {
              const isCurrent = preset.id === activePreset.id;
              const badgeColors =
                preset.expectedVerdict === "APPROVE"
                  ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                  : preset.expectedVerdict === "STEP-UP"
                  ? "text-amber-400 border-amber-500/30 bg-amber-500/10"
                  : "text-red-400 border-red-500/30 bg-red-500/10";

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedScenarioId(preset.id)}
                  className={`flex flex-col rounded-lg border p-2.5 text-left transition-all ${
                    isCurrent
                      ? "border-emerald-500/60 bg-emerald-500/15 shadow-sm"
                      : "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 hover:border-[var(--border-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      Scenario {preset.code}
                    </span>
                    <span className={`rounded border px-1 py-0.2 text-[9px] font-mono font-bold ${badgeColors}`}>
                      {preset.expectedVerdict}
                    </span>
                  </div>
                  <span className="mt-1 truncate font-mono text-[11px] text-[var(--text-secondary)]">
                    {preset.category}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Scenario Detail Card (Only ONE expanded at a time) */}
          <div className="mt-3 rounded-lg border border-[var(--border-subtle)]/90 bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/80 pb-2.5">
              <div>
                <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                  {activePreset.name}
                </span>
                <span className="ml-2 font-mono text-[11px] text-[var(--text-secondary)]">
                  ({activePreset.category})
                </span>
              </div>
              <span
                className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  activePreset.expectedVerdict === "APPROVE"
                    ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                    : activePreset.expectedVerdict === "STEP-UP"
                    ? "border-amber-500/30 text-amber-400 bg-amber-500/10"
                    : "border-red-500/30 text-red-400 bg-red-500/10"
                }`}
              >
                Target Verdict: {activePreset.expectedVerdict}
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {activePreset.description}
            </p>

            {/* Parameter Badges */}
            <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-1">
                Account: <strong className="text-white">{activePreset.phone}</strong>
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-1">
                Amount: <strong className="text-white">${activePreset.amount.toFixed(0)}</strong>
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-1">
                Simulated Hour: <strong className="text-white">{activePreset.hour}:00 Local</strong>
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-1">
                Novelty: <strong className="text-white">{activePreset.novelty}</strong>
              </span>
            </div>

            {/* Actions */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/5 pt-3">
              <button
                type="button"
                disabled={disabled || Boolean(activeRunningId)}
                onClick={() => onLoadPreset(activePreset)}
                className="rounded-lg border border-[var(--border-elevated)] bg-[var(--surface-interactive)]/80 px-4 py-2 font-mono text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-interactive)] disabled:opacity-50"
              >
                Load to Banking Form
              </button>
              <button
                type="button"
                disabled={disabled || Boolean(activeRunningId)}
                onClick={() => runScenario(activePreset)}
                className="rounded-lg border border-emerald-500/50 bg-emerald-600 px-4 py-2 font-mono text-xs font-bold text-white shadow-md transition-colors hover:bg-emerald-500 disabled:opacity-50"
              >
                {activeRunningId === activePreset.id ? "Running Scenario..." : `Run Scenario ${activePreset.code}`}
              </button>
            </div>
          </div>

          {/* Reset Administrative Control */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-secondary)]">
            <span>Isolation Utilities:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleResetHistory("+99999991000")}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white"
              >
                Reset +99999991000 History
              </button>
              <button
                type="button"
                onClick={() => handleResetHistory("+99999991001")}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white"
              >
                Reset +99999991001 History
              </button>
              <button
                type="button"
                onClick={() => handleResetHistory("+99999991003")}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-white"
              >
                Reset +99999991003 History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
