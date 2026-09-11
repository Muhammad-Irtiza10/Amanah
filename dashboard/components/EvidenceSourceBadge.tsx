import React from "react";
import type { SignalSource } from "@/lib/api";

interface EvidenceSourceBadgeProps {
  source?: SignalSource | string | null;
  size?: "xs" | "sm" | "md";
  showMissingLabel?: boolean;
  className?: string;
}

const SOURCE_STYLES: Record<
  SignalSource,
  { container: string; dot: string; label: string }
> = {
  live_nac: {
    container:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)]",
    dot: "bg-emerald-400 animate-pulse",
    label: "Nokia NaC",
  },
  simulated_fallback: {
    container: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    dot: "bg-sky-400",
    label: "Simulated fallback",
  },
  unavailable: {
    container: "border-orange-500/30 bg-orange-500/10 text-orange-400",
    dot: "bg-orange-500",
    label: "Unavailable",
  },
};

export default function EvidenceSourceBadge({
  source,
  size = "xs",
  showMissingLabel = false,
  className = "",
}: EvidenceSourceBadgeProps) {
  if (!source || !(source in SOURCE_STYLES)) {
    if (!showMissingLabel) return null;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/50 font-mono text-[var(--text-muted)] ${
          size === "xs"
            ? "px-1.5 py-0.5 text-[9px]"
            : size === "sm"
            ? "px-2 py-0.5 text-[10px]"
            : "px-2.5 py-1 text-xs"
        } ${className}`}
      >
        <span className="h-1 w-1 rounded-full bg-[var(--text-muted)]" />
        Source not recorded
      </span>
    );
  }

  const style = SOURCE_STYLES[source as SignalSource];
  const sizeClasses =
    size === "xs"
      ? "px-1.5 py-0.5 text-[9px]"
      : size === "sm"
      ? "px-2 py-0.5 text-[10px]"
      : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border font-mono font-medium tracking-wide transition-all ${style.container} ${sizeClasses} ${className}`}
      title={`Evidence origin: ${style.label}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
