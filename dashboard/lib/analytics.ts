// Pure aggregation helpers for the /analytics page. No React, no fetching —
// just TransactionRecord[] in, chart-ready data out.

import type { Decision, DrivingBranch, TransactionRecord } from "@/lib/api";

export const DECISION_ORDER: Decision[] = ["approve", "step-up", "block"];

export interface DecisionCount {
  decision: Decision;
  count: number;
}

export function decisionBreakdown(transactions: TransactionRecord[]): DecisionCount[] {
  const counts: Record<Decision, number> = { approve: 0, "step-up": 0, block: 0 };
  for (const txn of transactions) counts[txn.decision] += 1;
  return DECISION_ORDER.map((decision) => ({ decision, count: counts[decision] }));
}

export interface DailyBucket {
  date: string; // YYYY-MM-DD
  approve: number;
  "step-up": number;
  block: number;
}

export function dailyBuckets(transactions: TransactionRecord[], days: number): DailyBucket[] {
  const buckets = new Map<string, DailyBucket>();
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, { date: key, approve: 0, "step-up": 0, block: 0 });
  }

  for (const txn of transactions) {
    const key = txn.created_at.slice(0, 10);
    const bucket = buckets.get(key);
    if (bucket) bucket[txn.decision] += 1;
  }

  return Array.from(buckets.values());
}

export interface BranchCount {
  branch: DrivingBranch;
  count: number;
}

// "none" means the transaction was cleanly approved — neither branch raised
// enough concern to be meaningfully "driving" anything. Included so the
// chart honestly shows most transactions need no real scrutiny at all.
export function branchBreakdown(transactions: TransactionRecord[]): BranchCount[] {
  const counts: Record<DrivingBranch, number> = { ensemble: 0, autoencoder: 0, none: 0, velocity: 0 };
  for (const txn of transactions) counts[txn.driving_branch] += 1;
  return (["ensemble", "autoencoder", "velocity", "none"] as const).map((branch) => ({
    branch,
    count: counts[branch],
  }));
}

export interface SignalCount {
  signal: string;
  count: number;
}

export function signalFrequency(transactions: TransactionRecord[]): SignalCount[] {
  const counts = new Map<string, number>();
  for (const txn of transactions) {
    for (const signal of txn.signals_checked) {
      counts.set(signal, (counts.get(signal) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([signal, count]) => ({ signal, count }))
    .sort((a, b) => b.count - a.count);
}

// UTC calendar day, matching dailyBuckets' bucketing convention.
export function todayCount(transactions: TransactionRecord[]): number {
  const todayKey = new Date().toISOString().slice(0, 10);
  return transactions.filter((t) => t.created_at.slice(0, 10) === todayKey).length;
}

export interface SummaryStats {
  total: number;
  blockRate: number;
  stepUpRate: number;
  avgRiskScore: number;
}

export function summaryStats(transactions: TransactionRecord[]): SummaryStats {
  const total = transactions.length;
  if (total === 0) return { total: 0, blockRate: 0, stepUpRate: 0, avgRiskScore: 0 };

  const blocked = transactions.filter((t) => t.decision === "block").length;
  const steppedUp = transactions.filter((t) => t.decision === "step-up").length;
  const avgRiskScore = transactions.reduce((sum, t) => sum + t.risk_score, 0) / total;

  return {
    total,
    blockRate: blocked / total,
    stepUpRate: steppedUp / total,
    avgRiskScore,
  };
}
