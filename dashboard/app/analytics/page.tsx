import { BarList } from "@/components/charts/BarList";
import { DailyTrendChart } from "@/components/charts/DailyTrendChart";
import { StatTile } from "@/components/charts/StatTile";
import { FadeIn } from "@/components/motion/FadeIn";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";
import {
  branchBreakdown,
  dailyBuckets,
  decisionBreakdown,
  signalFrequency,
  summaryStats,
} from "@/lib/analytics";
import { fetchTransactions } from "@/lib/api";
import { ACCENT, BRANCH_COLORS, STATUS_COLORS } from "@/lib/chartColors";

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
    <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      {/* Header — matches Live Decisions' convention */}
      <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <h1 className="font-mono text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                Analytics · Fraud Operations
              </h1>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Aggregated across {stats.total} transaction{stats.total === 1 ? "" : "s"} — decision mix,
              engine attribution, and signal-check frequency.
            </p>
          </div>
          <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">
            Trailing 500
          </span>
        </div>
      </div>

      <StaggerGroup className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StaggerItem>
          <StatTile label="Total transactions" value={String(stats.total)} />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Block rate"
            value={`${(stats.blockRate * 100).toFixed(0)}%`}
            tone="critical"
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Step-up rate"
            value={`${(stats.stepUpRate * 100).toFixed(0)}%`}
            tone="warn"
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="Avg risk score" value={stats.avgRiskScore.toFixed(2)} />
        </StaggerItem>
      </StaggerGroup>

      <FadeIn className="mb-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4">
        <h2 className="mb-4 font-mono text-sm text-[var(--text-secondary)]">
          Decisions over the last 14 days
        </h2>
        <DailyTrendChart data={daily} />
      </FadeIn>

      <StaggerGroup className="grid gap-6 sm:grid-cols-2">
        <StaggerItem className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4">
          <h2 className="mb-4 font-mono text-sm text-[var(--text-secondary)]">Decision breakdown</h2>
          <BarList
            rows={decisions.map((d) => ({
              label: DECISION_LABELS[d.decision],
              value: d.count,
              color: STATUS_COLORS[d.decision],
            }))}
          />
        </StaggerItem>

        <StaggerItem className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4">
          <h2 className="mb-1 font-mono text-sm text-[var(--text-secondary)]">
            Driving branch (flagged only)
          </h2>
          <p className="mb-4 font-mono text-xs text-[var(--text-muted)]">
            {flaggedCount} of {stats.total} needed scrutiny — which branch raised it
          </p>
          <BarList
            rows={flaggedBranches.map((b) => ({
              label: BRANCH_LABELS[b.branch],
              value: b.count,
              color: BRANCH_COLORS[b.branch as keyof typeof BRANCH_COLORS],
            }))}
          />
        </StaggerItem>

        <StaggerItem className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-xl ring-1 ring-inset ring-white/10 p-4 sm:col-span-2">
          <h2 className="mb-4 font-mono text-sm text-[var(--text-secondary)]">
            Signals checked (frequency)
          </h2>
          <BarList
            rows={signals.map((s) => ({
              label: s.signal.replace(/_/g, " "),
              value: s.count,
              color: ACCENT,
            }))}
          />
        </StaggerItem>
      </StaggerGroup>
    </main>
  );
}
