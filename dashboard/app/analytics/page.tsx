import { BarList } from "@/components/charts/BarList";
import { DailyTrendChart } from "@/components/charts/DailyTrendChart";
import { StatTile } from "@/components/charts/StatTile";
import {
  branchBreakdown,
  dailyBuckets,
  decisionBreakdown,
  signalFrequency,
  summaryStats,
} from "@/lib/analytics";
import { fetchTransactions } from "@/lib/api";
import { CATEGORICAL, STATUS_COLORS } from "@/lib/chartColors";

const DECISION_LABELS: Record<string, string> = {
  approve: "Approve",
  "step-up": "Step-up",
  block: "Block",
};

const BRANCH_LABELS: Record<string, string> = {
  ensemble: "Ensemble (SHAP)",
  autoencoder: "Autoencoder",
  velocity: "Velocity (structuring)",
};

const BRANCH_COLORS: Record<string, string> = {
  ensemble: CATEGORICAL.blue,
  autoencoder: CATEGORICAL.orange,
  velocity: CATEGORICAL.aqua,
};

export default async function AnalyticsPage() {
  const transactions = await fetchTransactions(500).catch(() => []);

  const stats = summaryStats(transactions);
  const decisions = decisionBreakdown(transactions);
  const branches = branchBreakdown(transactions);
  const signals = signalFrequency(transactions);
  const daily = dailyBuckets(transactions, 14);
  const flaggedBranches = branches.filter((b) => b.branch !== "none");
  const flaggedCount = flaggedBranches.reduce((sum, b) => sum + b.count, 0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold text-neutral-100">Analytics</h1>
      <p className="mb-6 text-sm text-neutral-500">
        Aggregated across {stats.total} transaction{stats.total === 1 ? "" : "s"}
      </p>

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Total transactions" value={String(stats.total)} />
        <StatTile label="Block rate" value={`${(stats.blockRate * 100).toFixed(0)}%`} />
        <StatTile label="Step-up rate" value={`${(stats.stepUpRate * 100).toFixed(0)}%`} />
        <StatTile label="Avg risk score" value={stats.avgRiskScore.toFixed(2)} />
      </div>

      <div className="mb-6 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="mb-4 text-sm text-neutral-400">Decisions over the last 14 days</h2>
        <DailyTrendChart data={daily} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-4 text-sm text-neutral-400">Decision breakdown</h2>
          <BarList
            rows={decisions.map((d) => ({
              label: DECISION_LABELS[d.decision],
              value: d.count,
              color: STATUS_COLORS[d.decision],
            }))}
          />
        </div>

        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-1 text-sm text-neutral-400">Driving branch (flagged only)</h2>
          <p className="mb-4 text-xs text-neutral-600">
            {flaggedCount} of {stats.total} needed scrutiny — which branch raised it
          </p>
          <BarList
            rows={flaggedBranches.map((b) => ({
              label: BRANCH_LABELS[b.branch],
              value: b.count,
              color: BRANCH_COLORS[b.branch],
            }))}
          />
        </div>

        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-4 sm:col-span-2">
          <h2 className="mb-4 text-sm text-neutral-400">Signals checked (frequency)</h2>
          <BarList
            rows={signals.map((s) => ({
              label: s.signal.replace(/_/g, " "),
              value: s.count,
              color: CATEGORICAL.blue,
            }))}
          />
        </div>
      </div>
    </main>
  );
}
