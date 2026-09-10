// Styled to match the pitch deck's slide 6 terminal mock: a dark
// terminal-window card with macOS-style traffic lights, a monospace body,
// and a ranked list of signed percentage contributions.

import type { TransactionRecord } from "@/lib/api";

const DECISION_COLOR: Record<string, string> = {
  approve: "text-emerald-400",
  "step-up": "text-amber-400",
  block: "text-red-400",
};

function pad2(n: number): string {
  return String(Math.round(n)).padStart(2, "0");
}

function describeFeature(feature: string, rawValue: number): string {
  switch (feature) {
    case "sim_swap_recency_hours":
      if (rawValue >= 48) return "No recent SIM swap";
      return rawValue < 24
        ? `SIM swapped ${rawValue.toFixed(1)} h ago`
        : `SIM swapped ${Math.round(rawValue / 24)} d ago`;
    case "device_swap_recency_hours":
      if (rawValue >= 48) return "No recent device change";
      return rawValue < 24
        ? `Device changed ${rawValue.toFixed(1)} h ago`
        : `Device changed ${Math.round(rawValue / 24)} d ago`;
    case "beneficiary_novelty":
      return rawValue >= 0.5 ? "New beneficiary account" : "Known beneficiary account";
    case "hour_of_day":
      return `Transfer at ${pad2(rawValue)}:00 local`;
    case "roaming":
      return rawValue >= 1 ? "Roaming internationally" : "Roaming status: consistent";
    case "reachable":
      return rawValue >= 1 ? "Device reachable" : "Device unreachable";
    case "amount":
      return `Transfer of $${rawValue.toFixed(0)}`;
    default:
      return feature;
  }
}

function toSignedPercentages(contributions: Record<string, number>): [string, number][] {
  const total = Object.values(contributions).reduce((sum, v) => sum + Math.abs(v), 0) || 1;
  return Object.entries(contributions)
    .map(([feature, value]) => [feature, (value / total) * 100] as [string, number])
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
}

export default function ReasoningTrace({ transaction }: { transaction: TransactionRecord }) {
  // Always the ensemble's SHAP contributions here — they're signed (push
  // toward fraud vs. toward legit), unlike the autoencoder's per-feature
  // values, which are squared reconstruction errors and always >= 0. The
  // autoencoder's verdict is surfaced separately below instead.
  const rows = toSignedPercentages(transaction.explanation.ensemble.contributions);

  const ae = transaction.explanation.autoencoder;
  const aeThreshold = ae.threshold ?? 0;
  const aeTotalError = ae.total_error ?? 0;
  const anomalyRatio = aeThreshold > 0 ? aeTotalError / aeThreshold : 0;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-terminal)] p-5 shadow-lg">
      <div className="mb-4 flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 font-mono text-xs text-[var(--text-secondary)]">
            amanah · model evidence trace (SHAP attribution)
          </span>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase">
          Stacking Meta-Classifier
        </span>
      </div>

      <p
        className={`mb-4 font-mono text-sm font-bold ${
          DECISION_COLOR[transaction.decision] ?? "text-[var(--text-primary)]"
        }`}
      >
        TXN #{transaction.id.slice(0, 8).toUpperCase()} — {transaction.decision.toUpperCase()} (risk{" "}
        {transaction.risk_score.toFixed(3)})
      </p>

      {/* SHAP Ranked Contributions */}
      <div className="mb-5 space-y-2 font-mono text-xs">
        {rows.map(([feature, pct]) => {
          const positive = pct >= 0;
          return (
            <div key={feature} className="flex items-baseline justify-between gap-4">
              <span className={positive ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}>
                {describeFeature(feature, transaction.features[feature])}
              </span>
              <span
                className={`font-semibold ${
                  positive ? "text-red-400" : "text-emerald-400"
                }`}
              >
                {positive ? "+" : ""}
                {pct.toFixed(0)}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Autoencoder Anomaly Attribution Footer */}
      <div className="border-t border-white/5 pt-3">
        <p
          className={`font-mono text-xs ${
            ae.is_anomaly ? "text-amber-400 font-medium" : "text-[var(--text-secondary)]"
          }`}
        >
          {ae.is_anomaly
            ? `Autoencoder Anomaly: ${anomalyRatio.toFixed(1)}× above baseline threshold`
            : `Autoencoder Anomaly: Within permissible distribution (${anomalyRatio.toFixed(1)}× threshold)`}
        </p>

        {transaction.velocity.escalated && (
          <p className="mt-2 font-mono text-xs font-semibold text-amber-300">
            Velocity Escalation Note: {transaction.velocity.note}
          </p>
        )}
      </div>
    </div>
  );
}
