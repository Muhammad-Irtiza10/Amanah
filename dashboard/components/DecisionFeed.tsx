"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, useMemo } from "react";
import { fetchTransactions, type TransactionRecord, type Decision } from "@/lib/api";
import DecisionStateBadge from "@/components/DecisionStateBadge";
import EngineBranchBadge from "@/components/EngineBranchBadge";
import SignalFootprint from "@/components/SignalFootprint";

const POLL_INTERVAL_MS = 5000;

interface DecisionFeedProps {
  filterDecision?: Decision | "all";
  searchQuery?: string;
  onStatsUpdate?: (stats: {
    totalLoaded: number;
    blocked: number;
    stepUp: number;
    approved: number;
    escalated: number;
  }) => void;
}

export default function DecisionFeed({
  filterDecision = "all",
  searchQuery = "",
  onStatsUpdate,
}: DecisionFeedProps) {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [fetchState, setFetchState] = useState<"idle" | "fetching" | "updated" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [newlyArrivedIds, setNewlyArrivedIds] = useState<Set<string>>(new Set());

  // Ref tracking seen transaction IDs to distinguish initial load from live arrivals
  const knownIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedInitialRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setFetchState("fetching");
      try {
        const data = await fetchTransactions(50);
        if (cancelled) return;

        // Process arrival highlights
        if (!hasLoadedInitialRef.current) {
          // Initial load: seed known IDs without animating
          const initialSet = new Set(data.map((t) => t.id));
          knownIdsRef.current = initialSet;
          hasLoadedInitialRef.current = true;
        } else {
          // Subsequent poll: find genuinely new transactions
          const newIds = new Set<string>();
          for (const item of data) {
            if (!knownIdsRef.current.has(item.id)) {
              newIds.add(item.id);
              knownIdsRef.current.add(item.id);
            }
          }

          if (newIds.size > 0) {
            setNewlyArrivedIds(newIds);
            // Settle entrance highlight after 1200ms
            setTimeout(() => {
              if (!cancelled) {
                setNewlyArrivedIds(new Set());
              }
            }, 1200);
          }
        }

        setTransactions(data);
        setFetchState("updated");
        setErrorMessage(null);
      } catch (err) {
        if (!cancelled) {
          setFetchState("error");
          setErrorMessage(
            err instanceof Error ? err.message : "Connection unavailable"
          );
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

  // Compute stats over currently loaded feed slice
  useEffect(() => {
    if (!onStatsUpdate) return;
    const stats = {
      totalLoaded: transactions.length,
      blocked: transactions.filter((t) => t.decision === "block").length,
      stepUp: transactions.filter((t) => t.decision === "step-up").length,
      approved: transactions.filter((t) => t.decision === "approve").length,
      escalated: transactions.filter((t) => t.velocity?.escalated).length,
    };
    onStatsUpdate(stats);
  }, [transactions, onStatsUpdate]);

  // Client-side filtering
  const filteredTransactions = useMemo(() => {
    return transactions.filter((txn) => {
      if (filterDecision !== "all" && txn.decision !== filterDecision) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesPhone = txn.phone_number.toLowerCase().includes(q);
        const matchesId = txn.id.toLowerCase().includes(q);
        if (!matchesPhone && !matchesId) return false;
      }
      return true;
    });
  }, [transactions, filterDecision, searchQuery]);

  return (
    <div className="space-y-3">
      {/* Feed Status & Truthful State Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          {fetchState === "fetching" ? (
            <>
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span>Refreshing feed…</span>
            </>
          ) : fetchState === "error" ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span className="text-amber-400/90">
                Feed unavailable · Retrying every 5s ({errorMessage})
              </span>
            </>
          ) : (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/70" />
              <span>Auto-refresh · every 5s</span>
            </>
          )}
        </div>
        <div className="text-[11px] text-[var(--text-muted)]">
          Showing {filteredTransactions.length} of {transactions.length} loaded records
        </div>
      </div>

      {/* Main Feed Container */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-8 text-center">
          <p className="font-mono text-sm text-[var(--text-secondary)]">
            {transactions.length === 0
              ? "No transactions recorded in current feed."
              : "No transactions match the selected filter criteria."}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Transactions submitted via Verification Sandbox or API will appear in real time.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 shadow-lg">
          <div className="divide-y divide-[var(--border-subtle)]" role="feed" aria-busy={fetchState === "fetching"}>
            {filteredTransactions.map((txn) => {
              const isNewlyArrived = newlyArrivedIds.has(txn.id);

              return (
                <motion.div
                  key={txn.id}
                  layout
                  initial={{ opacity: 0, y: -10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                <Link
                  href={`/transactions/${txn.id}`}
                  className={`group relative flex flex-col gap-3 p-4 transition-all hover:bg-[var(--surface-interactive)] sm:flex-row sm:items-center sm:justify-between ${
                    isNewlyArrived
                      ? "bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/40"
                      : ""
                  }`}
                  aria-label={`Transaction ${txn.id}, ${txn.phone_number}, ${txn.decision}, risk ${txn.risk_score.toFixed(3)}`}
                >
                  {/* Left: Audit ID, Time, Registered Mobile, Amount */}
                  <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1.5">
                    {/* Timestamp & ID */}
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]" suppressHydrationWarning>
                          {new Date(txn.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          #{txn.id.slice(0, 8).toUpperCase()}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-white">
                        {txn.phone_number}
                      </span>
                    </div>

                    {/* Amount */}
                    <div className="sm:ml-auto md:ml-2">
                      <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                        ${txn.amount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Middle: Footprint, Driving Branch, Policy Tag */}
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {/* Compact Signal Footprint */}
                    <SignalFootprint
                      signalsChecked={txn.signals_checked}
                      signalProvenance={txn.signal_provenance}
                      size="sm"
                    />

                    {/* Driving Branch */}
                    <EngineBranchBadge branch={txn.driving_branch} size="sm" />

                    {/* Velocity Policy Tag if Escalated */}
                    {txn.velocity?.escalated && (
                      <span
                        className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-300"
                        title={txn.velocity.note ?? "Policy Escalation Active"}
                      >
                        <span className="h-1 w-1 rounded-full bg-amber-400" />
                        Escalated
                      </span>
                    )}
                  </div>

                  {/* Right: Risk Score & Decision Badge */}
                  <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-2 sm:border-t-0 sm:pt-0">
                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                      risk{" "}
                      <span
                        className={`font-semibold ${
                          txn.risk_score >= 0.8
                            ? "text-red-400"
                            : txn.risk_score >= 0.4
                            ? "text-amber-400"
                            : "text-emerald-400"
                        }`}
                      >
                        {txn.risk_score.toFixed(3)}
                      </span>
                    </span>

                    <DecisionStateBadge
                      decision={txn.decision}
                      size="sm"
                      className="shrink-0"
                    />

                    {/* Chevron Indicator */}
                    <svg
                      className="hidden h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text-secondary)] sm:block"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
