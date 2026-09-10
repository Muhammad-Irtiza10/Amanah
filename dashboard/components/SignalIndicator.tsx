import React from "react";

/**
 * DATA INTEGRITY / TELEMETRY SAFETY NOTE:
 * In the backend response schema, `signals_checked` indicates only that a signal
 * was SELECTED / REQUESTED by the transaction pipeline (e.g. LangGraph routing).
 *
 * It does NOT convey per-signal success, failure, or network execution provenance.
 * Therefore, future pages MUST NOT map `signals_checked` alone to the visual state
 * "completed". Use "selected" to truthfully represent signals in `signals_checked`.
 * "completed" is reserved for future phases ONLY IF trustworthy per-signal completion
 * telemetry is exposed by the API contract.
 */
export type SignalState = "idle" | "selected" | "completed" | "unavailable";

interface SignalIndicatorProps {
  signal: string;
  state?: SignalState;
  size?: "sm" | "md";
  labelOverride?: string;
  className?: string;
}

interface SignalMeta {
  name: string;
  shortName: string;
  icon: (props: { className?: string }) => React.JSX.Element;
}

const SIGNAL_CATALOG: Record<string, SignalMeta> = {
  sim_swap: {
    name: "SIM Swap",
    shortName: "SIM",
    icon: ({ className = "w-3.5 h-3.5" }) => (
      <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M4 2H9.5L12 4.5V14H4V2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="6" y="7" width="4" height="4" rx="0.5" stroke="currentColor" strokeWidth="1" />
        <line x1="6" y1="9" x2="10" y2="9" stroke="currentColor" strokeWidth="1" />
        <line x1="8" y1="7" x2="8" y2="11" stroke="currentColor" strokeWidth="1" />
      </svg>
    ),
  },
  device_swap: {
    name: "Device Swap",
    shortName: "DEV",
    icon: ({ className = "w-3.5 h-3.5" }) => (
      <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="4.5" y="2" width="7" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
        <line x1="6.5" y1="3.5" x2="9.5" y2="3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <circle cx="8" cy="11.5" r="0.75" fill="currentColor" />
      </svg>
    ),
  },
  roaming: {
    name: "Roaming Status",
    shortName: "ROAM",
    icon: ({ className = "w-3.5 h-3.5" }) => (
      <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
        <ellipse cx="8" cy="8" rx="2.5" ry="6" stroke="currentColor" strokeWidth="1.1" />
        <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="1.1" />
      </svg>
    ),
  },
  reachability: {
    name: "Device Reachability",
    shortName: "REACH",
    icon: ({ className = "w-3.5 h-3.5" }) => (
      <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="8" cy="12" r="1.5" fill="currentColor" />
        <path d="M5.5 9C6.2 8.3 7.1 8 8 8C8.9 8 9.8 8.3 10.5 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M3.5 6.5C4.7 5.5 6.3 5 8 5C9.7 5 11.3 5.5 12.5 6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M1.5 4C3.3 2.8 5.6 2 8 2C10.4 2 12.7 2.8 14.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  number_verification: {
    name: "Number Verification",
    shortName: "NUM",
    icon: ({ className = "w-3.5 h-3.5" }) => (
      <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M3 2H13V14H3V2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M5.5 8L7 9.5L10.5 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
};

const STATE_STYLES: Record<SignalState, { container: string; badge: string; dot: string }> = {
  idle: {
    container: "border-[var(--border-subtle)] bg-[var(--surface-elevated)]/40 text-[var(--text-muted)] opacity-60",
    badge: "text-[var(--text-muted)]",
    dot: "bg-[var(--text-muted)]",
  },
  selected: {
    container: "border-[#10b981]/35 bg-[#10b981]/10 text-[#34d399] shadow-sm",
    badge: "text-[#34d399]",
    dot: "bg-[#10b981]",
  },
  completed: {
    container: "border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399]",
    badge: "text-[#34d399]",
    dot: "bg-[#10b981]",
  },
  unavailable: {
    container: "border-orange-500/30 bg-orange-500/10 text-orange-400",
    badge: "text-orange-400",
    dot: "bg-orange-500",
  },
};

export default function SignalIndicator({
  signal,
  state = "idle",
  size = "md",
  labelOverride,
  className = "",
}: SignalIndicatorProps) {
  const meta = SIGNAL_CATALOG[signal] ?? {
    name: signal.replace(/_/g, " "),
    shortName: signal.slice(0, 3).toUpperCase(),
    icon: ({ className = "w-3.5 h-3.5" }) => (
      <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
  };

  const style = STATE_STYLES[state];
  const isSmall = size === "sm";

  return (
    <div
      className={`inline-flex items-center rounded border transition-all ${style.container} ${
        isSmall ? "px-2 py-0.5 text-[11px] gap-1.5" : "px-2.5 py-1 text-xs gap-2"
      } ${className}`}
      title={`${meta.name} (${state})`}
    >
      <meta.icon className={isSmall ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} />
      <span className="font-medium tracking-wide">
        {labelOverride ?? (isSmall ? meta.shortName : meta.name)}
      </span>
      {state === "selected" && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10b981] opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#10b981]" />
        </span>
      )}
    </div>
  );
}
