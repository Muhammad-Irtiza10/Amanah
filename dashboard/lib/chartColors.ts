// Validated palette slots from the dataviz skill's reference palette
// (dark-mode values — this app is dark-only). Status colors are fixed and
// reused everywhere decision state is shown; categorical/sequential are for
// non-status identity (driving branch, signal counts).

export const STATUS_COLORS = {
  approve: "#0ca30c",
  "step-up": "#fab219",
  block: "#d03b3b",
} as const;

export const CATEGORICAL = {
  blue: "#3987e5",
  orange: "#d95926",
  aqua: "#199e70",
} as const;

export const SEQUENTIAL_BLUE = "#3987e5";

export const CHART_INK = {
  primary: "#ffffff",
  secondary: "#c3c2b7",
  muted: "#898781",
  gridline: "#2c2c2a",
  baseline: "#383835",
} as const;
