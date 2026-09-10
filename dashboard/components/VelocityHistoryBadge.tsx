import React from "react";

export type VelocityStatus =
  | "available"
  | "degraded_session_only"
  | "unavailable"
  | string;

interface VelocityHistoryBadgeProps {
  status?: VelocityStatus;
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

interface StatusConfig {
  label: string;
  shortLabel: string;
  description: string;
  classes: string;
  dotColor: string;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  available: {
    label: "History Available",
    shortLabel: "History",
    description: "Historical transaction velocity is available",
    classes: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
    dotColor: "bg-emerald-400",
  },
  degraded_session_only: {
    label: "Session History",
    shortLabel: "Session",
    description: "Evaluated on current-session history only",
    classes: "border-orange-500/30 bg-orange-500/10 text-orange-400",
    dotColor: "bg-orange-400",
  },
  unavailable: {
    label: "History Unavailable",
    shortLabel: "Unavailable",
    description: "Historical transaction velocity is unavailable",
    classes: "border-[var(--border-elevated)] bg-[var(--surface-interactive)]/60 text-[var(--text-secondary)]",
    dotColor: "bg-[var(--text-muted)]",
  },
};

export default function VelocityHistoryBadge({
  status = "available",
  size = "sm",
  showLabel = true,
  className = "",
}: VelocityHistoryBadgeProps) {
  const normalizedKey = status.toLowerCase();
  const config = STATUS_MAP[normalizedKey] ?? STATUS_MAP.available;
  const isSmall = size === "sm";

  return (
    <span
      className={`inline-flex items-center rounded border font-mono tracking-wide ${config.classes} ${
        isSmall ? "px-2 py-0.5 text-[10px] gap-1.5" : "px-2.5 py-1 text-xs gap-2"
      } ${className}`}
      title={config.description}
      role="status"
    >
      <span className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${config.dotColor}`} aria-hidden="true" />
      {showLabel && <span>{isSmall ? config.shortLabel : config.label}</span>}
    </span>
  );
}
