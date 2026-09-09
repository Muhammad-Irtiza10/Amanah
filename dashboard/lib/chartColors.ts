// Single source of truth: every color here is a CSS custom property from
// app/globals.css (the design system your teammate established), not a
// separate hardcoded palette. Chart code stays ergonomic (STATUS_COLORS.block
// instead of "var(--decision-block)" inline everywhere), but there's exactly
// one place the actual colors live — change a token in globals.css and every
// chart, badge, and counter across the app updates together.

export const STATUS_COLORS = {
  approve: "var(--decision-approve)",
  "step-up": "var(--decision-step-up)",
  block: "var(--decision-block)",
} as const;

// Matches EngineBranchBadge's blue/orange/teal/neutral convention exactly.
export const BRANCH_COLORS = {
  ensemble: "var(--branch-ensemble)",
  autoencoder: "var(--branch-autoencoder)",
  velocity: "var(--branch-velocity)",
  none: "var(--branch-none)",
} as const;

// For single-series charts with no status/branch meaning of their own
// (e.g. "how often was each signal checked").
export const ACCENT = "var(--network-active)";

export const CHART_INK = {
  primary: "var(--text-primary)",
  secondary: "var(--text-secondary)",
  muted: "var(--text-muted)",
  gridline: "var(--border-subtle)",
  baseline: "var(--border-elevated)",
} as const;
