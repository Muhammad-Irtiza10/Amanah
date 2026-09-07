import type { Decision } from "@/lib/api";

interface DecisionStateBadgeProps {
  decision: Decision;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  className?: string;
}

const BADGE_CONFIG = {
  approve: {
    label: "APPROVE",
    classes: "bg-[var(--decision-approve-surface)] text-[#34d399] border-[var(--decision-approve-border)] border",
    icon: (
      <svg
        className="shrink-0"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M6 1L10.5 2.8V6.2C10.5 8.9 8.6 10.7 6 11.3C3.4 10.7 1.5 8.9 1.5 6.2V2.8L6 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M4 6L5.3 7.3L8 4.7"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  "step-up": {
    label: "STEP-UP",
    classes: "bg-[var(--decision-step-up-surface)] text-[#fbbf24] border-[var(--decision-step-up-border)] border border-dashed",
    icon: (
      <svg
        className="shrink-0"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M6 1.2L10.5 6L6 10.8L1.5 6L6 1.2Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="6" cy="6" r="1" fill="currentColor" />
      </svg>
    ),
  },
  block: {
    label: "BLOCK",
    classes: "bg-[var(--decision-block-surface)] text-[#f87171] border-[var(--decision-block-border)] border-2 font-semibold",
    icon: (
      <svg
        className="shrink-0"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M4.2 1.5H7.8L10.5 4.2V7.8L7.8 10.5H4.2L1.5 7.8V4.2L4.2 1.5Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="3.8" y1="3.8" x2="8.2" y2="8.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
};

const SIZE_STYLES = {
  sm: "px-2 py-0.5 text-[11px] gap-1.5 tracking-wider",
  md: "px-2.5 py-1 text-xs gap-1.5 tracking-wider",
  lg: "px-3.5 py-1.5 text-sm gap-2 tracking-widest",
};

export default function DecisionStateBadge({
  decision,
  size = "md",
  showIcon = true,
  className = "",
}: DecisionStateBadgeProps) {
  const config = BADGE_CONFIG[decision] ?? BADGE_CONFIG.approve;

  return (
    <span
      role="status"
      className={`inline-flex items-center rounded-md font-mono uppercase transition-colors ${config.classes} ${SIZE_STYLES[size]} ${className}`}
    >
      {showIcon && config.icon}
      <span>{config.label}</span>
    </span>
  );
}
