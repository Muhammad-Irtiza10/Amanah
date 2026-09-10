import type { DrivingBranch } from "@/lib/api";

interface EngineBranchBadgeProps {
  branch: DrivingBranch;
  size?: "sm" | "md";
  className?: string;
}

const BRANCH_CONFIG: Record<
  DrivingBranch,
  { label: string; shortLabel: string; classes: string }
> = {
  ensemble: {
    label: "Ensemble (SHAP)",
    shortLabel: "Ensemble",
    classes: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  },
  autoencoder: {
    label: "Autoencoder (Anomaly)",
    shortLabel: "Autoencoder",
    classes: "border-orange-500/30 bg-orange-500/10 text-orange-400",
  },
  velocity: {
    label: "Velocity (Structuring)",
    shortLabel: "Velocity",
    classes: "border-teal-500/30 bg-teal-500/10 text-teal-300",
  },
  none: {
    label: "Baseline Clear",
    shortLabel: "Baseline",
    classes: "border-[var(--border-elevated)] bg-[var(--surface-interactive)]/60 text-[var(--text-secondary)]",
  },
};

export default function EngineBranchBadge({
  branch,
  size = "sm",
  className = "",
}: EngineBranchBadgeProps) {
  const config = BRANCH_CONFIG[branch] ?? BRANCH_CONFIG.none;
  const isSmall = size === "sm";

  return (
    <span
      className={`inline-flex items-center rounded border font-mono tracking-wide ${config.classes} ${
        isSmall ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
      } ${className}`}
      title={`Decision Driving Branch: ${config.label}`}
    >
      <span>{isSmall ? config.shortLabel : config.label}</span>
    </span>
  );
}
