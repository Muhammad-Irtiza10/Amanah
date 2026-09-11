"use client";

import React from "react";
import SignalIndicator from "@/components/SignalIndicator";
import EvidenceSourceBadge from "@/components/EvidenceSourceBadge";
import type { SignalSource } from "@/lib/api";

interface AdaptiveSignalRailProps {
  signalsChecked?: string[];
  signalProvenance?: Record<string, SignalSource>;
  isInFlight?: boolean;
  hasEvaluated?: boolean;
  signalReasoning?: string;
  className?: string;
}

const ALL_SIGNALS = [
  { id: "sim_swap", name: "SIM Swap", role: "Carrier Lifecycle", short: "SIM" },
  { id: "device_swap", name: "Device Swap", role: "Hardware Binding", short: "DEV" },
  { id: "roaming", name: "Roaming Status", role: "Location Context", short: "ROAM" },
  { id: "reachability", name: "Device Reachability", role: "Network Connectivity", short: "REACH" },
  { id: "number_verification", name: "Number Verification", role: "Identity Confirmation", short: "NUM" },
];

export default function AdaptiveSignalRail({
  signalsChecked = [],
  signalProvenance,
  isInFlight = false,
  hasEvaluated = false,
  signalReasoning,
  className = "",
}: AdaptiveSignalRailProps) {
  const selectedCount = hasEvaluated ? signalsChecked.length : 0;

  return (
    <div
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-5 shadow-xl transition-all ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Adaptive CAMARA Orchestration Rail
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
              isInFlight
                ? "border border-amber-500/30 bg-amber-500/10 text-amber-300 animate-pulse"
                : hasEvaluated
                ? selectedCount >= 4
                  ? "border border-red-500/40 bg-red-500/15 text-red-300 font-bold"
                  : selectedCount === 1
                  ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border border-blue-500/40 bg-blue-500/15 text-blue-300"
                : "border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            {isInFlight
              ? "Routing queries..."
              : hasEvaluated
              ? `${selectedCount} of 5 signals selected`
              : "Standby"}
          </span>
        </div>
      </div>

      {/* Agent Routing Reasoning Banner */}
      {hasEvaluated && signalReasoning && (
        <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs text-[var(--text-secondary)]">
          <span className="font-mono font-semibold text-emerald-400">Agent Policy: </span>
          <span>{signalReasoning}</span>
        </div>
      )}

      {/* Signature Integration Beam Visualization */}
      <div className="mt-5">
        {/* Desktop / Tablet Diagram View (MD and above) */}
        <div className="hidden sm:block">
          <div className="grid grid-cols-12 items-center gap-2">
            {/* Left Node: Orchestration Agent */}
            <div className="col-span-4 flex flex-col items-center justify-center rounded-xl border border-[var(--border-elevated)]/80 bg-[var(--surface-elevated)]/90 p-4 text-center shadow-lg">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-500/15 text-emerald-400 font-mono text-sm font-bold shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                AI
              </div>
              <p className="mt-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Orchestrator
              </p>
              <p className="text-[10px] text-[var(--text-secondary)]">
                LangGraph Router
              </p>
              <div className="mt-2 rounded bg-[var(--surface-interactive)]/80 px-2 py-0.5 font-mono text-[9px] text-[var(--text-secondary)]">
                {isInFlight ? "Evaluating risk..." : hasEvaluated ? `${selectedCount} Requested` : "Idle"}
              </div>
            </div>

            {/* Middle: SVG Directional Beam Fan-Out */}
            <div className="col-span-2 flex h-64 items-center justify-center">
              <svg
                viewBox="0 0 100 240"
                className="h-full w-full overflow-visible"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {/* 5 Directional Beams from (0, 120) to (100, y_i) */}
                {ALL_SIGNALS.map((sig, i) => {
                  const targetY = 24 + i * 48; // 24, 72, 120, 168, 216
                  const isSelected = hasEvaluated && signalsChecked.includes(sig.id);
                  const isPending = isInFlight;

                  return (
                    <g key={sig.id}>
                      <path
                        d={`M 0 120 C 45 120, 55 ${targetY}, 100 ${targetY}`}
                        stroke={
                          isSelected
                            ? "#10b981"
                            : isPending
                            ? "rgba(16, 185, 129, 0.3)"
                            : "rgba(255, 255, 255, 0.08)"
                        }
                        strokeWidth={isSelected ? 2.5 : isPending ? 1.5 : 1}
                        strokeDasharray={isSelected ? "none" : isPending ? "3 3" : "2 2"}
                        className="transition-all duration-500"
                      />
                      {isSelected && (
                        <circle
                          cx="100"
                          cy={targetY}
                          r="3"
                          fill="#10b981"
                          className="animate-pulse"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Right: The 5 Target Signal Endpoints */}
            <div className="col-span-6 space-y-2">
              {ALL_SIGNALS.map((sig) => {
                const isSelected = hasEvaluated && signalsChecked.includes(sig.id);
                const isNotRequested = hasEvaluated && !signalsChecked.includes(sig.id);

                return (
                  <div
                    key={sig.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 transition-all ${
                      isSelected
                        ? "border-emerald-500/50 bg-emerald-500/15 shadow-[0_0_14px_rgba(16,185,129,0.12)] text-white"
                        : isNotRequested
                        ? "border-[var(--border-subtle)]/40 bg-[var(--surface-elevated)]/20 opacity-40 text-[var(--text-muted)]"
                        : isInFlight
                        ? "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 animate-pulse text-[var(--text-secondary)]"
                        : "border-[var(--border-subtle)]/80 bg-[var(--surface-elevated)]/40 text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <SignalIndicator
                        signal={sig.id}
                        state={isSelected ? "selected" : "idle"}
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                          {sig.name}
                        </span>
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {sig.role}
                        </span>
                      </div>
                    </div>

                    <div className="text-right flex items-center justify-end gap-1.5">
                      {isSelected ? (
                        <>
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                            SELECTED
                          </span>
                          {signalProvenance?.[sig.id] && (
                            <EvidenceSourceBadge source={signalProvenance[sig.id]} size="xs" />
                          )}
                        </>
                      ) : isNotRequested ? (
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          Not requested
                        </span>
                      ) : isInFlight ? (
                        <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                          ...
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          Standby
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile Viewport Compact Layout (under SM) */}
        <div className="space-y-2 sm:hidden">
          <div className="mb-2 flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/70 p-2.5">
            <span className="font-mono text-xs font-bold text-[var(--text-secondary)]">
              Agent Orchestration Status:
            </span>
            <span className="font-mono text-xs text-emerald-400 font-semibold">
              {isInFlight ? "Routing..." : hasEvaluated ? `${selectedCount}/5 Queried` : "Ready"}
            </span>
          </div>

          {ALL_SIGNALS.map((sig) => {
            const isSelected = hasEvaluated && signalsChecked.includes(sig.id);
            const isNotRequested = hasEvaluated && !signalsChecked.includes(sig.id);

            return (
              <div
                key={sig.id}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 transition-all ${
                  isSelected
                    ? "border-emerald-500/50 bg-emerald-500/15 text-white"
                    : isNotRequested
                    ? "border-[var(--border-subtle)]/40 bg-[var(--surface-elevated)]/20 opacity-40 text-[var(--text-muted)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 text-[var(--text-secondary)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <SignalIndicator signal={sig.id} state={isSelected ? "selected" : "idle"} size="sm" />
                  <span className="font-mono text-xs font-medium text-[var(--text-primary)]">
                    {sig.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isSelected ? (
                    <>
                      <span className="font-mono text-[10px] font-bold text-emerald-400">
                        SELECTED
                      </span>
                      {signalProvenance?.[sig.id] && (
                        <EvidenceSourceBadge source={signalProvenance[sig.id]} size="xs" />
                      )}
                    </>
                  ) : isNotRequested ? (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      Not requested
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      Standby
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer explaining Projector Visual Language */}
      <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 font-mono text-[10px] text-[var(--text-muted)]">
        <span>CAMARA Open Gateway API Standard</span>
        <span>Downstream: Dual-Branch Risk Engine</span>
      </div>
    </div>
  );
}
