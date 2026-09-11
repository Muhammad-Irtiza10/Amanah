"use client";

import React from "react";
import Link from "next/link";
import DecisionStateBadge from "@/components/DecisionStateBadge";
import EngineBranchBadge from "@/components/EngineBranchBadge";
import VelocityHistoryBadge from "@/components/VelocityHistoryBadge";
import type { DecisionResponse } from "@/lib/api";

interface DecisionRevealProps {
  decisionData: DecisionResponse;
  className?: string;
}

export default function DecisionReveal({
  decisionData,
  className = "",
}: DecisionRevealProps) {
  const {
    id,
    decision,
    risk_score,
    ensemble_proba,
    anomaly_score,
    driving_branch,
    signals_checked,
    velocity,
  } = decisionData;

  const isAutoencoderDriven = driving_branch === "autoencoder";

  return (
    <div
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-xl transition-all ${className}`}
    >
      {/* Top Banner: Decision & Forensic Deep Link */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex items-center gap-3">
          <DecisionStateBadge decision={decision} size="lg" />
          <div>
            <p className="font-mono text-xs text-[var(--text-secondary)]">
              Enforcement Verdict
            </p>
            <p className="font-mono text-sm font-bold tracking-tight text-[var(--text-primary)]">
              {decision === "approve"
                ? "Transaction Authorized"
                : decision === "step-up"
                ? "Additional Verification Required"
                : "Transaction Terminated"}
            </p>
          </div>
        </div>

        {/* Forensic deep link — displayed whenever response provided an id */}
        {id && (
          <Link
            href={`/transactions/${id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-elevated)]/70 bg-[var(--surface-interactive)]/60 px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] transition-all hover:border-emerald-500/50 hover:bg-[var(--surface-interactive)] hover:text-white"
          >
            <span>Inspect decision evidence</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        )}
      </div>

      {/* Dual-Branch Model Risk Decomposition */}
      <div className="my-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-secondary)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
            Dual-Branch Risk Decomposition
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[var(--text-secondary)]">Driving Branch:</span>
            <EngineBranchBadge branch={driving_branch} size="sm" />
          </div>
        </div>

        {/* Bifurcation layout */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Ensemble Branch */}
          <div className="rounded border border-blue-500/20 bg-blue-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium text-blue-400">
                Supervised Ensemble
              </span>
              <span className="text-[10px] text-[var(--text-secondary)]">SHAP Risk</span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-blue-200">
              {ensemble_proba.toFixed(3)}
            </p>
            <p className="text-[10px] text-[var(--text-secondary)]">
              XGBoost + Random Forest probability
            </p>
          </div>

          {/* Autoencoder Branch */}
          <div className="rounded border border-orange-500/20 bg-orange-500/5 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium text-orange-400">
                Unsupervised Autoencoder
              </span>
              <span className="text-[10px] text-[var(--text-secondary)]">Anomaly</span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-orange-200">
              {anomaly_score.toFixed(3)}
            </p>
            <p className="text-[10px] text-[var(--text-secondary)]">
              Latent reconstruction error ratio
            </p>
          </div>

          {/* Synthesized Risk Score */}
          <div className="rounded border border-[var(--border-elevated)]/80 bg-[var(--surface-interactive)]/40 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium text-[var(--text-secondary)]">
                Synthesized Risk
              </span>
              <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                max(E, A)
              </span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-white">
              {risk_score.toFixed(3)}
            </p>
            <p className="text-[10px] text-[var(--text-secondary)]">
              Governing ML risk threshold score
            </p>
          </div>
        </div>

        {/* Narrative indicator if autoencoder led the decision */}
        {isAutoencoderDriven && (
          <div className="mt-3 rounded border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs text-orange-200">
            <span className="font-mono font-bold">Novel behavioral anomaly detected: </span>
            <span>
              Unsupervised autoencoder detected structural irregularity exceeding normal baseline, driving enforcement.
            </span>
          </div>
        )}
      </div>

      {/* Velocity & Structuring Assessment */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-secondary)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">
              Structuring & Velocity Policy
            </span>
            <VelocityHistoryBadge status={velocity?.status ?? "available"} size="sm" />
          </div>
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
            {velocity?.count ?? 0} recent transfer{velocity?.count === 1 ? "" : "s"} in {velocity?.window_minutes ?? 60}m window
          </span>
        </div>

        {velocity?.escalated ? (
          <div className="mt-2.5 rounded border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
            <div className="flex items-center gap-2 font-mono font-bold">
              <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
              <span>Velocity Escalation Active</span>
            </div>
            <p className="mt-1 text-red-200">{velocity.note}</p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            {velocity?.note ?? "Velocity parameters remain within permissible historical limits. No policy escalation triggered."}
          </p>
        )}
      </div>

      {/* Footer Metrics */}
      <div className="mt-4 flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)]">
        <span>CAMARA Signals Requested: {signals_checked.length} of 5</span>
        {id && <span>Audit ID: #{id.slice(0, 8).toUpperCase()}</span>}
      </div>
    </div>
  );
}
