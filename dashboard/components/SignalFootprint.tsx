import React from "react";
import type { SignalSource } from "@/lib/api";

/**
 * Compact 5-signal CAMARA footprint component.
 * Displays the 5 supported CAMARA telecom capabilities:
 * SIM · DEV · ROAM · REACH · NUM
 *
 * DATA INTEGRITY CONTRACT:
 * - High contrast indicates: "Requested" by LangGraph orchestrator.
 * - Subdued style indicates: "Not requested".
 * - Tooltip reflects truthful evidence provenance when metadata is available.
 * - Never increases row density or changes compact layout in high-throughput feeds.
 */

interface SignalFootprintProps {
  signalsChecked?: string[];
  signalProvenance?: Record<string, SignalSource>;
  size?: "sm" | "md";
  className?: string;
}

const SIGNALS = [
  { id: "sim_swap", label: "SIM", name: "SIM Swap" },
  { id: "device_swap", label: "DEV", name: "Device Swap" },
  { id: "roaming", label: "ROAM", name: "Roaming Status" },
  { id: "reachability", label: "REACH", name: "Device Reachability" },
  { id: "number_verification", label: "NUM", name: "Number Verification" },
] as const;

export default function SignalFootprint({
  signalsChecked = [],
  signalProvenance,
  size = "sm",
  className = "",
}: SignalFootprintProps) {
  const requestedSet = new Set(signalsChecked);
  const requestedNames = SIGNALS.filter((s) => requestedSet.has(s.id)).map(
    (s) => s.name
  );

  const isSmall = size === "sm";

  return (
    <div
      className={`inline-flex items-center gap-1 ${className}`}
      role="group"
      aria-label={`Requested network signals: ${
        requestedNames.length > 0 ? requestedNames.join(", ") : "None"
      }`}
    >
      {SIGNALS.map((sig) => {
        const isRequested = requestedSet.has(sig.id);
        const source = isRequested && signalProvenance ? signalProvenance[sig.id] : undefined;
        const sourceLabel =
          source === "live_nac"
            ? " (Nokia NaC)"
            : source === "simulated_fallback"
            ? " (Simulated fallback)"
            : source === "unavailable"
            ? " (Unavailable)"
            : "";

        return (
          <span
            key={sig.id}
            title={`${sig.name}: ${isRequested ? `Requested${sourceLabel}` : "Not requested"}`}
            className={`inline-flex items-center justify-center rounded border font-mono tracking-wider transition-colors ${
              isSmall
                ? "px-1.5 py-0.5 text-[9px]"
                : "px-2 py-0.5 text-[10px]"
            } ${
              isRequested
                ? "border-emerald-500/40 bg-emerald-500/15 font-semibold text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.15)]"
                : "border-[var(--border-subtle)]/80 bg-[var(--surface-elevated)]/50 text-[var(--text-muted)]"
            }`}
          >
            {sig.label}
          </span>
        );
      })}
    </div>
  );
}
