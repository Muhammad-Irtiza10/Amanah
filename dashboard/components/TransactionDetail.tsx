"use client";

import React from "react";
import type { TransactionRecord } from "@/lib/api";
import DecisionStateBadge from "@/components/DecisionStateBadge";
import EngineBranchBadge from "@/components/EngineBranchBadge";
import SignalIndicator from "@/components/SignalIndicator";
import VelocityHistoryBadge from "@/components/VelocityHistoryBadge";
import ReasoningTrace from "@/components/ReasoningTrace";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";
import EvidenceSourceBadge from "@/components/EvidenceSourceBadge";


const ALL_CAMARA_SIGNALS = [
  { id: "sim_swap", name: "SIM Swap", desc: "Detects unauthorized SIM reissue" },
  { id: "device_swap", name: "Device Swap", desc: "IMEI change verification" },
  { id: "roaming", name: "Roaming Status", desc: "International roaming check" },
  { id: "reachability", name: "Device Reachability", desc: "Network connectivity check" },
  { id: "number_verification", name: "Number Verification", desc: "Subscriber MSISDN binding" },
];

export default function TransactionDetail({ transaction }: { transaction: TransactionRecord }) {
  const {
    id,
    created_at,
    phone_number,
    amount,
    hour_of_day,
    beneficiary_novelty,
    decision,
    risk_score,
    ensemble_proba,
    anomaly_score,
    driving_branch,
    signals_checked,
    signal_reasoning,
    velocity,
    signal_provenance,
  } = transaction;

  const requestedSet = new Set(signals_checked);
  const isUnusualHour = hour_of_day < 6 || hour_of_day >= 23;
  const isNovelBeneficiary = beneficiary_novelty >= 0.5;
  const isVelocityDriven = driving_branch === "velocity";
  const modelRisk = Math.max(ensemble_proba, anomaly_score);

  return (
    <StaggerGroup className="space-y-8">
      {/* ───────────────────────────────────────────────────────────
          1. CASE HEADER
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                Audit Record ID
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                #{id.toUpperCase()}
              </span>
            </div>
            <h1 className="mt-1 font-mono text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Forensic Investigation Dossier
            </h1>
            <p className="text-xs text-[var(--text-secondary)]" suppressHydrationWarning>
              Recorded at{" "}
              <time dateTime={created_at} suppressHydrationWarning>
                {new Date(created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
              </time>
            </p>
          </div>

          {/* Action Verdict & Badges */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Enforcement Disposition
              </span>
              <DecisionStateBadge decision={decision} size="lg" />
            </div>
          </div>
        </div>

        {/* Header KPI Row */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 p-3">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Transfer Amount
            </span>
            <span className="font-mono text-lg font-bold text-[var(--text-primary)]">
              ${amount.toFixed(2)}
            </span>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 p-3">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {isVelocityDriven ? "Policy-Adjusted Risk" : "Composite Risk Score"}
            </span>
            <span
              className={`font-mono text-lg font-bold ${
                risk_score >= 0.8
                  ? "text-red-400"
                  : risk_score >= 0.4
                  ? "text-amber-400"
                  : "text-emerald-400"
              }`}
            >
              {risk_score.toFixed(3)}
            </span>
            {isVelocityDriven && (
              <span className="mt-0.5 block font-mono text-[10px] text-[var(--text-secondary)]">
                Model baseline: {modelRisk.toFixed(3)}
              </span>
            )}
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 p-3">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Driving Engine Branch
            </span>
            <div className="mt-1">
              <EngineBranchBadge branch={driving_branch} size="md" />
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 p-3">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Velocity Persistence
            </span>
            <div className="mt-1">
              <VelocityHistoryBadge status={velocity?.status} size="md" />
            </div>
          </div>
        </div>
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          2. BANK CONTEXT (What did the bank know?)
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-lg">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            1. Bank Transaction Context
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Core financial and account attributes evaluated at transaction ingress.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Registered Mobile */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3.5">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Subscriber Mobile
            </span>
            <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
              {phone_number}
            </span>
            <span className="mt-1 block text-[11px] leading-tight text-[var(--text-secondary)]">
              Registered subscriber number used for CAMARA network verification.
            </span>
          </div>

          {/* Amount */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3.5">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Remittance Amount
            </span>
            <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
              ${amount.toFixed(2)}
            </span>
            <span className="mt-1 block text-[11px] text-[var(--text-secondary)]">
              Nominal outbound transfer value.
            </span>
          </div>

          {/* Transaction Hour */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3.5">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Transaction Timing
            </span>
            <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
              {String(hour_of_day).padStart(2, "0")}:00 local
            </span>
            <span
              className={`mt-1 block text-[11px] ${
                isUnusualHour ? "text-amber-400/90 font-medium" : "text-[var(--text-secondary)]"
              }`}
            >
              {isUnusualHour ? "Unusual-hour context (00:00–06:00)" : "Typical-hour context"}
            </span>
          </div>

          {/* Beneficiary Novelty */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3.5">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Beneficiary Novelty
            </span>
            <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
              {beneficiary_novelty.toFixed(2)}
            </span>
            <span
              className={`mt-1 block text-[11px] ${
                isNovelBeneficiary ? "text-amber-400/90 font-medium" : "text-[var(--text-secondary)]"
              }`}
            >
              {isNovelBeneficiary
                ? "Novel / New Beneficiary"
                : "Established / Lower-Novelty Beneficiary"}
            </span>
          </div>
        </div>
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          3. NETWORK EVIDENCE REQUEST (What did the agent request?)
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-lg">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                2. Requested Network Evidence
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                All 5 supported CAMARA signal types are displayed as the available evidence surface.
              </p>
            </div>
            <div className="rounded bg-[var(--surface-interactive)]/80 px-2.5 py-1 font-mono text-xs text-emerald-400 border border-emerald-500/20">
              {signals_checked.length} of 5 Signals Requested
            </div>
          </div>
        </div>

        {/* 5-Signal Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ALL_CAMARA_SIGNALS.map((sig) => {
            const isRequested = requestedSet.has(sig.id);
            const source = isRequested && signal_provenance ? signal_provenance[sig.id] : undefined;
            return (
              <div
                key={sig.id}
                className={`rounded-lg border p-3.5 transition-all ${
                  isRequested
                    ? "border-emerald-500/40 bg-emerald-500/10 shadow-[0_0_12px_rgba(16,185,129,0.1)]"
                    : "border-[var(--border-subtle)]/80 bg-[var(--surface-elevated)]/30 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <SignalIndicator
                    signal={sig.id}
                    state={isRequested ? "selected" : "idle"}
                    size="sm"
                  />
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase ${
                      isRequested ? "text-emerald-400" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {isRequested ? "Requested" : "Not requested"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                  {sig.desc}
                </p>
                {isRequested && (
                  <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">Source:</span>
                    <EvidenceSourceBadge source={source} size="xs" showMissingLabel />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-[var(--text-muted)] font-mono">
          Note: Signals selected by LangGraph router based on risk context. Evidence provenance reflects execution origin (Nokia NaC live vs. simulated fallback).
        </p>
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          4. DUAL-BRANCH RISK ENGINE (What did the ML models score?)
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-lg">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            3. Dual-Branch Risk Engine
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Parallel scoring by supervised classification and unsupervised anomaly reconstruction.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Branch A: Supervised Stacking Ensemble */}
          <div
            className={`rounded-lg border p-4.5 transition-all ${
              driving_branch === "ensemble"
                ? "border-blue-500/50 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                : "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-blue-400 uppercase">
                  Supervised Stacking Ensemble
                </span>
                <span className="block text-[10px] font-mono text-[var(--text-secondary)]">
                  XGBoost + RF + MLP → Logistic Regression
                </span>
              </div>
              {driving_branch === "ensemble" && (
                <span className="rounded bg-blue-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-300 border border-blue-500/30">
                  Driving Branch
                </span>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-white/5 pt-3">
              <span className="text-xs text-[var(--text-secondary)]">Ensemble Probability</span>
              <span className="font-mono text-xl font-bold text-[var(--text-primary)]">
                {ensemble_proba.toFixed(3)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Evaluates known fraud pattern signatures against historical training distributions.
            </p>
          </div>

          {/* Branch B: Unsupervised Autoencoder */}
          <div
            className={`rounded-lg border p-4.5 transition-all ${
              driving_branch === "autoencoder"
                ? "border-orange-500/50 bg-orange-500/10 shadow-[0_0_15px_rgba(249,115,22,0.15)]"
                : "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-orange-400 uppercase">
                  Autoencoder Anomaly Detector
                </span>
                <span className="block text-[10px] font-mono text-[var(--text-secondary)]">
                  Latent Reconstruction Error vs Distribution Threshold
                </span>
              </div>
              {driving_branch === "autoencoder" && (
                <span className="rounded bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-orange-300 border border-orange-500/30">
                  Driving Branch
                </span>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-white/5 pt-3">
              <span className="text-xs text-[var(--text-secondary)]">Anomaly Score</span>
              <span className="font-mono text-xl font-bold text-[var(--text-primary)]">
                {anomaly_score.toFixed(3)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Catches zero-day, unlabelled, or out-of-distribution behavioral shifts where supervised models lack priors.
            </p>
          </div>
        </div>

        {/* Composite Output Banner */}
        {isVelocityDriven ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-500/30 bg-teal-500/10 p-3.5 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[var(--text-secondary)]">
                Model Risk: <strong className="text-white">{modelRisk.toFixed(3)}</strong>
              </span>
              <span className="text-[var(--text-muted)]">→</span>
              <span className="text-amber-300">
                Policy-Adjusted Final Risk: <strong className="text-white font-bold">{risk_score.toFixed(3)}</strong>
              </span>
            </div>
            <span className="text-[var(--text-secondary)]">
              Enforcement Driver: <strong className="text-teal-300">Velocity Policy</strong>
            </span>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/60 p-3 font-mono text-xs">
            <span className="text-[var(--text-secondary)]">
              Resolved Risk Score: <strong className="text-white">{risk_score.toFixed(3)}</strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Enforcement Driver: <strong className="text-emerald-400">{driving_branch}</strong>
            </span>
          </div>
        )}
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          5. VELOCITY & STRUCTURING POLICY (Did velocity change it?)
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-lg">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                4. Velocity Policy & Structuring Check
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Analysis of rapid sequential smurfing attempts across the subscriber temporal window.
              </p>
            </div>
            <VelocityHistoryBadge status={velocity?.status} size="sm" />
          </div>
        </div>

        {/* Velocity Metrics Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Window Count
            </span>
            <span className="font-mono text-base font-bold text-[var(--text-primary)]">
              {velocity?.count ?? 0} transfers
            </span>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Cumulative Amount
            </span>
            <span className="font-mono text-base font-bold text-[var(--text-primary)]">
              ${(velocity?.total_amount ?? 0).toFixed(2)}
            </span>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-3 col-span-2 sm:col-span-1">
            <span className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Evaluation Window
            </span>
            <span className="font-mono text-base font-bold text-[var(--text-primary)]">
              {velocity?.window_minutes !== undefined && velocity?.window_minutes !== null
                ? velocity.window_minutes === 60
                  ? "60 minutes / 1 hour"
                  : `${velocity.window_minutes} minutes`
                : "Unavailable"}
            </span>
          </div>
        </div>

        {/* Velocity Policy Escalation Callout */}
        {velocity?.escalated ? (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4">
            <div className="flex items-center gap-2 text-red-400 font-mono text-xs font-bold uppercase">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Policy Intervention: Structuring Rule Triggered</span>
            </div>
            <p className="mt-1.5 text-xs text-red-200 leading-relaxed">
              {velocity.note}
            </p>
            <p className="mt-2 text-[11px] text-red-300/80 font-mono">
              Policy Engine Action: Overrode baseline model risk ({modelRisk.toFixed(3)}) and escalated verdict to BLOCK ({risk_score.toFixed(3)}).
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/30 p-3.5 text-xs text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-secondary)]">
              Velocity Status: Normal.{" "}
            </span>
            {velocity?.note ?? "Velocity parameters remain within permissible historical limits. No policy escalation triggered."}
          </div>
        )}
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          6. MODEL EVIDENCE TRACE (SHAP Attribution)
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="space-y-2">
        <div className="px-1">
          <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            5. Model Evidence Trace
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Ranked SHAP feature attributions and autoencoder reconstruction error ratio.
          </p>
        </div>
        <ReasoningTrace transaction={transaction} />
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          7. AGENT SIGNAL-SELECTION RATIONALE
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-lg">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            6. Agent Signal-Selection Rationale
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Application-generated reasoning returned by Amanah LangGraph orchestrator.
          </p>
        </div>

        <div className="mt-4 rounded-lg border border-[var(--border-subtle)]/80 bg-[var(--surface-elevated)]/50 p-4">
          <p className="font-mono text-xs leading-relaxed text-[var(--text-primary)]">
            {signal_reasoning || "No explicit rationale logged for this transaction."}
          </p>
        </div>
      </section>
      </StaggerItem>

      {/* ───────────────────────────────────────────────────────────
          8. FINAL DECISION & AUDIT RECORD
          ─────────────────────────────────────────────────────────── */}
      <StaggerItem>
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-lg">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)] uppercase">
            7. Final Decision & Audit Record
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Auditable disposition summary for institutional fraud operations.
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 p-4">
          <div>
            <span className="block font-mono text-xs text-[var(--text-secondary)]">
              Audit Record ID: #{id}
            </span>
            <span className="block text-xs text-[var(--text-muted)]">
              Network Footprint: {signals_checked.length} of 5 signals requested · Engine Branch: {driving_branch}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              Final Verdict:
            </span>
            <DecisionStateBadge decision={decision} size="md" />
          </div>
        </div>
      </section>
      </StaggerItem>
    </StaggerGroup>
  );
}
