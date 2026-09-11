"use client";

import { motion } from "framer-motion";
import React, { useState, type FormEvent } from "react";
import { submitTransaction, type DecisionResponse, type TransactionRequest } from "@/lib/api";
import AdaptiveSignalRail from "@/components/verify/AdaptiveSignalRail";
import TransactionJourney, { type JourneyStageState } from "@/components/verify/TransactionJourney";
import DecisionReveal from "@/components/verify/DecisionReveal";
import JudgeDemoDock, { type ScenarioPreset } from "@/components/verify/JudgeDemoDock";
import { FadeIn } from "@/components/motion/FadeIn";

export default function VerifyPage() {
  // Customer Banking Form State
  const [phone, setPhone] = useState("+99999991001");
  const [amount, setAmount] = useState("75");
  const [isNewRecipient, setIsNewRecipient] = useState(false);
  const [customHour, setCustomHour] = useState<number | null>(null);
  const [isPresetActive, setIsPresetActive] = useState(false);

  // Execution & Telemetry State
  const [inFlight, setInFlight] = useState(false);
  const [result, setResult] = useState<DecisionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Derive Journey Stage
  const journeyState: JourneyStageState = inFlight
    ? "processing"
    : result
    ? "resolved"
    : "idle";

  // Formatted display amount for CTA
  const numericAmount = parseFloat(amount);
  const formattedAmount =
    isNaN(numericAmount) || numericAmount <= 0
      ? "0"
      : numericAmount.toLocaleString("en-US");

  // Handle standard customer form submission
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (inFlight) return;

    setError(null);
    setInFlight(true);

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please specify a valid transfer amount.");
      setInFlight(false);
      return;
    }

    const payload: TransactionRequest = {
      phone_number: phone.trim(),
      amount: parsedAmount,
      hour_of_day: customHour ?? new Date().getHours(),
      beneficiary_novelty: isNewRecipient ? 0.90 : 0.05,
    };

    try {
      const decision = await submitTransaction(payload);
      setResult(decision);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to execute transaction verification");
    } finally {
      setInFlight(false);
    }
  }

  // Handle Preset Selection from Judge Demo Dock
  function handleLoadPreset(preset: ScenarioPreset) {
    setPhone(preset.phone);
    setAmount(String(preset.amount));
    setIsNewRecipient(preset.novelty >= 0.5);
    setCustomHour(preset.hour);
    setIsPresetActive(true);
    setError(null);
  }

  // Handle Scenario Auto-Execution Start
  function handleScenarioStart() {
    setInFlight(true);
    setError(null);
  }

  // Handle Scenario Execution Complete
  function handleScenarioComplete(data: DecisionResponse) {
    setResult(data);
    setInFlight(false);
  }

  function handleResetForm() {
    setResult(null);
    setError(null);
    setCustomHour(null);
    setIsPresetActive(false);
  }

  return (
    <main className="mx-auto w-full max-w-[1700px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <FadeIn className="mb-8">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Secure Remittance Verification Sandbox
        </div>
        <h1 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Adaptive Network Risk Verification
        </h1>
        <p className="mt-1.5 max-w-3xl text-xs text-[var(--text-secondary)] sm:text-sm">
          Simulate high-assurance payments with CAMARA telecom intelligence. Evaluates SIM swap recency,
          device hardware binding, and roaming state via dual-branch ML with velocity structuring protection.
        </p>
      </FadeIn>

      {/* Judge Presentation Mode — first thing on the page so the scripted
          scenarios are the entry point, not something to scroll for. */}
      <FadeIn className="mb-8">
        <JudgeDemoDock
          onLoadPreset={handleLoadPreset}
          onExecutionStart={handleScenarioStart}
          onExecutionComplete={handleScenarioComplete}
          onError={(msg) => setError(msg)}
          disabled={inFlight}
        />
      </FadeIn>

      {/* Main Coordinated Workspace Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Customer Banking Remittance Interface (5 Cols on LG) */}
        <FadeIn className="lg:col-span-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-6 shadow-xl">
            {/* Header: Customer Banking typography */}
            <div className="mb-6 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Direct Remittance
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Institutional Cross-Border Transfer
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isPresetActive && (
                  <span className="rounded bg-[var(--surface-interactive)]/80 px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    Demo preset loaded
                  </span>
                )}
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                  Amanah Protected
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Account Mobile (Subscriber Telemetry Binding) */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Account Mobile (Registered SIM)
                </label>
                <div className="relative mt-1">
                  <input
                    type="tel"
                    required
                    disabled={inFlight}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setIsPresetActive(false);
                    }}
                    placeholder="+99999991001"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-secondary)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50"
                  />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Registered subscriber number used for CAMARA network verification.
                </p>
              </div>

              {/* Transfer Amount ($ USD) */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Transfer Amount ($ USD)
                </label>
                <div className="relative mt-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 font-mono text-sm text-[var(--text-secondary)]">
                    $
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    disabled={inFlight}
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setIsPresetActive(false);
                    }}
                    placeholder="75.00"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-secondary)] pl-8 pr-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] transition-colors focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Beneficiary Relationship (Customer Banking Language) */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Beneficiary Relationship
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={inFlight}
                    onClick={() => {
                      setIsNewRecipient(false);
                      setIsPresetActive(false);
                    }}
                    className={`rounded-lg border px-3.5 py-2.5 text-left transition-all ${
                      !isNewRecipient
                        ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300 font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 text-[var(--text-secondary)] hover:border-[var(--border-elevated)] hover:text-[var(--text-primary)]"
                    } disabled:opacity-50`}
                  >
                    <p className="text-xs font-medium">Known Recipient</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">Established contact</p>
                  </button>

                  <button
                    type="button"
                    disabled={inFlight}
                    onClick={() => {
                      setIsNewRecipient(true);
                      setIsPresetActive(false);
                    }}
                    className={`rounded-lg border px-3.5 py-2.5 text-left transition-all ${
                      isNewRecipient
                        ? "border-orange-500/50 bg-orange-500/10 text-orange-300 font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 text-[var(--text-secondary)] hover:border-[var(--border-elevated)] hover:text-[var(--text-primary)]"
                    } disabled:opacity-50`}
                  >
                    <p className="text-xs font-medium">New Recipient</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">First-time transfer</p>
                  </button>
                </div>
              </div>

              {/* Error Banner */}
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              {/* Contextual Banking CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={inFlight}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-50"
                >
                  {inFlight ? "Assessing Network Evidence..." : `Send $${formattedAmount}`}
                </button>
                <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/70" />
                  <span>Protected by Amanah Adaptive Intelligence</span>
                </div>
              </div>
            </form>

            {/* Post-Resolution Actions */}
            {result && (
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-4 text-center">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="text-xs text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
                >
                  Clear & Prepare Another Transfer
                </button>
              </div>
            )}
          </div>
        </FadeIn>

        {/* Right Column: Amanah Network Intelligence (7 Cols on LG) */}
        <FadeIn delay={0.1} className="space-y-6 lg:col-span-7">
          {/* Continuous Connected Journey Timeline */}
          <TransactionJourney
            stageState={journeyState}
            decision={result?.decision}
            signalsCount={result?.signals_checked.length}
            drivingBranch={result?.driving_branch}
          />

          {/* Signature Adaptive CAMARA Signal Rail */}
          <AdaptiveSignalRail
            signalsChecked={result?.signals_checked}
            signalProvenance={result?.signal_provenance}
            isInFlight={inFlight}
            hasEvaluated={Boolean(result)}
            signalReasoning={result?.signal_reasoning}
          />

          {/* Verdict and Forensic Risk Decomposition */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <DecisionReveal decisionData={result} />
            </motion.div>
          )}
        </FadeIn>
      </div>

    </main>
  );
}
