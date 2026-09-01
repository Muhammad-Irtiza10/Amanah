// Styled to match the pitch deck's slide 6 terminal mock: a dark
// terminal-window card with macOS-style traffic lights, a monospace body,
// and a ranked list of signed percentage contributions.

import type { TransactionRecord } from "@/lib/api";

const DECISION_COLOR: Record<string, string> = {
  approve: "#5fb891",
  "step-up": "#d4a843",
  block: "#e2857a",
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
    <div className="rounded-xl border border-[#1e2e26] bg-[#0d1712] p-5 shadow-lg">
      <div className="mb-5 flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-2 text-xs text-[#6b8478]">amanah · reasoning trace</span>
      </div>

      <p
        className="mb-4 font-mono text-sm font-bold"
        style={{ color: DECISION_COLOR[transaction.decision] }}
      >
        TXN #{transaction.id.slice(0, 8).toUpperCase()} — {transaction.decision.toUpperCase()} (risk{" "}
        {transaction.risk_score.toFixed(2)})
      </p>

      <div className="mb-4 space-y-1.5 font-mono text-sm">
        {rows.map(([feature, pct]) => {
          const positive = pct >= 0;
          return (
            <div key={feature} className="flex items-baseline justify-between gap-4">
              <span className={positive ? "text-[#d9ded7]" : "text-[#5f7669]"}>
                {describeFeature(feature, transaction.features[feature])}
              </span>
              <span className={positive ? "text-[#e2857a]" : "text-[#5fae91]"}>
                {positive ? "+" : ""}
                {pct.toFixed(0)}%
              </span>
            </div>
          );
        })}
      </div>

      <p
        className="font-mono text-xs italic"
        style={{ color: ae.is_anomaly ? "#d1a94c" : "#5f7669" }}
      >
        {ae.is_anomaly
          ? `Anomaly: ${anomalyRatio.toFixed(1)}× above normal-transaction threshold`
          : `No anomaly flagged (${anomalyRatio.toFixed(1)}× threshold)`}
      </p>

      {transaction.velocity.escalated && (
        <p className="mt-2 font-mono text-xs font-bold" style={{ color: "#e2857a" }}>
          Velocity: {transaction.velocity.note}
        </p>
      )}
    </div>
  );
}
