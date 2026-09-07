"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { clearPhoneNumberHistory, submitTransaction, type DecisionResponse } from "@/lib/api";

type Stage = "form" | "verifying" | "result";

const RESULT_COPY: Record<string, { title: string; tone: string }> = {
  approve: { title: "Transfer approved", tone: "text-emerald-400" },
  "step-up": { title: "Extra verification needed", tone: "text-amber-400" },
  block: { title: "Transfer blocked", tone: "text-red-400" },
};

export default function VerifyPage() {
  const [stage, setStage] = useState<Stage>("form");
  const [phoneNumber, setPhoneNumber] = useState("+99999991000");
  const [amount, setAmount] = useState("250");
  const [isNewRecipient, setIsNewRecipient] = useState(false);
  const [result, setResult] = useState<DecisionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clearStatus, setClearStatus] = useState<string | null>(null);

  async function handleClearHistory() {
    setClearStatus(null);
    try {
      const deleted = await clearPhoneNumberHistory(phoneNumber);
      setClearStatus(`Cleared ${deleted} past transaction${deleted === 1 ? "" : "s"} for this number.`);
    } catch (err) {
      setClearStatus(err instanceof Error ? err.message : "Failed to clear history");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStage("verifying");
    setError(null);
    try {
      const decision = await submitTransaction({
        phone_number: phoneNumber,
        amount: parseFloat(amount),
        hour_of_day: new Date().getHours(),
        beneficiary_novelty: isNewRecipient ? 0.9 : 0.1,
      });
      setResult(decision);
      setStage("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStage("form");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      {stage === "form" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <h1 className="text-xl font-semibold text-neutral-100">Send money</h1>
          <label className="block text-sm text-neutral-400">
            Phone number
            <input
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-neutral-100"
            />
          </label>
          <label className="block text-sm text-neutral-400">
            Amount
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-neutral-100"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-400">
            <input
              type="checkbox"
              checked={isNewRecipient}
              onChange={(e) => setIsNewRecipient(e.target.checked)}
            />
            This is a new recipient
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            className="w-full rounded bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500"
          >
            Send transfer
          </button>

          <div className="border-t border-neutral-800 pt-4">
            <p className="mb-1.5 text-xs text-neutral-600">
              Testing tool — not part of the end-user flow. Resets this number&apos;s
              recent-activity history, so repeated test transfers (e.g. for the
              structuring/velocity demo) start from zero every time.
            </p>
            <button
              type="button"
              onClick={handleClearHistory}
              className="text-xs text-neutral-500 underline hover:text-neutral-300"
            >
              Clear history for {phoneNumber || "this number"}
            </button>
            {clearStatus && <p className="mt-1 text-xs text-neutral-500">{clearStatus}</p>}
          </div>
        </form>
      )}

      {stage === "verifying" && (
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-700 border-t-emerald-500" />
          <p className="text-neutral-400">Verifying your transaction…</p>
        </div>
      )}

      {stage === "result" && result && (
        <div className="space-y-3 text-center">
          <p className={`text-xl font-semibold ${RESULT_COPY[result.decision].tone}`}>
            {RESULT_COPY[result.decision].title}
          </p>
          {result.decision === "step-up" && (
            <p className="text-sm text-neutral-400">
              We need to confirm this is really you before sending.
            </p>
          )}

          {result.id && (
            <Link
              href={`/transactions/${result.id}`}
              className="mt-2 inline-block text-sm text-neutral-300 underline hover:text-neutral-100"
            >
              See why →
            </Link>
          )}

          <button
            onClick={() => setStage("form")}
            className="mt-4 block text-sm text-neutral-500 underline hover:text-neutral-300"
          >
            Send another transfer
          </button>
        </div>
      )}
    </main>
  );
}
