import type { TransactionRecord } from "@/lib/api";
import ReasoningTrace from "@/components/ReasoningTrace";

const DECISION_STYLES: Record<string, string> = {
  approve: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  "step-up": "bg-amber-500/15 text-amber-400 border-amber-500/30",
  block: "bg-red-500/15 text-red-400 border-red-500/30",
};

const DRIVING_BRANCH_LABELS: Record<string, string> = {
  ensemble: "Ensemble (SHAP)",
  autoencoder: "Autoencoder",
  none: "Neither — clean approve",
  velocity: "Velocity (structuring pattern)",
};

export default function TransactionDetail({ transaction }: { transaction: TransactionRecord }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-mono text-lg text-neutral-100">{transaction.phone_number}</h1>
          <p className="text-sm text-neutral-500">
            {new Date(transaction.created_at).toLocaleString()}
          </p>
        </div>
        <span
          className={`rounded border px-3 py-1.5 text-sm font-medium tracking-wide uppercase ${DECISION_STYLES[transaction.decision]}`}
        >
          {transaction.decision}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-4 rounded-lg border border-neutral-800 p-4 sm:grid-cols-4">
        <div>
          <dt className="text-xs text-neutral-500 uppercase">Amount</dt>
          <dd className="text-neutral-200">${transaction.amount.toFixed(2)}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500 uppercase">Risk score</dt>
          <dd className="text-neutral-200">{transaction.risk_score.toFixed(3)}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500 uppercase">Driving branch</dt>
          <dd className="text-neutral-200">
            {DRIVING_BRANCH_LABELS[transaction.driving_branch] ?? transaction.driving_branch}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500 uppercase">Signals checked</dt>
          <dd className="text-neutral-200">{transaction.signals_checked.join(", ") || "none"}</dd>
        </div>
      </dl>

      <div>
        <h2 className="mb-2 text-sm text-neutral-400">Agent reasoning</h2>
        <p className="rounded-lg border border-neutral-800 p-3 text-sm text-neutral-300">
          {transaction.signal_reasoning}
        </p>
      </div>

      <div>
        <h2 className="mb-2 text-sm text-neutral-400">Model reasoning trace</h2>
        <ReasoningTrace transaction={transaction} />
      </div>
    </div>
  );
}
