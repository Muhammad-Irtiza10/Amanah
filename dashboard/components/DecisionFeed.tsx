"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchTransactions, type TransactionRecord } from "@/lib/api";

const DECISION_STYLES: Record<string, string> = {
  approve: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  "step-up": "bg-amber-500/15 text-amber-400 border-amber-500/30",
  block: "bg-red-500/15 text-red-400 border-red-500/30",
};

const POLL_INTERVAL_MS = 5000;

export default function DecisionFeed() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchTransactions(50);
        if (!cancelled) {
          setTransactions(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load transactions");
        }
      }
    }

    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  if (error) {
    return (
      <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
        Couldn&apos;t reach the API: {error}
      </p>
    );
  }

  if (transactions.length === 0) {
    return <p className="text-sm text-neutral-500">No transactions yet.</p>;
  }

  return (
    <div className="divide-y divide-neutral-800 overflow-hidden rounded-lg border border-neutral-800">
      {transactions.map((txn) => (
        <Link
          key={txn.id}
          href={`/transactions/${txn.id}`}
          className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-neutral-900"
        >
          <div className="flex flex-col">
            <span className="font-mono text-sm text-neutral-200">{txn.phone_number}</span>
            <span className="text-xs text-neutral-500">
              {new Date(txn.created_at).toLocaleString()} · ${txn.amount.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-neutral-500">risk {txn.risk_score.toFixed(2)}</span>
            <span
              className={`rounded border px-2 py-1 text-xs font-medium tracking-wide uppercase ${DECISION_STYLES[txn.decision]}`}
            >
              {txn.decision}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
