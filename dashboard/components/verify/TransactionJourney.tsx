"use client";

import React from "react";

export type JourneyStageState = "idle" | "processing" | "resolved";

interface TransactionJourneyProps {
  stageState: JourneyStageState;
  decision?: "approve" | "step-up" | "block";
  signalsCount?: number;
  drivingBranch?: string;
  className?: string;
}

const STAGES = [
  { id: "context", number: "1", title: "Context", subtitle: "Remittance Params" },
  { id: "network", number: "2", title: "Network", subtitle: "CAMARA Routing" },
  { id: "engine", number: "3", title: "Risk Engine", subtitle: "Dual-Branch ML" },
  { id: "velocity", number: "4", title: "Velocity", subtitle: "Structuring Policy" },
  { id: "verdict", number: "5", title: "Verdict", subtitle: "Enforcement" },
];

export default function TransactionJourney({
  stageState,
  decision,
  signalsCount = 0,
  drivingBranch,
  className = "",
}: TransactionJourneyProps) {
  const isProcessing = stageState === "processing";
  const isResolved = stageState === "resolved";

  return (
    <div
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4 shadow-xl ${className}`}
    >
      {/* Header & Overall Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Verification Pipeline
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
          {isProcessing
            ? "Assessing live context..."
            : isResolved
            ? "Decision trace resolved"
            : "Standby"}
        </span>
      </div>

      {/* In-Flight Truthful Message */}
      {isProcessing && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="font-medium text-emerald-300">
            Amanah is assessing transaction context and network evidence.
          </span>
        </div>
      )}

      {/* Connected Continuous Rail */}
      <div className="mt-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-1.5">
          {STAGES.map((stage, idx) => {
            let stateBadge = "text-[var(--text-muted)] border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40";
            let dotColor = "bg-[var(--text-muted)]";
            let detail = stage.subtitle;

            if (isProcessing) {
              stateBadge = "text-emerald-300 border-emerald-500/30 bg-emerald-500/5 animate-pulse";
              dotColor = "bg-emerald-400";
              detail = "Evaluating...";
            } else if (isResolved) {
              stateBadge = "text-emerald-200 border-emerald-500/30 bg-emerald-500/10";
              dotColor = "bg-emerald-400";

              if (stage.id === "context") detail = "Captured";
              else if (stage.id === "network") detail = `${signalsCount} queried`;
              else if (stage.id === "engine") detail = drivingBranch ? `${drivingBranch} led` : "Evaluated";
              else if (stage.id === "velocity") detail = "Policy checked";
              else if (stage.id === "verdict") {
                detail = decision?.toUpperCase() ?? "Resolved";
                if (decision === "block") {
                  stateBadge = "text-red-300 border-red-500/40 bg-red-500/15";
                  dotColor = "bg-red-400";
                } else if (decision === "step-up") {
                  stateBadge = "text-amber-300 border-amber-500/40 bg-amber-500/15";
                  dotColor = "bg-amber-400";
                }
              }
            }

            return (
              <div
                key={stage.id}
                className={`relative flex flex-col justify-between rounded-lg border p-2.5 transition-all ${stateBadge}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-[var(--text-secondary)]">
                    0{idx + 1}
                  </span>
                  <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                </div>
                <div className="mt-1.5">
                  <p className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {stage.title}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                    {detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
